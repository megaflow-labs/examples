/**
 * Use Case #1 — Balance & Router Info Check using MegaFlow SDK
 */

import { formatEther } from '@megaflow/sdk';
import { MegaFlowClient, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, printBalance } from './utils.js';

async function main() {
    separator('Use Case #1 — Balance & Router Info (via SDK)');

    // 1. Initialize SDK Client
    const client = new MegaFlowClient({
        chain: megaethMainnet,
        walletClient,
    });

    // 2. Wallet balance
    await printBalance('Wallet (deployer)', account.address);

    // 3. Router on-chain state via SDK methods
    const [flatFee, feeCollector] = await Promise.all([
        client.getFlatFee(),
        client.getFeeCollector(),
    ]);

    console.log(`\nRouter Address : ${client.routerAddress}`);
    console.log(`Fee Collector  : ${feeCollector}`);
    console.log(`Flat Fee       : ${formatEther(flatFee)} ETH (${flatFee} wei)`);

    console.log('\n✅ Balance check complete!');
}

main().catch((err) => { console.error(err); process.exit(1); });
