/**
 * Use Case #10 — Collateral Rescue / Debt Repayment
 *
 * A user's Aave position is close to liquidation. They don't have USDC to repay the loan,
 * but they do have WBTC in their wallet. They need to:
 * 1. Swap WBTC to USDC
 * 2. Approve Aave to take the USDC
 * 3. Repay the USDC debt
 * 4. Withdraw their unlocked ETH collateral
 *
 * If done sequentially, the user might get liquidated while waiting for the DEX swap
 * to confirm. MegaFlow does it all in 1 block, saving the position instantly.
 */

import { parseUnits, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, MOCK_USDC, MOCK_AAVE_POOL, AAVE_ABI } from './utils.js';

const MOCK_WBTC = '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599' as `0x${string}`;
const MOCK_WETH = '0x4200000000000000000000000000000000000006' as `0x${string}`;
const DEX_ROUTER = '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD' as `0x${string}`;

const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

const AAVE_REPAY_WITHDRAW_ABI = parseAbi([
    'function repay(address asset, uint256 amount, uint256 interestRateMode, address onBehalfOf) returns (uint256)',
    'function withdraw(address asset, uint256 amount, address to) returns (uint256)'
]);

async function main() {
    separator('Use Case #10 — Collateral Rescue (Swap → Repay → Withdraw)');

    const WBTC_TO_SELL = parseUnits('0.1', 8); // Sell 0.1 WBTC
    const USDC_TO_REPAY = parseUnits('5000', 6); // Repay $5000 debt
    const ETH_TO_WITHDRAW = 2n ** 256n - 1n; // Withdraw ALL unlocked collateral (max uint256)

    const mockSwapData = '0xaaaaBBBB' as `0x${string}`; // Calldata to sell WBTC for USDC

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // 1. Approve DEX to sell WBTC
        .addCall({
            target: MOCK_WBTC,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [DEX_ROUTER, WBTC_TO_SELL]
        })
        // 2. Dump WBTC for USDC
        .add(DEX_ROUTER, mockSwapData)
        // 3. Approve Aave to take the USDC we just acquired
        .addCall({
            target: MOCK_USDC,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [MOCK_AAVE_POOL, USDC_TO_REPAY]
        })
        // 4. Repay the Debt (Interest rate mode 2 = Variable)
        .addCall({
            target: MOCK_AAVE_POOL,
            abi: AAVE_REPAY_WITHDRAW_ABI,
            functionName: 'repay',
            args: [MOCK_USDC, USDC_TO_REPAY, 2n, account.address]
        })
        // 5. Withdraw the newly unlocked collateral (ETH/WETH)
        .addCall({
            target: MOCK_AAVE_POOL,
            abi: AAVE_REPAY_WITHDRAW_ABI,
            functionName: 'withdraw',
            args: [MOCK_WETH, ETH_TO_WITHDRAW, account.address]
        });

    console.log('✅ Flow constructed.');
    console.log('If the user relied on standard 3-step transactions, they could be liquidated. MegaFlow executes it in 10ms.');
}

main().catch((err) => { console.error(err); process.exit(1); });
