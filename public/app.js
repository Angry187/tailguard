const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let timer = null;

fetch("/api/health").then(r => r.json()).then(h => {
  const el = $("#mode");
  el.textContent = h.mode === "live" ? "● LIVE CoinGecko data" : "● DEMO MODE — set COINGECKO_API_KEY for live data";
  if (h.mode === "live") el.classList.add("live");
});
fetch("/api/trending").then(r => r.json()).then(d => {
  $("#trending").innerHTML = `<p class="src">${d.mode === "live" ? "Live" : "Demo"} · Data by CoinGecko</p>` +
    "<table><tr><th>Pool</th><th>Liquidity</th><th>24h volume</th></tr>" +
    d.pools.map(p => `<tr><td>${esc(p.name)}</td><td>$${p.liquidityUsd.toLocaleString()}</td><td>$${p.volume24hUsd.toLocaleString()}</td></tr>`).join("") + "</table>";
});

async function analyze(mint) {
  $("#result").innerHTML = "<p>Agent working…</p>";
  const d = await (await fetch("/api/analyze?mint=" + encodeURIComponent(mint))).json();
  if (d.error) { $("#result").innerHTML = `<p class="fail">${esc(d.error)}</p>`; return; }
  const a = d.assessment, t = d.token;
  $("#result").innerHTML = `
    <p><span class="verdict ${a.verdict}">${a.verdict}</span> · score <b>${a.score}/100</b> ·
    ${esc(t.symbol)} — ${esc(t.name)} · $${t.priceUsd} · liquidity $${t.liquidityUsd.toLocaleString()} ·
    max entry <b>$${a.maxPositionUsd.toLocaleString()}</b> · <span class="src">${d.mode === "live" ? "LIVE" : "DEMO data"} · ${esc(d.attribution)}</span></p>
    <div class="gauge"><i style="width:${a.score}%"></i></div>
    <p class="memo">${esc(a.memo)}</p>
    <table><tr><th>Check</th><th>Evidence (grounded)</th><th>Source</th><th>−pts</th></tr>
    ${a.checks.map(c => `<tr><td class="${c.status}">${c.status === "pass" ? "✓" : "✗"} ${esc(c.label)}</td>
      <td>${esc(c.evidence)}</td><td class="src">${esc(c.source)}</td><td>${c.pointsDeducted || ""}</td></tr>`).join("")}
    </table>
    <p class="src">Agent trace</p><div class="trace">${d.trace.map(esc).join("<br>")}</div>`;
}
$("#analyze").onclick = () => analyze($("#mint").value.trim());
document.querySelectorAll(".presets button").forEach(b => b.onclick = () => { $("#mint").value = b.dataset.mint; analyze(b.dataset.mint); });

$("#connect").onclick = async () => {
  if (!window.solana?.isPhantom) { alert("Phantom not detected — paste a wallet address below instead (read-only either way)."); return; }
  const r = await window.solana.connect(); // read-only: public key only, never signs
  $("#wallet").value = r.publicKey.toString(); scanWallet();
};

async function tick() {
  const mint = $("#mint").value.trim() || "DEMO111111111111111111111111111111111111111";
  const d = await (await fetch("/api/watch?mint=" + encodeURIComponent(mint))).json();
  d.alerts.forEach(al => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="${al.level === "critical" ? "fail" : al.level === "warn" ? "warn" : "pass"}">●</span> ${new Date().toLocaleTimeString()} — ${esc(al.text)}`;
    $("#alerts").prepend(li);
  });
}
$("#watchOnce").onclick = tick;
$("#watch").onclick = (e) => {
  if (timer) { clearInterval(timer); timer = null; e.target.textContent = "Start watching current mint (every 30s)"; }
  else { tick(); timer = setInterval(tick, 30000); e.target.textContent = "Stop watching"; }
};

async function scanWallet() {
  $("#walletResult").innerHTML = "<p>Scanning…</p>";
  const d = await (await fetch("/api/wallet?address=" + encodeURIComponent($("#wallet").value.trim()))).json();
  $("#walletResult").innerHTML = `
    <p><span class="src">${d.mode === "live-rpc" ? "LIVE Solana RPC" : "DEMO wallet"}</span> ·
    SOL balance <b>${d.wallet.solBalance}</b> · token value $${d.summary.totalTokenValueUsd.toLocaleString()} ·
    BLOCK exposure <b class="${d.summary.riskyExposurePct ? "fail" : "pass"}">${d.summary.riskyExposurePct}%</b></p>
    <table><tr><th>Token</th><th>Amount</th><th>Value</th><th>Agent verdict</th></tr>
    ${d.wallet.holdings.map(h => `<tr><td>${esc(h.symbol)}</td><td>${h.amount.toLocaleString()}</td>
      <td>$${(h.valueUsd || 0).toLocaleString()}</td>
      <td class="${d.assessments[h.mint]?.verdict}">${d.assessments[h.mint]?.verdict} (${d.assessments[h.mint]?.score})</td></tr>`).join("")}
    </table><p class="memo">${esc(d.summary.action)}</p>`;
}
$("#scanWallet").onclick = scanWallet;
analyze("DEMO111111111111111111111111111111111111111");
