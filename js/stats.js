// Same formulas as Film Room's lib/analytics.ts.
export const points = game => game.fgm * 2 + game.tpm + game.ftm;
export const percent = (made, attempted) => attempted ? Math.round(made / attempted * 100) : 0;
export const average = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
export const effectiveFg = game => game.fga ? (game.fgm + .5 * game.tpm) / game.fga * 100 : 0;
export const one = value => (Math.round(value * 10) / 10).toFixed(1);

export function totals(games) {
  const sum = key => games.reduce((a, g) => a + (g[key] || 0), 0);
  return { gp: games.length, pts: games.reduce((a, g) => a + points(g), 0), reb: sum("reb"), ast: sum("ast"), stl: sum("stl"), blk: sum("blk"),
    fgm: sum("fgm"), fga: sum("fga"), tpm: sum("tpm"), tpa: sum("tpa"), ftm: sum("ftm"), fta: sum("fta"),
    pf: sum("pf"), tov: sum("tov"), oreb: sum("oreb"), dreb: sum("dreb"), defl: sum("deflections"), ptouch: sum("ptouch"), lb: sum("lb"), hf: sum("hf"), jb: sum("jb") };
}
// One game as the same shape totals() returns, so a game row and the season row share the columns below.
export const lineOf = g => ({ pts: points(g), reb: g.reb || 0, ast: g.ast || 0, stl: g.stl || 0, blk: g.blk || 0, fgm: g.fgm, fga: g.fga, tpm: g.tpm, tpa: g.tpa, ftm: g.ftm, fta: g.fta,
  pf: g.pf || 0, tov: g.tov || 0, oreb: g.oreb || 0, dreb: g.dreb || 0, defl: g.deflections || 0, ptouch: g.ptouch || 0, lb: g.lb || 0, hf: g.hf || 0, jb: g.jb || 0 });
// Box score columns, in reading order: points, fouls, shooting, turnovers, rebounds, then hustle stats.
export const boxColumns = [
  { key: "PTS", title: "Points", show: l => l.pts }, { key: "PF", title: "Personal fouls", show: l => l.pf },
  { key: "FG", title: "Field goals made-attempted", show: l => `${l.fgm}-${l.fga}` }, { key: "3PT", title: "Three-pointers made-attempted", show: l => `${l.tpm}-${l.tpa}` },
  { key: "FT", title: "Free throws made-attempted", show: l => `${l.ftm}-${l.fta}` }, { key: "TO", title: "Turnovers", show: l => l.tov },
  { key: "ORB", title: "Offensive rebounds", show: l => l.oreb }, { key: "DRB", title: "Defensive rebounds", show: l => l.dreb }, { key: "REB", title: "Total rebounds", show: l => l.reb },
  { key: "AST", title: "Assists", show: l => l.ast }, { key: "STL", title: "Steals", show: l => l.stl }, { key: "BLK", title: "Blocks", show: l => l.blk },
  { key: "DEFL", title: "Deflections", show: l => l.defl }, { key: "PAINT", title: "Paint touches", show: l => l.ptouch }, { key: "LB", title: "Loose balls", show: l => l.lb },
];
export const perGame = t => ({ pts: t.gp ? t.pts / t.gp : 0, reb: t.gp ? t.reb / t.gp : 0, ast: t.gp ? t.ast / t.gp : 0 });
