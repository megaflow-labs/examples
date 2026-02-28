/**
 * Use Case #12 — Payroll Batching (Swap & Distribute)
 *
 * A DAO needs to pay 50 contributors in USDC, but the treasury only holds ETH.
 * Traditional approach: 1 swap tx + 50 separate transfer txs = 51 transactions.
 * With MegaFlow: 1 swap + 50 transfers in a single atomic transaction.
 * 
 * If the ETH→USDC swap doesn't yield enough USDC to pay all contributors,
 * the transaction cleanly reverts — no partial payroll, no accounting headaches.
 */

import { parseUnits } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator, MOCK_USDC } from './utils.js';

async function main() {
    separator('Use Case #12 — Payroll Batching & Treasury Management');

    // In a real scenario, this is fetched dynamically
    const contributors = Array.from({ length: 50 }, (_, i) => ({
        address: `0x${i.toString().padStart(40, '0')}` as `0x${string}`,
        amount: parseUnits('1000', 6) // $1,000 USDC per person
    }));

    // Mock Swap Data to convert ETH -> 50,000 USDC exactly
    const mockSwapData = '0x11112222' as `0x${string}`;
    const DEX_ROUTER = '0xE592427A0AEce92De3Edee1F18E0157C05861564' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient);

    // Step 1: Swap Treasury ETH to USDC (enough to pay everyone)
    builder.add(DEX_ROUTER, mockSwapData, parseUnits('15', 18)); // 15 ETH estimation for swap

    // Step 2: Mass transfer USDC directly to contributors using built-in multiTransfer
    builder.multiTransfer(
        MOCK_USDC,
        contributors.map(c => ({ to: c.address, amount: c.amount }))
    );

    console.log(`✅ Flow constructed.`);
    console.log(`Prepared atomic payroll: 1 Swap followed by ${contributors.length} discrete USDC transfers.`);
    console.log(`If the ETH swap doesn't yield enough USDC to pay everyone, the transaction cleanly reverts.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
