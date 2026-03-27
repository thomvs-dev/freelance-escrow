# Freelance Escrow (Yellow Belt 🟡)

This is a real-world, niche Test-Driven (TDD) smart contract application tailored for **freelancers** on the Stellar ecosystem (Level 2 Submission).

## 🚀 Features & Requirements Checklist
✅ **Test-Driven Escrow Logic:** Rust tests written first, mapping edge-cases for strict security. Run `cargo test` in `./contracts/escrow`.
✅ **3 Error Types Handled:** UI correctly catches and displays `WalletNotFound`, `TransactionRejected`, and `InsufficientBalance` natively with toast notifications.
✅ **Contract Deployed:** Live on Testnet at `CCSHKAFYSZUIMC5I7YN5EZHFMOX3RZ7ZGDQBNJCK6T55VEEY7P7KS6UJ`.
✅ **Contract Called from Frontend:** Features an integrated DApp supporting multiple wallets (Freighter, xBull, etc.) through `@creit.tech/stellar-wallets-kit`.
✅ **Transaction Status Visible:** Intuitive "Pending", "Success", or "Error" loaders dynamically update the UI allowing verifiable tracking right to Stellar.Expert.
✅ **Meaningful Commits:** Built progressively (scaffold -> TDD contract -> deployment -> pure CSS design frontend).

## 🧰 Tech Stack
- **Smart Contract:** Rust / Soroban SDK v22.0.0
- **Frontend App:** React + Vite + Typescript
- **Styling:** Premium vanilla CSS (glassmorphism/dark mode) without extra dependencies. 
- **Blockchain Interface:** `StellarWalletsKit` & `@stellar/stellar-sdk`

## 🛜 Usage & Local Setup
### 1. Requirements
Ensure you have Node.js and Rust configured for the `wasm32-unknown-unknown` target.

### 2. Run the UI locally
```bash
cd frontend
npm install
npm run dev
```

### 3. Usage Flow
- Switch your Freighter/XBull wallet to the **Testnet**.
- Create an Escrow under the "Client View", defining the Freelancer's public address and XLM amount to deposit.
- Validate the "Lock Funds" request in your wallet.
- The client can later approve the release.
- At the "Freelancer View", the freelancer can "Claim" the locked XLM directly to their address once approved.

## 📝 Demo & Submission Links
- **Deployed Contract Address:** `CCSHKAFYSZUIMC5I7YN5EZHFMOX3RZ7ZGDQBNJCK6T55VEEY7P7KS6UJ`
- **Frontend Source:** `/frontend`
- **Contract Source:** `/contracts/escrow`
