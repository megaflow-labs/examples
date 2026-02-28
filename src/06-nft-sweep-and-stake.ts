/**
 * Use Case #6 — NFT Sweep & Immediate Stake
 *
 * NFT snipers often buy an NFT and then, once they see the NFT in their wallet,
 * send a second transaction to stake it. This leaves them vulnerable to race conditions 
 * or missing the staking pool cap.
 *
 * MegaFlow perfectly solves this:
 * 1. Buy NFT on Marketplace (e.g. Seaport)
 * 2. Approve NFT for Staking Contract
 * 3. Stake the NFT
 * 
 * Atomically. If the staking pool is full, the whole transaction reverts,
 * meaning you don't even buy the NFT in the first place!
 */

import { parseAbi, parseEther, formatEther } from '@megaflow/sdk';
import { MegaFlowBuilder, megaethMainnet } from '@megaflow/sdk';
import { account, walletClient, separator, MOCK_NFT_MARKET, MOCK_NFT_STAKING } from './utils.js';

const ERC721_ABI = parseAbi([
    'function setApprovalForAll(address operator, bool approved)'
]);
const STAKING_ABI = parseAbi([
    'function stakeNFT(address collection, uint256 tokenId)'
]);

async function main() {
    separator('Use Case #6 — Atomic NFT Sweep & Stake');

    const NFT_COLLECTION = '0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e' as `0x${string}`;
    const TOKEN_ID = 42n;
    const PRICE = parseEther('0.5');

    const builder = new MegaFlowBuilder({ chain: megaethMainnet })
        .connect(walletClient)
        // Step 1: Buy the NFT (raw calldata from marketplace API)
        .add(MOCK_NFT_MARKET, '0xdeadbeef', PRICE)
        // Step 2: Approve the staking contract to take our NFTs
        .addCall({
            target: NFT_COLLECTION,
            abi: ERC721_ABI,
            functionName: 'setApprovalForAll',
            args: [MOCK_NFT_STAKING, true]
        })
        // Step 3: Stake the specific Token ID
        .addCall({
            target: MOCK_NFT_STAKING,
            abi: STAKING_ABI,
            functionName: 'stakeNFT',
            args: [NFT_COLLECTION, TOKEN_ID]
        });

    console.log('✅ Atomic NFT Workflow Built:');
    console.log(` 1. Pay ${formatEther(PRICE)} ETH to Market`);
    console.log(` 2. Acquire Token #${TOKEN_ID}`);
    console.log(` 3. Stake Token #${TOKEN_ID}`);
    console.log(`\nIf the staking pool capped out, the NFT purchase reverts. Zero risk.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
