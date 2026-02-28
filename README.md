# MegaFlow SDK — Developer Examples

A collection of real-world DeFi scripts built with `@megaflow-labs/sdk`. Each example demonstrates a pattern that traditionally requires a custom smart contract, a flashloan receiver, or multiple sequential user signatures — solved here with a single atomic transaction from a plain EOA.

> **MegaETH context:** Sub-10ms block times + EIP-7966 synchronous execution means all the steps in a batch complete before any other transaction can interfere. That's what makes these patterns safe.

---

## Setup

### 1. Install dependencies

```bash
npm install
```

> No separate `viem` install needed — the SDK re-exports everything you need.

### 2. Configure environment

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

`.env` contents:

```env
# Required
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE
ROUTER_ADDRESS=0xMEGAROUTER_CONTRACT_ADDRESS

# Optional — defaults to MegaETH mainnet RPC
RPC_URL=https://mainnet.megaeth.com/rpc
```

### 3. Run any example

```bash
npm run 01-check     # Check balance & router info
npm run 02-batch     # Batch ETH transfer to two addresses
npm run 03-wrap      # Wrap ETH → WETH + transfer in one tx
npm run 04-yield     # Yield optimizer (Wrap + Approve + Supply to Aave)
npm run 05-loop      # Flashloan-style leverage loop without smart contracts
npm run 06-nft       # Atomic NFT sweep + stake
npm run 07-snipe     # Token snipe + immediate stop-loss authorization
npm run 08-intent    # Cross-chain intent (swap + bridge in one tx)
npm run 09-arbitrage # Zero-risk EOA arbitrage across two DEXes
npm run 10-repay     # Atomic debt repayment to avoid liquidation
npm run 11-airdrop   # Atomic airdrop claim + immediate sell
npm run 12-payroll   # DAO payroll: swap treasury ETH + pay 50 contributors
npm run 13-rebalance # Portfolio rebalance: sell two tokens, buy one target
npm run 14-options   # Options-style payoff: exercise only if profitable
```

---

## How It Works

Every example follows the same three-step pattern:

```typescript
import { MegaFlowBuilder, megaethMainnet, parseEther } from '@megaflow-labs/sdk';

// 1. Build — chain as many operations as needed
const builder = new MegaFlowBuilder({ chain: megaethMainnet })
    .connectWithPrivateKey(process.env.PRIVATE_KEY!)
    .wrapETH(WETH_ADDRESS, parseEther('1'))
    .approve(WETH_ADDRESS, AAVE_POOL, parseEther('1'))
    .addCall({ target: AAVE_POOL, abi: AAVE_ABI, functionName: 'supply', args: [...] });

// 2. Simulate — dry-run with no gas spent
const sim = await builder.simulate();
if (!sim.success) throw new Error(`Would fail: ${sim.error}`);

// 3. Execute — one transaction, instant receipt on MegaETH
const result = await builder.executeSync();
console.log(`Done in ${result.executionTimeMs}ms, tx: ${result.receipt.transactionHash}`);
```

All operations either **all succeed** or **all revert** — no partial state.

---

## Examples

### Basic

#### `01-check-balance` — Balance & Router Info
Initializes the SDK client and reads your wallet balance plus the MegaRouter's on-chain state (`flatFee`, `feeCollector`). Good first script to verify your setup works.

#### `02-batch-eth-transfer` — Atomic Multi-Send ETH
Sends ETH to two different addresses in the same transaction. Demonstrates `.sendETH()` and the `.simulate()` → `.execute()` pattern.

#### `03-wrap-eth-batch` — Wrap + Transfer WETH
Wraps ETH into WETH and immediately transfers it using the built-in `.wrapETH()` and `.transfer()` helpers. Shows that even "approved" token flows don't need intermediate confirmations.

---

### Advanced DeFi — Patterns That Normally Require Smart Contracts

#### `04-yield-optimizer` — Deposit + Stake in One Block
**Scenario:** User has ETH and wants to yield farm on Aave.

```
Wrap ETH → Approve WETH for Aave → Supply WETH to Aave
```

Without MegaFlow: 3 transactions, 3 wallet popups, ~30s total on a 10s-block chain.
**With MegaFlow: 1 transaction, 10ms.**

---

#### `05-leverage-loop` — Flashloan-Free Looping
**Scenario:** Increase leverage by depositing collateral, borrowing against it, and recycling.

```
Supply USDC → Borrow ETH → Swap ETH for USDC → Supply more USDC
```

Traditionally needs a Flashloan receiver contract. MegaFlow lets any EOA do it directly.

---

#### `06-nft-sweep-and-stake` — Buy NFT + Stake Atomically
**Scenario:** Buy a popular NFT and immediately lock it in a staking contract.

```
Buy on Seaport → Approve Staking Contract → Stake NFT
```

**Key insight:** If the staking pool hits capacity mid-block, the entire transaction reverts — you won't end up holding an unstakeable NFT you paid for.

---

#### `07-token-snipe-and-protect` — Snipe + Authorize Stop-Loss
**Scenario:** Buy a new token at launch and instantly authorize a stop-loss protocol.

```
Swap ETH → NEW_TOKEN  →  Approve Stop-Loss Router
```

Both steps happen in the same block. No window exists for MEV to sandwich-attack between the buy and the approval.

---

#### `08-bridge-intent` — Sell on MegaETH, Bridge to L1
**Scenario:** Sell an illiquid MegaETH token and withdraw stablecoins to Ethereum L1.

```
Swap ObscureToken → USDC  →  Approve L1 Bridge  →  Initiate Withdrawal
```

True "intent UX" — user signs once. No intermediate wallets, no manual steps.

---

#### `09-flash-arbitrage` — Pure EOA Arbitrage
**Scenario:** Price discrepancy between two DEXes on MegaETH.

```
Approve USDC → Swap on Sushi (buy ETH cheap) → Approve WETH → Swap on UniV3 (sell ETH expensive)
```

The final swap's slippage check acts as the profit guard — if the arb isn't profitable, the whole thing reverts. **Zero risk. Zero smart contract deployment.**

---

#### `10-debt-repayment` — Liquidation Prevention
**Scenario:** Aave position near liquidation threshold, no stablecoin in wallet, only altcoins.

```
Approve WBTC for DEX → Swap WBTC → USDC → Approve Aave → Repay Debt → Withdraw Collateral
```

5 steps, 1 transaction. The atomic guarantee means the position is either fully repaid or completely unchanged — no partial state that leaves the user more exposed.

---

#### `11-airdrop-claim-and-sell` — Race the Dump
**Scenario:** Claim an airdrop and immediately sell before price collapses.

```
Claim Airdrop → Approve DEX → Swap Token → ETH
```

Normal users lose to bots between claim and sell. MegaFlow users claim and swap in the same state snapshot — if price has already dropped past slippage tolerance, the claim also reverts and the tokens stay in the protocol.

---

#### `12-payroll-batch` — Treasury Swap + Mass Distribution
**Scenario:** DAO wants to pay 50 contributors in USDC. Treasury is in ETH.

```
Swap ETH → USDC  →  Transfer USDC × 50 (multiTransfer)
```

Uses the built-in `.multiTransfer()` method. If the swap doesn't yield enough USDC to pay everyone, nothing executes. All 51 interlocking operations in a single gas-efficient transaction.

---

#### `13-portfolio-rebalance` — Multi-Sell, Single Buy
**Scenario:** Rebalance by exiting two positions and buying one target asset.

```
Sell TokenA → ETH  →  Sell TokenB → ETH  →  Buy TargetToken with combined ETH
```

All three swaps land in the same block at the prices you simulated. No partial rebalance risk.

---

#### `14-options-payoff` — Conditional Exercise
**Scenario:** Exercise an options contract only if the resulting profit meets a minimum threshold.

```
Exercise Option → Receive tokens  →  Swap → exact ETH  →  (revert if profit too low via slippage)
```

The swap's `amountOutMin` acts as the payoff condition. Zero smart contract logic needed.

---

## Project Structure

```
examples/
├── src/
│   ├── utils.ts               # Shared config, clients, mock addresses, ABIs
│   ├── 01-check-balance.ts
│   ├── 02-batch-eth-transfer.ts
│   ├── ...
│   └── 14-options-payoff.ts
├── .env.example
├── package.json
└── README.md
```

---

## Key SDK Concepts Used

| Pattern | SDK Method | Examples |
|---|---|---|
| Raw calldata call | `.add(target, calldata, value?)` | 05, 06, 07, 08, 09, 10, 11, 12 |
| ABI-typed call | `.addCall({ target, abi, functionName, args })` | 04, 05, 06, 09, 10, 11 |
| ERC20 approve | `.approve(token, spender, amount)` | Most examples |
| ERC20 transfer | `.transfer(token, to, amount)` | 03, 12 |
| Batch transfer | `.multiTransfer(token, [{to, amount}])` | 12 |
| Wrap/Unwrap ETH | `.wrapETH()` / `.unwrapWETH()` | 03, 04 |
| ETH transfer | `.sendETH(to, amount)` | 02 |
| Dry run | `.simulate()` | 03, 04 |
| Instant receipt | `.executeSync()` | 02, 03 |
| Standard execute | `.execute()` | 02 |

---

## Dependency Note

No `viem` import is needed in your application code. The SDK re-exports:

```typescript
// All from '@megaflow-labs/sdk', no separate viem install required
import {
  MegaFlowBuilder, MegaFlowClient, megaethMainnet,
  parseEther, parseUnits, formatEther, formatUnits,
  parseAbi, encodeFunctionData,
  privateKeyToAccount, isAddress,
  createPublicClient, createWalletClient, http,
} from '@megaflow-labs/sdk';
```

---

## Links

- **SDK npm:** [`@megaflow-labs/sdk`](https://www.npmjs.com/package/@megaflow-labs/sdk)
- **SDK docs:** [github.com/megaflow-labs/sdk](https://github.com/megaflow-labs/sdk)
- **MegaETH:** [megaeth.com](https://megaeth.com)
- **Website:** [megaflow.space](https://megaflow.space)
