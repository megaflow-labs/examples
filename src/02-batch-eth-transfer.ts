/**
 * Use Case #2 — Batch ETH transfers via MegaFlow SDK
 *
 * Sends ETH to two different addresses in a single atomic batch tx
 * through MegaRouter using the MegaFlowBuilder API.
 */

import { parseEther, formatEther } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, printBalance } from './utils.js';

// Target addresses
const ADDRESS_A = '0x000000000000000000000000000000000000dEaD' as `0x${string}`;
const ADDRESS_B = account.address;

const AMOUNT_EACH = parseEther('0.00005');

async function main() {
    separator('Use Case #2 — Batch ETH Transfers (via SDK)');

    await printBalance('Wallet', account.address);

    console.log(`\nSending to A   : 0.00005 ETH → ${ADDRESS_A}`);
    console.log(`Sending to B   : 0.00005 ETH → ${ADDRESS_B}`);

    // 1. Build the transaction using MegaFlowBuilder
    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        .sendETH(ADDRESS_A, AMOUNT_EACH)
        .sendETH(ADDRESS_B, AMOUNT_EACH);

    // 2. See total value required internally
    const required = await builder.calculateRequiredETH();
    console.log(`Required ETH   : ${formatEther(required)} ETH (with flat fee)`);

    // 3. Dry-run simulation first (safe!)
    console.log('\n⏳ Simulating batch...');
    const sim = await builder.simulate();
    if (!sim.success) {
        throw new Error(`Simulation failed: ${sim.error}`);
    }
    console.log(`✅ Simulation OK — ${sim.results?.length} calls will succeed`);

    // 4. Send real transaction
    console.log('\n⏳ Broadcasting batch tx...');
    const result = await builder.execute();

    console.log(`📦 Tx hash: ${result.hash}`);
    console.log(`✅ Confirmed in block #${result.receipt.blockNumber}`);
    console.log(`⛽ Gas used: ${result.gasUsed}`);

    await printBalance('\nWallet after', account.address);
    console.log(`\n🎉 Batch ETH transfer via SDK complete!`);
    console.log(`   MegaScan: https://www.megaexplorer.xyz/tx/${result.hash}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
