#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env};
use soroban_sdk::token::Client as TokenClient;

fn setup_test() -> (Env, EscrowContractClient<'static>, TokenClient<'static>, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    // Setup mock token
    let admin = Address::generate(&env);
    let token_address = env.register_stellar_asset_contract_v2(admin.clone()).address();
    let token = TokenClient::new(&env, &token_address);
    let token_admin = soroban_sdk::token::StellarAssetClient::new(&env, &token_address);

    // Setup contract
    let contract_id = env.register(EscrowContract, ());
    let contract = EscrowContractClient::new(&env, &contract_id);

    // Create client and freelancer addresses
    let client = Address::generate(&env);
    let freelancer = Address::generate(&env);

    // Mint some tokens to the client
    token_admin.mint(&client, &1000);

    (env, contract, token, client, freelancer)
}

#[test]
fn test_escrow_deposit_and_claim() {
    let (env, contract, token, client, freelancer) = setup_test();

    // 1. Client deposits 500 tokens
    contract.deposit(&client, &freelancer, &token.address, &500);

    // Verify balances
    assert_eq!(token.balance(&client), 500);
    assert_eq!(token.balance(&contract.address), 500);

    // 2. Client approves the work
    contract.approve_work(&client);

    // 3. Freelancer claims the funds
    contract.claim(&freelancer);

    // Verify final balances
    assert_eq!(token.balance(&contract.address), 0);
    assert_eq!(token.balance(&freelancer), 500);
}

#[test]
#[should_panic(expected = "Escrow is not approved yet")]
fn test_claim_without_approval_fails() {
    let (_, contract, token, client, freelancer) = setup_test();
    contract.deposit(&client, &freelancer, &token.address, &500);
    
    // Freelancer tries to claim before approval
    contract.claim(&freelancer);
}

#[test]
fn test_dispute_refund() {
    let (_, contract, token, client, freelancer) = setup_test();

    // Client deposits 500 tokens
    contract.deposit(&client, &freelancer, &token.address, &500);

    // Client refunds before approval
    contract.refund(&client);

    // Verify balances
    assert_eq!(token.balance(&contract.address), 0);
    assert_eq!(token.balance(&client), 1000);
}

#[test]
#[should_panic(expected = "Escrow is already approved")]
fn test_refund_after_approval_fails() {
    let (_, contract, token, client, freelancer) = setup_test();

    contract.deposit(&client, &freelancer, &token.address, &500);
    contract.approve_work(&client);

    // Once approved, client cannot refund
    contract.refund(&client);
}
