// Solana read-only integration via public JSON-RPC. No signing, no funds,
// no wallet funding: getBalance, getTokenAccountsByOwner, getAccountInfo.
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
async function rpc(method, params) {
  const res = await fetch(RPC, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Solana RPC ${res.status}`);
  const d = await res.json();
  if (d.error) throw new Error(`Solana RPC: ${d.error.message}`);
  return d.result;
}
// Mint/freeze authorities straight from the SPL mint account (jsonParsed).
export async function fetchMintAuthorities(mint) {
  const r = await rpc("getAccountInfo", [mint, { encoding: "jsonParsed" }]);
  const info = r?.value?.data?.parsed?.info;
  if (!info) throw new Error("Mint account not found / not an SPL mint");
  return {
    mintAuthority: info.mintAuthority ?? null,
    freezeAuthority: info.freezeAuthority ?? null,
    decimals: info.decimals, supply: info.supply,
  };
}
export async function fetchWallet(owner) {
  const [bal, tokens] = await Promise.all([
    rpc("getBalance", [owner]),
    rpc("getTokenAccountsByOwner", [owner,
      { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
      { encoding: "jsonParsed" }]),
  ]);
  const holdings = (tokens?.value || []).map(t => {
    const i = t.account.data.parsed.info;
    return { mint: i.mint, amount: Number(i.tokenAmount.uiAmount || 0) };
  }).filter(h => h.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 20);
  return { solBalance: +((bal?.value || 0) / 1e9).toFixed(4), holdings };
}
export const isSolanaAddress = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s || "");
