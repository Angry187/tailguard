---
title: TailGuard
emoji: 🛡️
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# TailGuard 🛡️ — a pre-trade guardrail agent for Solana long-tail tokens

**Superteam × CoinGecko "Long Tail" Hackathon · AI Agents track**

Most retail losses on Solana don't come from bad theses — they come from entering
tokens whose mint authority is still live, whose pool has $8k of liquidity, or whose
top 10 wallets own 70% of supply. TailGuard is an autonomous agent that checks all of
that *before* you trade, and keeps watching after.

Paste a token mint (or connect a wallet, read-only). The agent:

1. **Gathers** CoinGecko onchain data (price, pool liquidity, 24h volume, pool age,
   buy/sell balance, holder concentration) and Solana mint/freeze authorities.
2. **Scores** 8 grounded risk checks — every deduction cites the exact value and source.
3. **Decides** `ALLOW / CAUTION / BLOCK` and caps your entry size from pool liquidity
   (0.5% of liquidity for ALLOW, 0.1% for CAUTION, $0 for BLOCK).
4. **Watches** autonomously: re-checks on a timer and alerts only when a policy
   threshold breaks (liquidity −25%, verdict change, mint authority appears).
5. **Scans your wallet** and flags what share of your token value sits in BLOCK tokens.

No LLM, no invented numbers: the decision engine is deterministic, so the same data
always produces the same verdict — and every claim in the memo traces to a data field.

<!-- TODO before submission: 2–4 screenshots/GIFs here (BLOCK verdict, ALLOW verdict,
     wallet scan, watch alert). Required by the listing. -->

## Run it (judges: 30 seconds, zero dependencies)

```bash
node server.js          # Node >= 18, nothing to install
# open http://localhost:4173
npm test                # decision-engine tests
```

Without an API key it runs in **clearly-labelled DEMO mode** (fixtures, including a
synthetic risky token that demonstrates a BLOCK verdict). For live data:

```bash
cp .env.example .env    # then set your key, or export directly:
COINGECKO_API_KEY=<your key> COINGECKO_API_TYPE=pro node server.js   # Analyst/hackathon key
COINGECKO_API_KEY=<your key> COINGECKO_API_TYPE=demo node server.js  # free Demo key
```

## How CoinGecko API is used

CoinGecko is the core market-data engine; without it there is no verdict.

| Endpoint | What TailGuard takes from it |
|---|---|
| `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` | price, FDV, symbol/name, holder concentration |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | per-pool liquidity (`reserve_in_usd`), 24h volume, price change, buy/sell tx counts, pool creation time → liquidity depth, wash-trading ratio, sell pressure, pool age |
| `GET /onchain/networks/solana/trending_pools` | trending Solana pools panel |
| `GET /simple/price?ids=solana` | SOL reference price |

Analyst (hackathon) keys use `pro-api.coingecko.com` + `x-cg-pro-api-key`;
free Demo keys use `api.coingecko.com` + `x-cg-demo-api-key`. Market data is
attributed in the UI ("Data by CoinGecko") per the attribution guide.

## How Solana is used

Real mainnet integration, read-only — no signing, no funds ever move:

- `getAccountInfo` (jsonParsed) on the SPL mint → **mint & freeze authorities**
  straight from chain, the two highest-weighted checks.
- `getBalance` + `getTokenAccountsByOwner` → wallet exposure scan.
- Optional Phantom connect (`window.solana.connect()`) reads only the public key.
- Any Solana token mint can be analysed; pool data is Solana DEX data via CoinGecko onchain.

## Architecture

```
server.js          zero-dependency Node HTTP server + API routes
src/agent.js       deterministic decision engine (scoring, sizing, monitor policy)
src/coingecko.js   CoinGecko API client (pro/demo key handling)
src/solana.js      Solana JSON-RPC read-only client
src/mock.js        labelled demo fixtures (never shown as live)
public/            single-page UI (verdict, evidence table, agent trace, watch, wallet)
test/              node --test suite for the decision engine
```

## Built during the hackathon

Built from scratch during the 1–15 Dec 2026 build window for this hackathon.
No prior project code was reused.

## Honest limitations

- Holder concentration needs Analyst-tier Token Info fields; on lower tiers that
  check degrades gracefully and the evidence table shows its source.
- A guardrail reduces avoidable losses; it cannot predict price. Not financial advice.
- Public Solana RPC is rate-limited; set `SOLANA_RPC_URL` for heavy use.
