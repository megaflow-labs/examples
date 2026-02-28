/**
 * Use Case #11 — Airdrop Claim & Immediate Sell
 *
 * A highly anticipated airdrop goes live. Thousands of users try to claim
 * and sell immediately, crashing the price within seconds.
 * 
 * Traditional flow:
 * 1. Submit Claim TX -> Wait for block
 * 2. Submit Approve TX -> Wait for block
 * 3. Submit Sell TX -> Reverts due to slippage / Waiting for block...
 *
 * MegaFlow flow:
 * Claim, Approve, and Swap are executed in a single atomic transaction.
 * If the DEX swap fails because the price already tanked past your slippage
 * tolerance, the transaction reverts, and you KEEP your airdrop tokens to sell later.
 */

import { parseEther, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator, MOCK_AIRDROP } from './utils.js';

const NEW_TOKEN = '0xNEW0000000000000000000000000000000000000' as `0x${string}`;
const DEX_ROUTER = '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD' as `0x${string}`;

const AIRDROP_ABI = parseAbi([
    'function claim(uint256 amount, bytes32[] proof) returns (bool)'
]);
const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

async function main() {
    separator('Use Case #11 — Airdrop Claim & Immediate Sell');

    const CLAIM_AMOUNT = parseEther('1000'); // 1,000 Tokens
    const MERKLE_PROOF = ['0xaaabbb...' as `0x${string}`]; // Fake proof for example

    // DEX Swap Calldata (Sell exact tokens for ETH)
    const mockSwapData = '0x99887766' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Claim Airdrop
        .addCall({
            target: MOCK_AIRDROP,
            abi: AIRDROP_ABI,
            functionName: 'claim',
            args: [CLAIM_AMOUNT, MERKLE_PROOF]
        })
        // Step 2: Approve DEX to sell the tokens
        .addCall({
            target: NEW_TOKEN,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [DEX_ROUTER, CLAIM_AMOUNT]
        })
        // Step 3: Swap tokens for ETH (with built-in slippage protection)
        .add(DEX_ROUTER, mockSwapData);

    console.log('✅ Flow constructed.');
    console.log('You are guaranteed to either get the exact ETH you want, or kept the Airdrop tokens.');
}

main().catch((err) => { console.error(err); process.exit(1); });
