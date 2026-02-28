/**
 * Use Case #3 — Multi-Step DeFi Batch (Wrap + Transfer WETH)
 *
 * Demonstrates the power of MegaFlow using the SDK:
 *  1. Wrap ETH → WETH (deposit)
 *  2. Transfer WETH to another address
 * All chained beautifully via the MegaFlowBuilder API.
 */

import { parseEther, parseAbi, formatEther } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, publicClient, walletClient, separator, printBalance } from './utils.js';

const WETH = '0x4200000000000000000000000000000000000006' as `0x${string}`;
const WRAP_AMOUNT = parseEther('0.0001'); // Wrap 0.0001 ETH → WETH
const SELF = account.address;

const WETH_ABI = parseAbi([
    'function balanceOf(address) view returns (uint256)',
]);

async function main() {
    separator('Use Case #3 — Wrap ETH + Transfer WETH (via SDK)');

    await printBalance('Wallet ETH', account.address);

    const wethBefore = await publicClient.readContract({
        address: WETH, abi: WETH_ABI, functionName: 'balanceOf', args: [SELF],
    }) as bigint;
    console.log(`WETH balance before: ${formatEther(wethBefore)} WETH`);

    console.log(`\nStep 1: Wrap     ${formatEther(WRAP_AMOUNT)} ETH → WETH`);
    console.log(`Step 2: Transfer ${formatEther(WRAP_AMOUNT)} WETH → self`);

    // 1. Build the Multi-Step Transaction using MegaFlowBuilder
    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Wrap ETH
        .wrapETH(WETH, WRAP_AMOUNT)
        // Step 2: Transfer the newly wrapped WETH
        .transfer(WETH, SELF, WRAP_AMOUNT);

    const required = await builder.calculateRequiredETH();
    console.log(`\nTotal ETH required: ${formatEther(required)} ETH`);

    // 2. Simulate
    console.log('\n⏳ Simulating...');
    const sim = await builder.simulate();
    if (!sim.success) {
        throw new Error(`Simulation failed: ${sim.error}`);
    }
    console.log('✅ Simulation OK');

    // 3. Execute
    console.log('\n⏳ Broadcasting...');
    const result = await builder.execute();

    console.log(`📦 Tx hash: ${result.hash}`);
    console.log(`✅ Confirmed in block #${result.receipt.blockNumber}`);
    console.log(`⛽ Gas used: ${result.gasUsed}`);

    const wethAfter = await publicClient.readContract({
        address: WETH, abi: WETH_ABI, functionName: 'balanceOf', args: [SELF],
    }) as bigint;
    console.log(`\nWETH balance after: ${formatEther(wethAfter)} WETH (gained: ${formatEther(wethAfter - wethBefore)})`);

    await printBalance('Wallet ETH after', account.address);
    console.log(`\n🎉 Multi-step atomic batch via SDK complete!`);
    console.log(`   MegaScan: https://www.megaexplorer.xyz/tx/${result.hash}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
