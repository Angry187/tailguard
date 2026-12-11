# Demo video script (≤ 3:00) — TailGuard

Format: screen recording of the live app (hosted demo or localhost) + voiceover
(English; subtitles burned in if possible). Upload YouTube (unlisted is fine if
anyone with the link can view) / Loom / X. Record at 1080p, browser zoom 110%.

| Time | On screen | Voiceover (approx.) |
|---|---|---|
| 0:00–0:20 | Landing page, DEMO/LIVE badge visible | "Every week, Solana traders lose money not on bad ideas, but on tokens with live mint authority and eight thousand dollars of liquidity. TailGuard is an agent that checks before you trade — and keeps watching after." |
| 0:20–0:55 | Click **⚠ risky demo token** → BLOCK verdict, score, evidence table scroll | "Paste a mint. The agent pulls CoinGecko onchain pool data and reads mint and freeze authorities directly from Solana. Eight grounded checks — liquidity, authorities, holder concentration, pool age, wash volume, sell pressure. Every deduction cites its exact value and source. Verdict: BLOCK, max entry zero dollars." |
| 0:55–1:25 | Click **USDC** (or BONK with live key) → ALLOW + position cap | "A healthy token passes, and TailGuard sizes your entry from pool liquidity — half a percent, so you never become the exit liquidity. Same data, same verdict, every time: no LLM, no invented numbers." |
| 1:25–1:55 | Start watch, show alert list (single tick + explain thresholds) | "Then it watches autonomously. It only alerts when a policy breaks — liquidity down twenty-five percent, verdict flips, mint authority appears. No noise." |
| 1:55–2:30 | Wallet scan (demo wallet or own wallet) → BLOCK exposure % | "Connect a wallet — read-only, it never signs — and it tells you what share of your money sits in BLOCK tokens, with the action to take." |
| 2:30–3:00 | Trending pools + agent trace; end card with repo URL | "CoinGecko data at the core, Solana authorities from chain, decisions you can audit. TailGuard: don't be exit liquidity. Repo and live demo in the submission." |

## Recording checklist
- [ ] Use the **live** CoinGecko key for the recording if available (badge shows LIVE);
      if recording in demo mode, say "demo data" out loud — never fake live results.
- [ ] Pre-open the app, presets tested, notifications off, no API key visible anywhere.
- [ ] Show the agent trace + evidence sources at least once (judging lens: grounded).
- [ ] End card: project name, GitHub URL, live demo URL.
- [ ] Export ≤ 3:00, check link opens in a private/incognito window.
