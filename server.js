// TailGuard server — zero dependencies, Node >= 18 (built-in fetch).
// Run: node server.js   (PORT env optional, default 4173)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assessToken, assessWallet, monitorTick } from "./src/agent.js";
import { hasKey, fetchSolanaToken, fetchTrendingSolanaPools } from "./src/coingecko.js";
import { fetchMintAuthorities, fetchWallet, isSolanaAddress } from "./src/solana.js";
import { mockToken, MOCK_WALLET, RISKY_DEMO } from "./src/mock.js";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "public");
const watchState = new Map(); // mint -> last snapshot (autonomous monitor)

async function analyze(mint) {
  const trace = [];
  let token, mode = "demo", marketSource = "Demo fixture (no API key set)";
  if (hasKey() && mint !== RISKY_DEMO.mint) {
    try {
      trace.push("CoinGecko: GET /onchain/networks/solana/tokens/{mint} + /pools");
      token = await fetchSolanaToken(mint);
      mode = "live"; marketSource = "CoinGecko API (onchain)";
    } catch (e) { trace.push(`CoinGecko live call failed (${e.message}) — falling back to labelled demo data`); }
  }
  if (!token) { token = mockToken(mint); trace.push("Using labelled demo fixture (set COINGECKO_API_KEY for live data)"); }
  let chainSource = "Demo fixture";
  if (mint !== RISKY_DEMO.mint && isSolanaAddress(mint)) {
    try {
      trace.push("Solana RPC: getAccountInfo (SPL mint authorities, read-only)");
      const auth = await fetchMintAuthorities(mint);
      token = { ...token, ...auth }; chainSource = "Solana mainnet RPC";
    } catch (e) { trace.push(`Solana RPC unavailable (${e.message}) — authority fields from ${mode} data`); }
  }
  trace.push("Agent: applying 8 grounded risk checks, sizing cap from pool liquidity");
  const assessment = assessToken(token, { market: marketSource, chain: chainSource });
  return { mode, token, assessment, trace, attribution: "Market data by CoinGecko" };
}

const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname === "/api/health")
      return json(res, 200, { ok: true, app: "TailGuard", coingeckoKeyConfigured: hasKey(), mode: hasKey() ? "live" : "demo" });
    if (url.pathname === "/api/analyze") {
      const mint = url.searchParams.get("mint") || "";
      if (!isSolanaAddress(mint) && mint !== RISKY_DEMO.mint)
        return json(res, 400, { error: "Provide a valid Solana mint address (?mint=...)" });
      return json(res, 200, await analyze(mint));
    }
    if (url.pathname === "/api/watch") { // one autonomous monitor tick
      const mint = url.searchParams.get("mint") || RISKY_DEMO.mint;
      const cur = await analyze(mint);
      const snap = { ...cur.token, assessment: cur.assessment };
      const alerts = monitorTick(watchState.get(mint), snap);
      watchState.set(mint, snap);
      return json(res, 200, { mint, alerts, verdict: cur.assessment.verdict, score: cur.assessment.score, mode: cur.mode });
    }
    if (url.pathname === "/api/wallet") {
      const address = url.searchParams.get("address") || "";
      let wallet = MOCK_WALLET, mode = "demo";
      if (isSolanaAddress(address)) {
        try { const w = await fetchWallet(address); wallet = { solBalance: w.solBalance, holdings: w.holdings.map(h => ({ ...h, symbol: h.mint.slice(0, 4) + "…", valueUsd: 0 })) }; mode = "live-rpc"; }
        catch { /* keep demo wallet, labelled below */ }
      }
      const assessments = {};
      for (const h of wallet.holdings) assessments[h.mint] = (await analyze(h.mint)).assessment;
      return json(res, 200, { mode, wallet, assessments, summary: assessWallet(wallet, assessments) });
    }
    if (url.pathname === "/api/trending") {
      if (hasKey()) { try { return json(res, 200, { mode: "live", pools: await fetchTrendingSolanaPools() }); } catch {} }
      return json(res, 200, { mode: "demo", pools: [
        { name: "SOL / USDC", liquidityUsd: 210_000_000, volume24hUsd: 640_000_000 },
        { name: "BONK / SOL", liquidityUsd: 6_400_000, volume24hUsd: 18_500_000 },
        { name: "MOONX / SOL (synthetic)", liquidityUsd: 8_400, volume24hUsd: 61_000 }] });
    }
    const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (file.includes("..")) return json(res, 400, { error: "bad path" });
    const body = await readFile(join(root, file));
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "text/plain" }); res.end(body);
  } catch { json(res, 404, { error: "not found" }); }
}).listen(process.env.PORT || 4173, () =>
  console.log(`TailGuard on http://localhost:${process.env.PORT || 4173} (${hasKey() ? "live CoinGecko" : "demo mode — set COINGECKO_API_KEY"})`));
