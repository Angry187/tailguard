// CoinGecko API client (core data source).
// Analyst/hackathon key -> pro host + x-cg-pro-api-key.
// Free Demo key        -> api host + x-cg-demo-api-key.
// No key               -> caller falls back to labelled demo fixtures.
// Field mapping verified against live pro-api responses on 11 Dec 2026
// (USDC + BONK onchain token/pools). Notes from that check:
// - Token attributes carry total_reserve_in_usd and aggregate volume_usd.h24.
//   Summing reserve_in_usd over the pools page is wrong: the page includes
//   spoof pools (USDC summed to $51.7B) and only covers 20 pools.
// - Pool price_change_percentage / transactions describe the BASE token.
//   For quote-side tokens (USDC in most pools) they describe the other
//   token, so momentum/buy-sell come from the deepest pool where our
//   mint is the base token, or null (unknown) when there is none.
// - Holder concentration is not returned by the onchain token endpoint,
//   so top10HolderPct is null (unknown), never a fabricated 0.
const TYPE = (process.env.COINGECKO_API_TYPE || "pro").toLowerCase();
const KEY = process.env.COINGECKO_API_KEY || "";
export const hasKey = () => Boolean(KEY);
const base = () => process.env.COINGECKO_BASE_URL
  || (TYPE === "demo"
    ? "https://api.coingecko.com/api/v3"
    : "https://pro-api.coingecko.com/api/v3");
const headers = () => TYPE === "demo"
  ? { "x-cg-demo-api-key": KEY, accept: "application/json" }
  : { "x-cg-pro-api-key": KEY, accept: "application/json" };

async function cg(path) {
  const res = await fetch(base() + path, { headers: headers(), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path}`);
  return res.json();
}

// Pure mapping from CoinGecko onchain token + pools payloads, exported
// so tests can run it against captured live responses.
export function mapSolanaToken(mint, token, pools) {
  const a = token?.data?.attributes || {};
  const poolList = pools?.data || token?.included || [];
  const isBase = (p) =>
    p?.relationships?.base_token?.data?.id?.endsWith(mint);
  const byReserve = [...poolList].sort((x, y) =>
    Number(y?.attributes?.reserve_in_usd || 0) - Number(x?.attributes?.reserve_in_usd || 0));
  const ref = byReserve.find(isBase) || null; // deepest pool pricing our mint
  const refAttrs = ref?.attributes || {};
  const liquidityUsd = Number(a.total_reserve_in_usd || 0)
    || poolList.reduce((s, p) => s + Number(p?.attributes?.reserve_in_usd || 0), 0);
  const oldest = poolList.map(p => p?.attributes?.pool_created_at).filter(Boolean).sort()[0];
  const holders = a.top_10_holder_percentage ?? a.holders?.top_10_percentage;
  return {
    mint,
    symbol: a.symbol || "?", name: a.name || "Unknown",
    priceUsd: Number(a.price_usd || refAttrs.base_token_price_usd || 0),
    liquidityUsd: Math.round(liquidityUsd),
    volume24hUsd: Math.round(Number(a.volume_usd?.h24 || refAttrs.volume_usd?.h24 || 0)),
    priceChange24h: ref ? Number(refAttrs.price_change_percentage?.h24 || 0) : null,
    fdvUsd: Math.round(Number(a.fdv_usd || 0)),
    poolAgeDays: oldest ? +(((Date.now() - Date.parse(oldest)) / 864e5)).toFixed(1) : 0,
    top10HolderPct: holders == null ? null : Number(holders),
    buySellRatio24h: ref ? ratio(refAttrs.transactions?.h24) : null,
    dex: ref?.relationships?.dex?.data?.id
      || byReserve[0]?.relationships?.dex?.data?.id || null,
    poolCount: poolList.length,
  };
}

// Onchain token data + top pools for a Solana mint (GeckoTerminal data via CoinGecko).
export async function fetchSolanaToken(mint) {
  const [token, pools] = await Promise.all([
    cg(`/onchain/networks/solana/tokens/${mint}?include=top_pools`),
    cg(`/onchain/networks/solana/tokens/${mint}/pools?page=1`).catch(() => null),
  ]);
  return mapSolanaToken(mint, token, pools);
}
function ratio(tx) {
  if (!tx) return 1;
  const buys = Number(tx.buys || 0), sells = Number(tx.sells || 0);
  return sells ? +(buys / sells).toFixed(2) : 1;
}
export async function fetchSolPrice() {
  const d = await cg(`/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`);
  return d?.solana || null;
}
export async function fetchTrendingSolanaPools() {
  const d = await cg(`/onchain/networks/solana/trending_pools?page=1`);
  return (d?.data || []).slice(0, 5).map(p => ({
    name: p.attributes?.name, liquidityUsd: Math.round(Number(p.attributes?.reserve_in_usd || 0)),
    volume24hUsd: Math.round(Number(p.attributes?.volume_usd?.h24 || 0)),
  }));
}
