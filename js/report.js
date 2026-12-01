// Game report: the team's 3 best offensive areas and 3 weakest defensive areas, found by comparing each area with a typical
// high-school benchmark. Everything is computed from the published stats, so the same rules apply to every game.
const sum = (rows, key) => rows.reduce((a, r) => a + (r[key] || 0), 0);
const pct = (m, a) => a ? m / a * 100 : 0;
const r1 = v => (Math.round(v * 10) / 10).toFixed(1);
const plural = (n, word) => `${n} ${n === 1 ? word : /(ch|s|x)$/.test(word) ? word + "es" : word + "s"}`;

// Each candidate: how it compares with its benchmark (positive = better than typical), or null when there is too little data to judge.
function offenseCandidates(t, gp) {
  const fg = pct(t.fgm, t.fga), efg = t.fga ? (t.fgm + .5 * t.tpm) / t.fga * 100 : 0, three = pct(t.tpm, t.tpa), ft = pct(t.ftm, t.fta);
  const list = [];
  const add = (key, value, benchmark, higher, title, detail, enough) => {
    if (!enough) return;
    list.push({ key, title, detail, score: (higher ? value - benchmark : benchmark - value) / benchmark });
  };
  add("efg", efg, 40, true, "Efficient shooting", `${r1(efg)}% effective FG (${t.fgm}-${t.fga} from the field).`, t.fga >= 10);
  add("fg", fg, 36, true, "Made shots at a good clip", `${r1(fg)}% from the field (${t.fgm}-${t.fga}).`, t.fga >= 10);
  add("three", three, 28, true, "Hit from three", `${t.tpm}-${t.tpa} (${r1(three)}%) from three-point range.`, t.tpa >= 5);
  add("ft", ft, 60, true, "Converted at the free-throw line", `${t.ftm}-${t.fta} (${r1(ft)}%) on free throws.`, t.fta >= 4);
  add("ast", t.fgm ? t.ast / t.fgm * 100 : 0, 45, true, "Moved the ball", `${plural(t.ast, "assist")} on ${plural(t.fgm, "made field goal")} (${r1(t.fgm ? t.ast / t.fgm * 100 : 0)}%).`, t.fgm >= 5);
  add("tov", t.tov / gp, 14, false, "Took care of the ball", `${plural(t.tov, "turnover")}${gp > 1 ? ` (${r1(t.tov / gp)} a game)` : ""}.`, t.fga >= 10);
  add("oreb", t.oreb / gp, 8, true, "Crashed the offensive glass", `${plural(t.oreb, "offensive rebound")}.`, t.fga >= 10);
  add("paint", t.ptouch / gp, 10, true, "Got the ball inside", `${plural(t.ptouch, "paint touch")}.`, t.ptouch > 0 || t.fga >= 10);
  add("quick", t.quick / gp, 4, true, "Scored quickly", `${plural(t.quick, "basket")} in 7 seconds or less.`, t.quick > 0 || t.fga >= 10);
  return list;
}

// Weakest areas first. opp is the opponent's published totals for the game(s); without it only our own defensive stats are judged.
function defenseCandidates(t, gp, opp, scoredOn) {
  const list = [];
  const add = (key, value, benchmark, higher, title, detail, enough) => {
    if (!enough) return;
    list.push({ key, title, detail, score: (higher ? value - benchmark : benchmark - value) / benchmark });
  };
  if (opp) {
    const fg = pct(opp.fgm, opp.fga), three = pct(opp.tpm, opp.tpa);
    add("oppfg", fg, 38, false, "Contest shots", `The opponent shot ${r1(fg)}% from the field (${opp.fgm}-${opp.fga}).`, opp.fga >= 10);
    add("opp3", three, 28, false, "Run shooters off the three-point line", `The opponent hit ${opp.tpm}-${opp.tpa} (${r1(three)}%) from three.`, opp.tpa >= 5);
    add("oppft", opp.fta / gp, 10, false, "Stay out of foul trouble", `${plural(t.pf, "foul")} sent them to the line ${plural(opp.fta, "time")} (${opp.ftm}-${opp.fta}).`, opp.fga >= 10);
    add("forced", opp.tov / gp, 14, true, "Force more turnovers", `Only ${plural(opp.tov, "opponent turnover")}${gp > 1 ? ` (${r1(opp.tov / gp)} a game)` : ""}.`, opp.fga >= 10);
    add("oppPts", (opp.pts ?? 0) / gp, 45, false, "Limit points allowed", `Gave up ${opp.pts} points${gp > 1 ? ` (${r1(opp.pts / gp)} a game)` : ""}.`, (opp.pts ?? 0) > 0 && opp.fga >= 10);
    // The breakdown that led to the most baskets, when enough baskets are tagged to say anything.
    const tags = Object.entries(scoredOn || {}).filter(([name]) => name !== "Not tagged").sort((a, b) => b[1] - a[1]);
    const tagged = tags.reduce((a, [, n]) => a + n, 0);
    if (tags.length && tagged >= 4) add("tag", tags[0][1] / tagged * 100, 25, false, `Fix "${tags[0][0]}" breakdowns`, `${plural(tags[0][1], "basket")} allowed from it, the most of any tagged breakdown.`, true);
  }
  add("active", (t.stl + t.deflections) / gp, 10, true, "Get hands on more balls", `${plural(t.stl, "steal")} and ${plural(t.deflections, "deflection")}.`, t.fga >= 10);
  add("dreb", t.dreb / gp, 18, true, "Finish with defensive rebounds", `${plural(t.dreb, "defensive rebound")}.`, t.fga >= 10);
  return list;
}

// rows: every player row for the game(s); opp: summed opponent totals (or null); scoredOn: summed breakdown counts; gp: number of games.
export function gameReport(rows, opp, scoredOn, gp = 1) {
  const t = { fgm: sum(rows, "fgm"), fga: sum(rows, "fga"), tpm: sum(rows, "tpm"), tpa: sum(rows, "tpa"), ftm: sum(rows, "ftm"), fta: sum(rows, "fta"),
    ast: sum(rows, "ast"), oreb: sum(rows, "oreb"), dreb: sum(rows, "dreb"), tov: sum(rows, "tov"), stl: sum(rows, "stl"), deflections: sum(rows, "deflections"),
    pf: sum(rows, "pf"), ptouch: sum(rows, "ptouch"), quick: sum(rows, "quick") };
  const games = Math.max(1, gp);
  const strongest = offenseCandidates(t, games).sort((a, b) => b.score - a.score).slice(0, 3);
  const weakest = defenseCandidates(t, games, opp, scoredOn).sort((a, b) => a.score - b.score).slice(0, 3);
  return { offense: strongest, defense: weakest };
}

// Adds up the opponent totals and breakdown counts the snapshot published for each game.
export function oppFor(snapshot, videoIds) {
  const total = { fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, tov: 0, reb: 0, pf: 0, pts: 0 }, scoredOn = {};
  let found = false;
  for (const id of videoIds) {
    const g = snapshot.playByPlay?.[id];
    if (!g?.oppTotals) continue;
    found = true;
    for (const key of Object.keys(total)) total[key] += key === "pts" ? (g.score?.opp || 0) : (g.oppTotals[key] || 0);
    for (const [name, n] of Object.entries(g.scoredOn || {})) scoredOn[name] = (scoredOn[name] || 0) + n;
  }
  return found ? { opp: total, scoredOn } : { opp: null, scoredOn };
}
