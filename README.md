# Settle

**A stablecoin payment and settlement demo for Base Sepolia and a local Hardhat chain.**

Settle demonstrates a wallet-to-wallet ERC-20 payment, wallet approval, transaction confirmation, event indexing, and payment history. The included `MockUSD` token (`dUSD`) is for testing only. It is not USDC, is not redeemable, and has no cash value.

## Payment flow

```mermaid
flowchart LR
    U[User enters recipient and amount] --> UI[React + ethers dashboard]
    UI -->|Check address, amount, network| W[MetaMask wallet]
    W -->|Approve token spend when needed| T[MockUSD ERC-20]
    W -->|Sign pay transaction| P[PaymentProcessor contract]
    P -->|safeTransferFrom payer to recipient| T
    T -->|Transfer| R[Recipient wallet]
    P -->|Store payment ID and emit event| E[PaymentProcessed event]
    E --> C[Hardhat local or Base Sepolia]
    C -->|Receipt and event logs| API[Express API and SQLite]
    UI -->|Submit hash and display metadata| API
    API -->|Verified status and history| UI
```

The wallet signs every on-chain action. The payment contract moves tokens directly from sender to recipient; it does not custody funds. The API stores searchable metadata and checks transaction receipts. Blockchain receipts and events are the source of truth for execution and status.

## Stack

- **Frontend:** React, TypeScript, Vite, ethers.js, Lucide icons
- **API:** Node.js, Express, TypeScript, SQLite via sql.js
- **Contracts:** Solidity 0.8.24, Hardhat, OpenZeppelin Contracts 5
- **Networks:** Hardhat local (31337) and Base Sepolia (84532)

## Run and test locally

Requirements: Node.js 20 or later, npm, and MetaMask for interactive wallet testing.

Install dependencies and run the contract checks:

```bash
npm install
npm run contracts:compile
npm run contracts:test
```

Start the local chain in terminal 1:

```bash
npx hardhat node
```

Deploy the mock token and payment processor in terminal 2:

```bash
npm run deploy:local
```

Copy the printed contract addresses into root `.env` and `frontend/.env.local`:

- Root `.env`: set `RPC_URL=http://127.0.0.1:8545`, `CHAIN_ID=31337`, `TOKEN_CONTRACT_ADDRESS`, and `PAYMENT_CONTRACT_ADDRESS`.
- `frontend/.env.local`: set `VITE_CHAIN_ID=31337`, `VITE_TOKEN_CONTRACT_ADDRESS`, and `VITE_PAYMENT_CONTRACT_ADDRESS`. A template is in `frontend/.env.local.example`.

Start the API and dashboard in terminal 3:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API listens on port 4000. In MetaMask, connect a wallet and switch/add **Hardhat Local** with RPC `http://127.0.0.1:8545`, chain ID `31337`, and currency `ETH`.

To fund another wallet on the local chain with **1 test ETH and 1,000 dUSD**, use:

```bash
LOCAL_FUND_RECIPIENT=0xYourWalletAddress npm run fund:local
```

The funding helper refuses to run unless the connected chain is Hardhat local. Hardhat's printed accounts and keys are publicly known test credentials; use them only on the local chain. Stopping the local node resets its chain state, so deploy again after restarting it.

## Deploy to Base Sepolia

1. Create a dedicated test wallet and obtain Base Sepolia ETH from a faucet.
2. Copy `.env.example` to `.env`. Set `BASE_SEPOLIA_RPC_URL`, `RPC_URL` to the same Base Sepolia RPC, `CHAIN_ID=84532`, and `DEPLOYER_PRIVATE_KEY`.
3. Deploy with `npm run deploy:base-sepolia` and save the printed token and payment contract addresses.
4. Set the API's `PAYMENT_CONTRACT_ADDRESS` in root `.env` and set the `VITE_*` addresses in `frontend/.env.local`. Set its `VITE_CHAIN_ID=84532` and `VITE_EXPLORER_URL=https://sepolia.basescan.org`.
5. Run `npm run dev` and connect MetaMask to Base Sepolia.

Never commit `.env` or put a private key in frontend configuration. The deployer owns the initial 1,000,000 dUSD supply and can mint more with the owner-only token function.

## Contract behavior

- `MockUSD.sol` is an 18-decimal test ERC-20 with an owner-only `mint` function.
- `PaymentProcessor.sol` requires a nonzero recipient, positive amount, and unique payment ID; it uses OpenZeppelin `SafeERC20` and emits `PaymentProcessed`.
- The owner can pause and unpause payment execution.
- Payment transfers go directly from payer to recipient.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and configured chain status |
| `GET` | `/api/stats` | Counts grouped by payment status |
| `GET` | `/api/payments` | Latest 200 indexed payments |
| `GET` | `/api/payments/:hash` | Payment metadata by transaction hash |
| `POST` | `/api/payments` | Verify receipt and record submitted payment metadata |
| `POST` | `/api/payments/:hash/refresh` | Refresh status from the configured RPC |

When `PAYMENT_CONTRACT_ADDRESS` is set, the API scans the latest 5,000 blocks at startup for `PaymentProcessed` events. Receipt status is `pending`, `confirmed`, or `failed`.

## Useful commands

```bash
npm run contracts:compile
npm run contracts:test
npm run build
npm run deploy:local
npm run deploy:base-sepolia
```

## Demo scenarios

1. Approve and send 25 dUSD to another wallet; show the receipt and indexed payment history.
2. Enter a malformed address or zero amount and show validation before wallet signing.
3. Connect on the wrong network, switch to the configured chain, and refresh a transaction status.

## Scope and limitations

This is a portfolio demonstration, not production payment infrastructure. It does not use real USDC, support redemption, authenticate API users, handle chain reorganizations, provide a continuously running indexer, or define configurable finality thresholds. The event scan is bounded to 5,000 blocks at API startup and history is limited to 200 rows. SQLite is a local metadata index and can be rebuilt only for events within that scan range.
