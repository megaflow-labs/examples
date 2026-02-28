/**
 * Use Case #4 — The Yield Optimizer (Deposit + Stake)
 *
 * Demonstrates bundling 3 operations:
 * 1. Wrap ETH → WETH
 * 2. Approve WETH for Aave Pool
 * 3. Supply WETH to Aave to earn yield
 *
 * Everything executes atomically without waiting for block confirmations
 * between the wrapping, approving, and depositing.
 */

import { parseEther, formatEther } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, MOCK_WETH, MOCK_AAVE_POOL, AAVE_ABI } from './utils.js';

const DEPOSIT_AMOUNT = parseEther('1.5'); // 1.5 ETH

async function main() {
    separator('Use Case #4 — The Yield Optimizer (Aave Integration)');

    console.log(`Step 1: Wrap ETH → WETH (${formatEther(DEPOSIT_AMOUNT)} ETH)`);
    console.log(`Step 2: Approve WETH for Aave Pool`);
    console.log(`Step 3: Supply WETH to Aave`);

    // Build the atomic transaction flow
    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // 1. Wrap ETH into WETH
        .wrapETH(MOCK_WETH, DEPOSIT_AMOUNT)
        // 2. Approve the Lending Pool to spend our WETH
        .approve(MOCK_WETH, MOCK_AAVE_POOL, DEPOSIT_AMOUNT)
        // 3. Supply to the Lending Pool
        // supply(asset, amount, onBehalfOf, referralCode)
        .addCall({
            target: MOCK_AAVE_POOL,
            abi: AAVE_ABI,
            functionName: 'supply',
            args: [MOCK_WETH, DEPOSIT_AMOUNT, account.address, 0]
        });

    console.log('\n⏳ Simulating...');
    const sim = await builder.simulate();

    if (!sim.success) {
        throw new Error(`Simulation failed: ${sim.error}`);
    }
    console.log('✅ Simulation OK: Flash-deposit succeeded.');

    console.log('\n(Execution skipped in script because this is a simulated example.)');
}

main().catch((err) => { console.error(err); process.exit(1); });
