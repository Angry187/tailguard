# Submission checklist — Long Tail (AI Agents track)

Listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/
**Deadline: 15 Dec 2026 23:59 UTC = 16 Dec 2026 06:59 WIB** · Results 22 Dec 2026
Prizes/track: 1st $3,000 USDC + 1-yr Lite plan · 2nd $2,000 + Lite · 3rd $1,250 + Lite ·
4th–5th 1-yr Analyst plan only (no cash).

## Track choice & why
**AI Agents.** Judging lens: "does it act reliably on its own, and are its answers
grounded in data?" TailGuard is built exactly for that (deterministic agent, cited
evidence, autonomous watch). Seeker needs a native Android app (not feasible here);
Trading/Consumer are the most crowded and reward execution polish/fintech depth;
Analytics rewards original insight/media reach. AI Agents fits an AI-built product best.

## Needed from HENDRI (only he can do these — free, no payment anywhere)
- [ ] **By 13 Dec 2026 06:59 WIB (12 Dec 23:59 UTC):** register on Superteam Earn and
      fill the complimentary Analyst access form linked from the listing
      ("Claim your complimentary Analyst access"). Key arrives by email, free until
      31 Dec 2026 (500k calls, 500 RPM). **Never paste the key in chat/repo** — put it
      in `.env` / host env vars only. Leaked key = disqualification.
- [ ] **GitHub account** (public repo): create empty public repo (e.g. `tailguard`)
      and share the URL; code here gets pushed there. No keys in history.
- [ ] **Live demo hosting choice** (free tiers): Vercel / Render / Railway / Fly.io.
      Note: this is a Node server (API key must stay server-side) — static-only
      hosting (GitHub Pages) would expose the key, so use a free Node host and set
      `COINGECKO_API_KEY` + `COINGECKO_API_TYPE=pro` as env vars there.
- [ ] **Video upload account**: YouTube / Loom / X for the ≤3-min demo (script in DEMO.md).
- [ ] **X handle(s)** for the team field on the submission form, if asked.
- [ ] Submit on the AI Agents listing before the deadline with: live demo link,
      public GitHub repo, demo video link, README (in repo).

## Fallback if the Analyst claim is missed
- Free CoinGecko **Demo key** (coingecko.com/en/api, no card): ~10k calls/month,
  ~30 calls/min, onchain endpoints included. Set `COINGECKO_API_TYPE=demo`.
  Enough for judging/demo traffic; holder-concentration fields may be thinner.
- No key at all: app still runs in labelled DEMO mode (judges can run it from the
  README), but a live-data demo scores far better — claim the key.

## Pre-submit verification (do together before submitting)
- [ ] Live demo URL opens logged-out; badge shows LIVE with the real key.
- [ ] Analyze a real long-tail mint live; evidence values look sane vs coingecko.com.
- [ ] README has 2–4 screenshots/GIFs (listing requirement) + setup steps + .env.example.
- [ ] Repo history contains no API key (`git log -p | grep -i cg-` sanity check).
- [ ] Video ≤ 3:00, link viewable by anyone, shows grounded evidence + Solana data.
- [ ] Attribution "Data by CoinGecko" visible in UI (already implemented).
- [ ] One project, one track only. Built during 1–15 Dec window (stated in README).

## Remaining build work (Muse, after key/repo exist)
1. Verify live CoinGecko field mapping against the real Analyst response; fix any
   field-name drift (esp. holder concentration / Token Info security fields).
2. Screenshots/GIFs for README; polish copy.
3. Deploy to chosen free host; smoke-test live endpoints.
4. Optional upgrades if time: megafilter new-pool scout feed, Telegram alert webhook,
   watchlist persistence. Only if they don't break the grounded core.
