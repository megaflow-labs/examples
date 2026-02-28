/**
 * Use Case #7 — Token Snipe & Immediate Protect (DEX routing + Config)
 *
 * Buying a new token at launch is risky. You want to buy it and IMMEDIATELY 
 * set an allowance to a smart contract to protect your profits or set a limit order
 * to dump it if things go south.
 *
 * MegaFlow handles this in one atomic transaction:
 * 1. Swap ETH → NEW_TOKEN
 * 2. Approve NEW_TOKEN for the Stop-Loss Router
 *
 * If the Snipe fails (e.g. slippage too high), the whole thing reverts 
 * seamlessly.
 */

import { parseEther, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator } from './utils.js';

const NEW_TOKEN_ADDRESS = '0xB0b86991c6218b36c1d19D4a2e9Eb0cE3606eDGG' as `0x${string}`;
const STOP_LOSS_ROUTER = '0x1234567890123456789012345678901234567890' as `0x${string}`;
const UNISWAP_UNIVERSAL_ROUTER = '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD' as `0x${string}`;

const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

async function main() {
    separator('Use Case #7 — Token Snipe & Protect (DEX routing)');

    const ETH_TO_SPEND = parseEther('5'); // 5 ETH Snipe
    const MAX_APPROVAL = 2n ** 256n - 1n; // Infinite approval

    // Mock DEX calldata for the Snipe
    const mockSnipeData = '0x00112233' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // 1. Execute the Snipe trade
        .add(UNISWAP_UNIVERSAL_ROUTER, mockSnipeData, ETH_TO_SPEND)
        // 2. Immediately approve the purchased token for our Stop-Loss limit order protocol
        .addCall({
            target: NEW_TOKEN_ADDRESS,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [STOP_LOSS_ROUTER, MAX_APPROVAL]
        });

    console.log('✅ Sniper Flow constructed.');
    console.log('We secure the token and immediately permit dynamic trading protocols in the SAME BLOCK.');
}

main().catch((err) => { console.error(err); process.exit(1); });
