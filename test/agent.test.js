import { test } from "node:test";
import assert from "node:assert/strict";
import { assessToken, monitorTick } from "../src/agent.js";
import { mockToken, RISKY_DEMO } from "../src/mock.js";

test("USDC-like token is ALLOW with a liquidity-based cap", () => {
  const a = assessToken(mockToken("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"));
  assert.equal(a.verdict, "ALLOW"); assert.ok(a.score >= 75); assert.ok(a.maxPositionUsd > 0);
});
test("synthetic risky token is BLOCK with zero cap and cited failures", () => {
  const a = assessToken(mockToken(RISKY_DEMO.mint));
  assert.equal(a.verdict, "BLOCK"); assert.equal(a.maxPositionUsd, 0);
  assert.ok(a.checks.filter(c => c.status === "fail").length >= 3);
  assert.ok(a.checks.every(c => c.evidence && c.source));
});
test("monitor alerts on liquidity collapse, silent otherwise", () => {
  const t = mockToken("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
  const prev = { ...t, assessment: assessToken(t) };
  const crashed = { ...t, liquidityUsd: t.liquidityUsd * 0.4 };
  crashed.assessment = assessToken(crashed);
  assert.ok(monitorTick(prev, crashed).some(a => a.level === "critical"));
  assert.ok(monitorTick(prev, prev).every(a => a.level === "info"));
});

// Mapping shape captured from live pro-api responses (11 Dec 2026, BONK/USDC).
import { mapSolanaToken } from "../src/coingecko.js";
test("live mapping: aggregate reserve, base-pool momentum, unknown holders", () => {
  const mint = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
  const token = { data: { attributes: {
    name: "Bonk", symbol: "Bonk", price_usd: "0.00000186", fdv_usd: "163677012.94",
    total_reserve_in_usd: "1302150.09", volume_usd: { h24: "418163.46" } } } };
  const pool = (name, reserve, baseId, change, buys, sells) => ({
    attributes: { name, reserve_in_usd: String(reserve), pool_created_at: "2023-01-05T08:16:55Z",
      price_change_percentage: { h24: String(change) },
      transactions: { h24: { buys, sells } }, volume_usd: { h24: "1000" } },
    relationships: { base_token: { data: { id: `solana_${baseId}` } },
      dex: { data: { id: "orca" } } } });
  const pools = { data: [
    pool("Spoof / BONK", 9_000_000_000, "OtherMint111", 99, 1, 999), // quote-side spoof
    pool("Bonk / SOL", 180_736, mint, -1.28, 3697, 4351),
  ] };
  const t = mapSolanaToken(mint, token, pools);
  assert.equal(t.liquidityUsd, 1_302_150); // aggregate, not spoof-inflated sum
  assert.equal(t.volume24hUsd, 418_163);
  assert.equal(t.priceChange24h, -1.28); // base pool, not the spoof pool
  assert.equal(t.buySellRatio24h, 0.85);
  assert.equal(t.top10HolderPct, null); // absent upstream, never fabricated 0
  const quoteOnly = mapSolanaToken(mint, token, { data: [pools.data[0]] });
  assert.equal(quoteOnly.priceChange24h, null);
  assert.equal(quoteOnly.buySellRatio24h, null);
});
