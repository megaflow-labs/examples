/**
 * Use Case #13 — Portfolio Rebalance (Multi-Sell → Single Buy)
 *
 * A trader holds TokenA and TokenB but wants to consolidate into one
 * target asset (e.g., ETH). Normally this takes:
 * - Tx 1: Approve TokenA for DEX
 * - Tx 2: Swap TokenA → ETH (wait, check price...)
 * - Tx 3: Approve TokenB for DEX
 * - Tx 4: Swap TokenB → ETH
 * - Tx 5: Combine and swap into TargetToken
 *
 * With MegaFlow: 1 transaction. All three swaps happen atomically at the 
 * prices you saw when you signed - no price drift between steps.
 */

import { parseUnits, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator } from './utils.js';

// Mock token and router addresses
const TOKEN_A = '0xAAAA000000000000000000000000000000000000' as `0x${string}`; // e.g. LINK
const TOKEN_B = '0xBBBB000000000000000000000000000000000000' as `0x${string}`; // e.g. UNI
const TARGET_TOKEN = '0x4200000000000000000000000000000000000006' as `0x${string}`; // WETH
const DEX_ROUTER = '0xE592427A0AEce92De3Edee1F18E0157C05861564' as `0x${string}`;

const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

async function main() {
    separator('Use Case #13 — Atomic Portfolio Rebalance');

    const AMOUNT_A = parseUnits('500', 18);  // 500 TokenA to sell
    const AMOUNT_B = parseUnits('200', 18);  // 200 TokenB to sell

    // In production: fetch these from a DEX aggregator quote API
    const swapAtoETH = '0x11112222' as `0x${string}`; // Calldata: sell TokenA for ETH
    const swapBtoETH = '0x33334444' as `0x${string}`; // Calldata: sell TokenB for ETH
    const buyTarget = '0x55556666' as `0x${string}`; // Calldata: buy TargetToken with all ETH

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Approve DEX to sell TokenA
        .addCall({
            target: TOKEN_A,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [DEX_ROUTER, AMOUNT_A]
        })
        // Step 2: Sell TokenA → ETH
        .add(DEX_ROUTER, swapAtoETH)
        // Step 3: Approve DEX to sell TokenB
        .addCall({
            target: TOKEN_B,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [DEX_ROUTER, AMOUNT_B]
        })
        // Step 4: Sell TokenB → ETH
        .add(DEX_ROUTER, swapBtoETH)
        // Step 5: Buy target token with all accumulated ETH
        .add(DEX_ROUTER, buyTarget);

    console.log('✅ Portfolio rebalance flow constructed.');
    console.log('Steps: Approve A → Sell A → Approve B → Sell B → Buy Target');
    console.log('All steps execute at the same block state — zero price drift between sells.');
    console.log('If any swap fails slippage, EVERYTHING reverts. No partial rebalance.');
}

main().catch((err) => { console.error(err); process.exit(1); });
