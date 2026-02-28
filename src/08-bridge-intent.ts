/**
 * Use Case #8 — Cross-Chain Intent (MegaETH → L1 Bridge)
 *
 * The user has an obscure token on MegaETH but wants USDC on L1.
 * Ordinarily:
 * 1. Swap ObscureToken → USDC on MegaETH
 * 2. Wait for block confirmation
 * 3. Approve USDC for the L1 Bridge
 * 4. Wait for block confirmation
 * 5. Call Bridge to withdraw to Ethereum L1
 *
 * With MegaFlow, the user executes exactly ONE transaction.
 * The obscure token goes in, L1 USDC comes out on the other side.
 */

import { parseUnits, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator, MOCK_L1_BRIDGE, MOCK_USDC } from './utils.js';

const SWAP_OUTPUT_ROUTER = '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D' as `0x${string}`;

const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

const BRIDGE_ABI = parseAbi([
    'function withdrawToL1(address token, uint256 amount, address recipient)'
]);

async function main() {
    separator('Use Case #8 — Atomic Cross-Chain Intent (Swap to Bridge)');

    const BRIDGE_AMOUNT = parseUnits('15000', 6); // We expect to get 15,000 USDC from the swap

    // Using standard user from walletClient
    const userAddress = walletClient.account!.address;

    // Mock Swap Data to convert OBSCURE_TOKEN to USDC
    const mockSwapData = '0xdeadbeef' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Swap Obscure Token to USDC (raw calldata from DEX aggregator)
        .add(SWAP_OUTPUT_ROUTER, mockSwapData)
        // Step 2: Approve the bridged USDC for the L1 Bridge Contract
        .addCall({
            target: MOCK_USDC,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [MOCK_L1_BRIDGE, BRIDGE_AMOUNT]
        })
        // Step 3: Call the Bridge
        .addCall({
            target: MOCK_L1_BRIDGE,
            abi: BRIDGE_ABI,
            functionName: 'withdrawToL1',
            args: [MOCK_USDC, BRIDGE_AMOUNT, userAddress]
        });

    console.log('✅ Flow constructed.');
    console.log('Batch operations mapped: DEX Swap → Bridge Approve → L1 Withdrawal.');
    console.log('A true "Intent": The user never touches the intermediate asset manually.');
}

main().catch((err) => { console.error(err); process.exit(1); });
