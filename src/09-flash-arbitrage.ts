/**
 * Use Case #9 — Flash Arbitrage (DEX A → DEX B)
 *
 * Traditional arbitrage requires writing an arbitrage smart contract, deploying it,
 * and maintaining it. With MegaFlow, an EOA (regular wallet) can execute 
 * a pure atomic arbitrage trade in 1 transaction without custom contracts.
 *
 * 1. Swap USDC → ETH on SushiSwap (where ETH is cheap)
 * 2. Swap ETH → USDC on Uniswap V3 (where ETH is expensive)
 *
 * If the resulting USDC is less than the starting USDC, the transaction 
 * will revert naturally due to slippage checks, making it risk-free.
 */

import { parseUnits, parseAbi } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { walletClient, separator, MOCK_USDC, MOCK_WETH } from './utils.js';

// Mocks for DEX Routers
const SUSHISWAP_ROUTER = '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F' as `0x${string}`;
const UNISWAP_V3_ROUTER = '0xE592427A0AEce92De3Edee1F18E0157C05861564' as `0x${string}`;

const APPROVE_ABI = parseAbi([
    'function approve(address spender, uint256 amount) returns (bool)'
]);

async function main() {
    separator('Use Case #9 — Flash Arbitrage (No Custom Smart Contract Needed)');

    const STARTING_USDC = parseUnits('10000', 6); // 10,000 USDC Arb attempt

    // In production, you would use getKyberQuote or build exact calldata.
    const mockSushiSwapData = '0x11223344' as `0x${string}`;
    const mockUniV3SwapData = '0x55667788' as `0x${string}`;

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Approve SushiSwap to take our USDC
        .addCall({
            target: MOCK_USDC,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [SUSHISWAP_ROUTER, STARTING_USDC]
        })
        // Step 2: Buy ETH with USDC on SushiSwap
        .add(SUSHISWAP_ROUTER, mockSushiSwapData)
        // Step 3: Approve Uniswap V3 to take the WETH we just bought
        .addCall({
            target: MOCK_WETH,
            abi: APPROVE_ABI,
            functionName: 'approve',
            args: [UNISWAP_V3_ROUTER, 2n ** 256n - 1n]
        })
        // Step 4: Sell the ETH for USDC on Uniswap V3
        .add(UNISWAP_V3_ROUTER, mockUniV3SwapData);

    console.log('✅ Flow constructed.');
    console.log('Sequence: Approve USDC → Buy ETH (Sushi) → Approve ETH → Sell ETH (UniV3)');
    console.log('If the final DEX swap fails its "minimum output" slippage check, the ENTIRE transaction reverts.');
    console.log('Zero risk, zero custom smart contracts.');
}

main().catch((err) => { console.error(err); process.exit(1); });
