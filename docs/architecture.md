# Payment lifecycle and trust boundaries

```mermaid
sequenceDiagram
    actor User
    participant UI as React dashboard
    participant Wallet as MetaMask
    participant Contract as PaymentProcessor
    participant Token as MockUSD ERC-20
    participant Chain as Base Sepolia
    participant API as Express API / SQLite
    User->>UI: Enter recipient and dUSD amount
    UI->>Wallet: Request allowance and pay signatures
    Wallet->>Chain: Submit approve (when needed)
    Wallet->>Contract: pay(recipient, amount, paymentId)
    Contract->>Token: safeTransferFrom(sender, recipient, amount)
    Token-->>Contract: Transfer result
    Contract-->>Chain: PaymentProcessed event + metadata
    Chain-->>Wallet: Transaction receipt
    UI->>API: Record hash and display metadata
    API->>Chain: Verify receipt / read event logs
    API->>API: Store indexed metadata and status
    UI->>API: Fetch history, stats, status refresh
```

## Boundaries

- **Wallet:** owns signing keys. They never enter the web app or API.
- **Payment contract:** controls the transfer call, rejects invalid inputs and reused IDs, and emits an indexed event. The token is transferred directly to the recipient.
- **Token:** MockUSD is explicitly a test asset, not USDC.
- **API/database:** stores convenient metadata and receipt-derived status. It does not authorize or execute payments and can be rebuilt from chain events (within the configured scan range).
- **UI:** presents wallet, network, balance, payment state, and explorer links; it treats RPC/API errors as recoverable.

For production, use a managed indexer with checkpoints and reorg handling, chain-specific deployment validation, API authentication, stronger idempotency and monitoring, and explicit confirmation/finality policy.
