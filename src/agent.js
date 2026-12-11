// TailGuard decision engine: deterministic, grounded, no LLM.
// Every point deducted cites the exact input value and its source,
// so a judge can trace each claim back to CoinGecko / Solana RPC data.
export function assessToken(t, sources = {}) {
  const checks = [];
  let score = 100;
  const add = (id, label, ok, points, evidence, source) => {
    if (!ok) score -= points;
    checks.push({ id, label, status: ok ? "pass" : points >= 20 ? "fail" : "warn",
      pointsDeducted: ok ? 0 : points, evidence, source });
  };
  const cg = sources.market || "CoinGecko API";
  const rpc = sources.chain || "Solana RPC (read-only)";

  add("liquidity", "Pool liquidity depth", t.liquidityUsd >= 100_000,
    t.liquidityUsd >= 25_000 ? 15 : 30,
    `Aggregate pool liquidity $${fmt(t.liquidityUsd)} (safe ≥ $100k)`, cg);
  add("mint-authority", "Mint authority renounced", !t.mintAuthority, 25,
    t.mintAuthority ? `Mint authority still live: ${short(t.mintAuthority)} — supply can be inflated`
                    : "Mint authority: none (renounced)", rpc);
  add("freeze-authority", "Freeze authority renounced", !t.freezeAuthority, 15,
    t.freezeAuthority ? `Freeze authority live: ${short(t.freezeAuthority)} — holdings can be frozen`
                      : "Freeze authority: none", rpc);
  add("holders", "Holder concentration",
    t.top10HolderPct != null && t.top10HolderPct <= 40,
    t.top10HolderPct == null ? 5 : t.top10HolderPct <= 60 ? 10 : 20,
    t.top10HolderPct == null
      ? "Top-10 holder share not returned by CoinGecko onchain endpoint (unknown, small deduction)"
      : `Top-10 holders own ${t.top10HolderPct}% of supply (safe ≤ 40%)`, cg);
  add("age", "Pool age", t.poolAgeDays >= 7, t.poolAgeDays >= 1 ? 8 : 15,
    `Oldest top pool is ${t.poolAgeDays} day(s) old (safe ≥ 7)`, cg);
  const volLiq = t.liquidityUsd > 0 ? t.volume24hUsd / t.liquidityUsd : 0;
  add("wash", "Volume/liquidity sanity", volLiq <= 3, 10,
    `24h volume is ${volLiq.toFixed(2)}× liquidity (suspicious > 3×)`, cg);
  add("momentum", "24h move not parabolic",
    t.priceChange24h != null && Math.abs(t.priceChange24h) <= 50,
    t.priceChange24h == null ? 4 : 8,
    t.priceChange24h == null
      ? "24h price change unknown (no pool prices this mint as base token)"
      : `24h price change ${t.priceChange24h}% (flag beyond ±50%)`, cg);
  add("sell-pressure", "Buy/sell balance",
    t.buySellRatio24h != null && t.buySellRatio24h >= 0.7,
    t.buySellRatio24h == null ? 4 : 8,
    t.buySellRatio24h == null
      ? "Buy/sell balance unknown (no pool prices this mint as base token)"
      : `Buy/sell ratio ${t.buySellRatio24h} (flag < 0.70 = heavy distribution)`, cg);

  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 75 ? "ALLOW" : score >= 45 ? "CAUTION" : "BLOCK";
  // Position cap: never risk more than 0.5% of pool liquidity in one entry,
  // scaled down further when the verdict is not clean.
  const capPct = verdict === "ALLOW" ? 0.005 : verdict === "CAUTION" ? 0.001 : 0;
  const maxPositionUsd = Math.round(t.liquidityUsd * capPct);
  const failed = checks.filter(c => c.status !== "pass");
  const memo = verdict === "BLOCK"
    ? `BLOCK ${t.symbol}: ${failed.map(c => c.label.toLowerCase()).join(", ")}. Do not enter; re-check only if authorities are renounced and liquidity deepens.`
    : verdict === "CAUTION"
    ? `CAUTION ${t.symbol}: tradable only small. Cap entry at $${fmt(maxPositionUsd)} (0.1% of pool liquidity) and re-run before adding. Watch: ${failed.map(c => c.label.toLowerCase()).join(", ") || "none"}.`
    : `ALLOW ${t.symbol}: grounded checks passed (see trace for any unknowns). Sensible cap $${fmt(maxPositionUsd)} (0.5% of pool liquidity) per entry.`;
  return { score, verdict, maxPositionUsd, checks, memo };
}

export function assessWallet(wallet, assessments) {
  const total = wallet.holdings.reduce((s, h) => s + h.valueUsd, 0);
  const risky = wallet.holdings.filter(h => assessments[h.mint]?.verdict === "BLOCK");
  const riskyUsd = risky.reduce((s, h) => s + h.valueUsd, 0);
  return {
    totalTokenValueUsd: Math.round(total),
    riskyExposureUsd: Math.round(riskyUsd),
    riskyExposurePct: total ? Math.round((riskyUsd / total) * 100) : 0,
    action: risky.length
      ? `Agent action: ${risky.map(h => h.symbol).join(", ")} flagged BLOCK — $${fmt(riskyUsd)} (${total ? Math.round(riskyUsd / total * 100) : 0}% of token value) should be exited or explicitly overridden by the owner.`
      : "Agent action: no BLOCK holdings. Keep monitoring liquidity and authorities.",
  };
}

// Autonomous monitor tick: compare a fresh snapshot with the last one and
// emit an alert only when a policy threshold is crossed (no noise).
export function monitorTick(prev, next) {
  const alerts = [];
  if (!prev) return [{ level: "info", text: `Watching ${next.symbol}: baseline score ${next.assessment.score} (${next.assessment.verdict}).` }];
  const liqDrop = prev.liquidityUsd ? (prev.liquidityUsd - next.liquidityUsd) / prev.liquidityUsd : 0;
  if (liqDrop >= 0.25) alerts.push({ level: "critical", text: `${next.symbol} liquidity fell ${(liqDrop * 100).toFixed(0)}% ($${fmt(prev.liquidityUsd)} → $${fmt(next.liquidityUsd)}). Possible rug / LP pull.` });
  if (prev.assessment.verdict !== next.assessment.verdict)
    alerts.push({ level: next.assessment.verdict === "BLOCK" ? "critical" : "warn",
      text: `${next.symbol} verdict changed ${prev.assessment.verdict} → ${next.assessment.verdict} (score ${prev.assessment.score} → ${next.assessment.score}).` });
  if (!prev.mintAuthority && next.mintAuthority)
    alerts.push({ level: "critical", text: `${next.symbol} mint authority appeared — supply inflation risk.` });
  if (!alerts.length) alerts.push({ level: "info", text: `${next.symbol} stable: score ${next.assessment.score}, liquidity $${fmt(next.liquidityUsd)}.` });
  return alerts;
}
const fmt = (n) => Number(n).toLocaleString("en-US");
const short = (a) => a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
