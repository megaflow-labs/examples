import 'dotenv/config';
import {
    createPublicClient,
    createWalletClient,
    http,
    type PublicClient,
    type WalletClient,
    formatEther,
    parseAbi,
} from '@megaflow/sdk';
import { privateKeyToAccount } from '@megaflow/sdk';
import { megaethMainnet } from '@megaflow/sdk';

// ── Config ─────────────────────────────────────────────────────────────────
function requireEnv(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env var: ${name}`);
    return v;
}

export const PRIVATE_KEY = requireEnv('PRIVATE_KEY') as `0x${string}`;
export const ROUTER_ADDRESS = requireEnv('ROUTER_ADDRESS') as `0x${string}`;
export const RPC_URL = process.env.RPC_URL ?? 'https://mainnet.megaeth.com/rpc';

// ── Viem clients ───────────────────────────────────────────────────────────
export const account = privateKeyToAccount(PRIVATE_KEY);

export const publicClient: PublicClient = createPublicClient({
    chain: megaethMainnet,
    transport: http(RPC_URL, { timeout: 30_000 }),
});

export const walletClient: WalletClient = createWalletClient({
    account,
    chain: megaethMainnet,
    transport: http(RPC_URL, { timeout: 30_000 }),
});

// ── Helpers ────────────────────────────────────────────────────────────────
export async function printBalance(label: string, address: `0x${string}`) {
    const bal = await publicClient.getBalance({ address });
    console.log(`${label}: ${formatEther(bal)} ETH  (${address})`);
}

export function separator(title: string) {
    console.log(`\n${'─'.repeat(50)}`);
    console.log(`  ${title}`);
    console.log(`${'─'.repeat(50)}`);
}

// ── Mock Contract Addresses for Examples ──────────────────────────────────
export const MOCK_WETH = '0x4200000000000000000000000000000000000006' as `0x${string}`;
export const MOCK_USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as `0x${string}`;
export const MOCK_AAVE_POOL = '0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2' as `0x${string}`;
export const MOCK_NFT_MARKET = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as `0x${string}`; // Seaport
export const MOCK_NFT_STAKING = '0x1000000000000000000000000000000000000000' as `0x${string}`;
export const MOCK_L1_BRIDGE = '0x9000000000000000000000000000000000000000' as `0x${string}`;
export const MOCK_AIRDROP = '0x9999999999999999999999999999999999999999' as `0x${string}`;

// ── Standard ABIs (no viem import needed — parseAbi comes from SDK) ────────
export const STANDARD_ERC20_ABI = parseAbi([
    'function balanceOf(address) view returns (uint256)',
    'function approve(address spender, uint256 amount) returns (bool)',
    'function transfer(address to, uint256 amount) returns (bool)'
]);

export const AAVE_ABI = parseAbi([
    'function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)',
    'function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)',
    'function repay(address asset, uint256 amount, uint256 interestRateMode, address onBehalfOf) returns (uint256)',
]);

export const SEAPORT_ABI = parseAbi([
    'function fulfillBasicOrder((address considerationToken, uint256 considerationIdentifier, uint256 considerationAmount, address offerer, address zone, address offerToken, uint256 offerIdentifier, uint256 offerAmount, uint8 basicOrderType, uint256 startTime, uint256 endTime, bytes32 zoneHash, uint256 salt, bytes32 offererConduitKey, bytes32 fulfillerConduitKey, uint256 totalOriginalAdditionalRecipients, (uint256 amount, address recipient)[] additionalRecipients, bytes signature)) payable returns (bool)'
]);
