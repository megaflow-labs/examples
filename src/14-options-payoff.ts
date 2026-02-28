/**
 * Use Case #14 — Options-Style Conditional Exercise
 *
 * A user has an on-chain "option" or "warrant": a contract that allows them
 * to exercise and receive tokens. They want to:
 * 1. Exercise the option (receive underlying tokens)
 * 2. Immediately sell those tokens for ETH
 * 3. ONLY if the sale price meets a minimum profit threshold
 *
 * The swap's `amountOutMin` acts as the profit guard:
 * - If the underlying has crashed below the exercise cost → the swap reverts → the exercise also reverts
 * - If profitable → everything proceeds atomically
 *
 * This is "smart conditional execution" without deploying any smart contract.
 */

import { parseEther, parseUnits, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, MOCK_WETH } from './utils.js';

// Mock Options contract
const OPTIONS_CONTRACT = '0x0PTS0000000000000000000000000000000000000' as `0x${string}`;
const UNDERLYING_TOKEN = '0xUNDR0000000000000000000000000000000000000' as `0x${string}`;
const DEX_ROUTER = '0xE592427A0AEce92De3Edee1F18E0157C05861564' as `0x${string}`;

const OPTIONS_ABI = parseAbi([
    'function exercise(uint256 optionId, uint256 amount) returns (bool)'
]);
const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

async function main() {
    separator('Use Case #14 — Conditional Option Exercise');

    const OPTION_ID = 7n;
    const EXERCISE_AMOUNT = parseUnits('1000', 18); // 1000 underlying tokens

    // The minimum ETH we're willing to accept for the underlying tokens
    // If the sale yields less than this → whole transaction reverts
    const MIN_ETH_PROFIT = parseEther('0.05'); // Must net at least 0.05 ETH

    // Swap calldata: sell UNDERLYING_TOKEN → ETH with strict slippage (amountOutMin = MIN_ETH_PROFIT)
    // In production, this is generated from a DEX quote API
    const mockSellCalldata = '0xCAFEBABE' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Exercise the option → receive underlying tokens
        .addCall({
            target: OPTIONS_CONTRACT,
            abi: OPTIONS_ABI,
            functionName: 'exercise',
            args: [OPTION_ID, EXERCISE_AMOUNT]
        })
        // Step 2: Approve DEX to take the underlying tokens we just received
        .addCall({
            target: UNDERLYING_TOKEN,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [DEX_ROUTER, EXERCISE_AMOUNT]
        })
        // Step 3: Sell underlying → ETH
        // The swap's amountOutMin acts as our profit guard.
        // If price has crashed → swap reverts → exercise also reverts.
        .add(DEX_ROUTER, mockSellCalldata);

    console.log('✅ Conditional options exercise flow constructed.');
    console.log(`Option ID:       #${OPTION_ID}`);
    console.log(`Exercise amount: ${EXERCISE_AMOUNT} units`);
    console.log(`Min ETH profit:  ${MIN_ETH_PROFIT} wei`);
    console.log('\nBehavior:');
    console.log('  → If the underlying price is above strike: exercise + sell succeeds.');
    console.log('  → If the underlying crashed: swap fails slippage → exercise ALSO reverts.');
    console.log('  → Zero custom smart contract. Zero risk of exercising into a loss.');
}

main().catch((err) => { console.error(err); process.exit(1); });
