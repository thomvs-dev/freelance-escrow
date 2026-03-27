#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};
use soroban_sdk::token::Client as TokenClient;

#[contracttype]
pub enum DataKey {
    Client,
    Freelancer,
    Token,
    Amount,
    Approved,
    Initialized,
}

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    pub fn deposit(env: Env, client: Address, freelancer: Address, token: Address, amount: i128) {
        client.require_auth();

        // Check if already initialized
        if env.storage().instance().has(&DataKey::Initialized) {
            panic!("Escrow is already initialized");
        }

        // Transfer funds from client to contract
        let token_client = TokenClient::new(&env, &token);
        token_client.transfer(&client, &env.current_contract_address(), &amount);

        // Save state
        env.storage().instance().set(&DataKey::Client, &client);
        env.storage().instance().set(&DataKey::Freelancer, &freelancer);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Amount, &amount);
        env.storage().instance().set(&DataKey::Approved, &false);
        env.storage().instance().set(&DataKey::Initialized, &true);
    }

    pub fn approve_work(env: Env, client: Address) {
        client.require_auth();

        let stored_client: Address = env.storage().instance().get(&DataKey::Client).unwrap();
        if client != stored_client {
            panic!("Only the client can approve the work");
        }

        env.storage().instance().set(&DataKey::Approved, &true);
    }

    pub fn claim(env: Env, freelancer: Address) {
        freelancer.require_auth();

        let stored_freelancer: Address = env.storage().instance().get(&DataKey::Freelancer).unwrap();
        if freelancer != stored_freelancer {
            panic!("Only the freelancer can claim the funds");
        }

        let is_approved: bool = env.storage().instance().get(&DataKey::Approved).unwrap();
        if !is_approved {
            panic!("Escrow is not approved yet");
        }

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let amount: i128 = env.storage().instance().get(&DataKey::Amount).unwrap();

        let token_client = TokenClient::new(&env, &token);
        token_client.transfer(&env.current_contract_address(), &freelancer, &amount);

        // Reset state (clean up)
        env.storage().instance().remove(&DataKey::Initialized);
        env.storage().instance().remove(&DataKey::Client);
        env.storage().instance().remove(&DataKey::Freelancer);
        env.storage().instance().remove(&DataKey::Token);
        env.storage().instance().remove(&DataKey::Amount);
        env.storage().instance().remove(&DataKey::Approved);
    }

    pub fn refund(env: Env, client: Address) {
        client.require_auth();

        let stored_client: Address = env.storage().instance().get(&DataKey::Client).unwrap();
        if client != stored_client {
            panic!("Only the client can refund the funds");
        }

        let is_approved: bool = env.storage().instance().get(&DataKey::Approved).unwrap();
        if is_approved {
            panic!("Escrow is already approved");
        }

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let amount: i128 = env.storage().instance().get(&DataKey::Amount).unwrap();

        let token_client = TokenClient::new(&env, &token);
        token_client.transfer(&env.current_contract_address(), &client, &amount);

        // Reset state
        env.storage().instance().remove(&DataKey::Initialized);
        env.storage().instance().remove(&DataKey::Client);
        env.storage().instance().remove(&DataKey::Freelancer);
        env.storage().instance().remove(&DataKey::Token);
        env.storage().instance().remove(&DataKey::Amount);
        env.storage().instance().remove(&DataKey::Approved);
    }
}

mod test;
