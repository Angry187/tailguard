// Clearly-labelled demo fixtures, used only when no CoinGecko key is set
// or the live API is unreachable. Never presented as live data.
export const PRESETS = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    symbol: "USDC", name: "USD Coin", priceUsd: 1.0, liquidityUsd: 48_200_000,
    volume24hUsd: 92_000_000, priceChange24h: 0.01, fdvUsd: 61_000_000_000,
    poolAgeDays: 1400, top10HolderPct: 38, mintAuthority: null, freezeAuthority: null,
    buySellRatio24h: 1.02,
  },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: {
    symbol: "BONK", name: "Bonk", priceUsd: 0.0000124, liquidityUsd: 6_400_000,
    volume24hUsd: 18_500_000, priceChange24h: -4.8, fdvUsd: 1_020_000_000,
    poolAgeDays: 1050, top10HolderPct: 21, mintAuthority: null, freezeAuthority: null,
    buySellRatio24h: 0.94,
  },
  So11111111111111111111111111111111111111112: {
    symbol: "SOL", name: "Wrapped SOL", priceUsd: 142.6, liquidityUsd: 210_000_000,
    volume24hUsd: 640_000_000, priceChange24h: 2.3, fdvUsd: 78_000_000_000,
    poolAgeDays: 1600, top10HolderPct: 12, mintAuthority: null, freezeAuthority: null,
    buySellRatio24h: 1.08,
  },
};
// A synthetic risky long-tail token so judges can see a BLOCK verdict.
export const RISKY_DEMO = {
  mint: "DEMO111111111111111111111111111111111111111",
  symbol: "MOONX", name: "MoonX (synthetic demo token)", priceUsd: 0.00031,
  liquidityUsd: 8_400, volume24hUsd: 61_000, priceChange24h: 148,
  fdvUsd: 4_900_000, poolAgeDays: 0.4, top10HolderPct: 71,
  mintAuthority: "DemoAuthority1111111111111111111111111111",
  freezeAuthority: "DemoAuthority1111111111111111111111111111",
  buySellRatio24h: 0.41,
};
export function mockToken(mint) {
  if (mint === RISKY_DEMO.mint) return { ...RISKY_DEMO };
  const p = PRESETS[mint];
  if (p) return { mint, ...p };
  // Deterministic pseudo-profile for any other mint, still labelled demo.
  let h = 0; for (const c of mint) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = (n) => ((h >> n) % 100) / 100;
  return {
    mint, symbol: "DEMO", name: "Unknown token (demo profile)",
    priceUsd: +(r(0) * 2).toFixed(6), liquidityUsd: Math.round(5_000 + r(3) * 900_000),
    volume24hUsd: Math.round(1_000 + r(5) * 400_000),
    priceChange24h: +((r(7) - 0.5) * 80).toFixed(1),
    fdvUsd: Math.round(100_000 + r(9) * 20_000_000),
    poolAgeDays: +(r(11) * 90).toFixed(1), top10HolderPct: Math.round(15 + r(13) * 65),
    mintAuthority: r(15) > 0.5 ? "DemoAuthority1111111111111111111111111111" : null,
    freezeAuthority: null, buySellRatio24h: +(0.4 + r(17)).toFixed(2),
  };
}
export const MOCK_WALLET = {
  solBalance: 2.418,
  holdings: [
    { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", amount: 350, valueUsd: 350 },
    { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", amount: 12_500_000, valueUsd: 155 },
    { mint: RISKY_DEMO.mint, symbol: "MOONX", amount: 900_000, valueUsd: 279 },
  ],
};
