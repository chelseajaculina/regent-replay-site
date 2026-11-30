// Same formulas as Film Room's lib/analytics.ts.
export const points = game => game.fgm * 2 + game.tpm + game.ftm;
export const percent = (made, attempted) => attempted ? Math.round(made / attempted * 100) : 0;
export const average = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
export const effectiveFg = game => game.fga ? (game.fgm + .5 * game.tpm) / game.fga * 100 : 0;
export const one = value => (Math.round(value * 10) / 10).toFixed(1);

export function totals(games) {
  const sum = key => games.reduce((a, g) => a + (g[key] || 0), 0);
  return { gp: games.length, pts: games.reduce((a, g) => a + points(g), 0), reb: sum("reb"), ast: sum("ast"), stl: sum("stl"), blk: sum("blk"),
    fgm: sum("fgm"), fga: sum("fga"), tpm: sum("tpm"), tpa: sum("tpa"), ftm: sum("ftm"), fta: sum("fta") };
}
export const perGame = t => ({ pts: t.gp ? t.pts / t.gp : 0, reb: t.gp ? t.reb / t.gp : 0, ast: t.gp ? t.ast / t.gp : 0 });
