import { h } from "./dom.js";
import { court } from "./court.js";
import { average, boxColumns, effectiveFg, lineOf, one, percent, perGame, points } from "./stats.js";
import { clipLines, defenseMix, scoredOnMix, hustleMix, playStamp, gamesFor, leaders, offenseMix, playerRows, playsFor, shotsOf, summary, teamGames, teamSeason, playKind, offenseKinds, defenseKinds, teamRecord } from "./model.js";
import { driveUrls } from "./clips.js";
import { pie } from "./pie.js";
import { gameReport, oppFor } from "./report.js";

const initials = name => name.split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();
const shortDate = v => new Date(v + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function rosterView(snapshot) {
  const list = snapshot.players.slice().sort((a, b) => a.number - b.number);
  return h("div", {},
    h("div", { class: "page-heading" }, h("div", {}, h("h1", {}, "Player Analytics"), h("p", { class: "season-tag" }, "2026-27 Varsity"), h("p", {}, "Individual game stats and performance insights."))),
    list.length ? h("div", { class: "roster-grid" }, list.map(p => {
      const t = summary(gamesFor(snapshot, p.id)), pg = perGame(t), d = snapshot.defense.find(r => r.playerId === p.id);
      return h("a", { class: "roster-tile", href: `#/player/${encodeURIComponent(p.id)}` },
        h("span", { class: "avatar", "aria-hidden": "true" }, initials(p.name)), h("strong", {}, `#${p.number} ${p.name}`),
        h("small", { class: "muted" }, [p.position, p.grade ? `Grade ${p.grade}` : ""].filter(Boolean).join(" · ") || "Varsity"),
        h("span", { class: "roster-stats" }, t.gp ? [["PTS", pg.pts], ["REB", pg.reb], ["AST", pg.ast]].map(([l, v]) => h("span", {}, h("b", {}, one(v)), l)) : h("em", { class: "muted" }, "No games logged")),
        d && (d.allowed > 0 || d.breakdowns > 0) ? h("small", { class: "muted" }, `Scored on: ${d.allowed} pts · Breakdowns: ${d.breakdowns}`) : null);
    })) : h("p", { class: "empty" }, "No players published yet."));
}

const TABS = ["Overview", "Offense", "Defense", "Clips", "Trends", "Notes"];
const sumMap = (rows, key) => rows.reduce((m, g) => { for (const [k, n] of Object.entries(g[key] || {})) m[k] = (m[k] || 0) + (n || 0); return m; }, {});

// Player page: header card with per-game stats, then Overview / Offense / Defense / Clips / Trends / Notes tabs.
// ui = { tab, clipType, clipGame, set(patch) } holds the tab and clip filters between renders.
export function profileView(snapshot, clips, playerId, gameId, setGame, openClip, ui = {}) {
  const player = snapshot.players.find(p => p.id === playerId);
  const tabName = TABS.includes(ui.tab) ? ui.tab : "Overview", set = ui.set || (() => {});
  const back = h("a", { class: "back", href: "#/players" }, "← All players");
  if (!player) return h("div", {}, back, h("p", { class: "empty" }, "That player isn't on the roster."));
  const all = gamesFor(snapshot, player.id);
  const selected = all.find(g => g.id === gameId);
  const rows = selected ? [selected] : all;
  const t = summary(rows), gp = t.gp;
  const per = v => gp ? one(v / gp) : "0.0";
  const stat = (label, value) => h("div", {}, h("span", {}, label), h("b", {}, value));
  const sub = [player.grade ? "Grade " + player.grade : "", `Notre Dame San Jose Regents ${player.squad || "Varsity"}`].filter(Boolean).join(" · ");
  if (!all.length) return h("div", {}, back, h("h1", {}, `#${player.number} ${player.name}`), h("p", { class: "empty" }, "No games published for this player yet."));

  const select = h("select", { "aria-label": "Game", onchange: e => setGame(e.target.value) },
    h("option", { value: "" }, `All games (${all.length})`),
    all.map(g => h("option", { value: g.id, selected: g.id === gameId }, `vs ${g.opponent} · ${shortDate(g.date)}`)));
  const head = h("div", { class: "panel profile-head" },
    h("span", { class: "avatar", "aria-hidden": "true" }, initials(player.name)),
    h("div", { class: "who" }, h("h1", {}, `#${player.number} ${player.name}`), h("p", { class: "muted" }, sub), h("label", { class: "game-pick" }, h("b", {}, "Game"), select)),
    h("div", { class: "stat-strip" }, stat("PTS/G", per(t.pts)), stat("REB/G", per(t.reb)), stat("AST/G", per(t.ast)), stat("STL/G", per(t.stl)), stat("BLK/G", per(t.blk)),
      stat("FG%", percent(t.fgm, t.fga) + "%"), stat("3PT%", percent(t.tpm, t.tpa) + "%"), stat("FT%", percent(t.ftm, t.fta) + "%"), stat("GP", gp)));
  const tabs = h("div", { class: "tabs tab-row", role: "group", "aria-label": "Player sections" }, TABS.map(n => h("button", { "aria-pressed": String(n === tabName), onclick: () => set({ tab: n }) }, n)));

  const kv = (label, value) => h("li", {}, h("span", {}, label), h("b", {}, value));
  const bars = entries => { const top = Math.max(1, ...entries.map(e => e[1])); return h("ul", { class: "mix" }, entries.map(([name, n]) => h("li", {}, h("span", {}, name), h("span", { class: "bar-track" }, h("span", { class: "bar", style: `width:${n / top * 100}%` })), h("b", {}, n)))); };
  const pct = (m, a) => `${m}-${a} (${percent(m, a)}%)`;
  const shots = shotsOf(rows), made = shots.filter(s => s.made).length;
  const chart = title => h("div", { class: "panel" }, h("h2", {}, title), court(shots),
    h("ul", { class: "legend" }, h("li", {}, h("span", { class: "dot made" }), ` Made (${made})`), h("li", {}, h("span", { class: "x" }, "×"), ` Missed (${shots.length - made})`)));
  const sumOf = key => rows.reduce((n, g) => n + (g[key] ?? 0), 0);

  const overview = () => {
    const hustlePanel = h("div", { class: "panel" }, h("h2", {}, `Hustle plays (${selected ? "this game" : "all games"})`), pie(hustleMix(rows), "Hustle plays"));
    const cell = (...v) => v.map(x => h("td", {}, x));
    const snap = h("div", { class: "panel" }, h("h2", {}, "Season snapshot"), h("ul", { class: "kv" },
      kv("PTS / Game", per(t.pts)), kv("REB / Game", per(t.reb)), kv("AST / Game", per(t.ast)), kv("BLK / Game", per(t.blk)), kv("3PT%", percent(t.tpm, t.tpa) + "%"),
      kv("Paint touches / Game", per(sumOf("ptouch"))), kv("Loose balls / Game", per(sumOf("lb"))), kv("7-sec scores / Game", per(sumOf("quick")))), h("p", { class: "muted tiny" }, `${gp} game${gp === 1 ? "" : "s"} logged`));
    const log = h("div", { class: "panel" }, h("h2", {}, selected ? `vs ${selected.opponent} · ${shortDate(selected.date)}` : `All games (${all.length})`), h("div", { class: "table-scroll" }, h("table", { class: "box-wide" },
      h("thead", {}, h("tr", {}, h("th", {}, "Game"), boxColumns.map(c => h("th", { title: c.title }, c.key)))),
      h("tbody", {}, all.map(g => h("tr", {}, h("td", {}, h("button", { class: "text-button", onclick: () => setGame(g.id) }, `vs ${g.opponent} · ${shortDate(g.date)}`)),
        cell(...boxColumns.map(c => c.show(lineOf(g))))))),
      h("tfoot", {}, h("tr", {}, h("td", {}, "Season total"), cell(...boxColumns.map(c => c.show(summary(all)))))))),
      h("p", { class: "muted tiny" }, `FG ${percent(t.fgm, t.fga)}% · 3PT ${percent(t.tpm, t.tpa)}% across ${gp} game${gp === 1 ? "" : "s"}. Pick a game here or in the Game dropdown to see its summary below.`));
    return h("div", {}, h("div", { class: "side-main" }, snap, h("div", { class: "stack" }, log, chart(`Shot chart (${selected ? "this game" : "all games"})`), hustlePanel)), pbpPanel());
  };

  const pbpPanel = () => {
    if (!selected) return null;
    const groups = playsFor(snapshot, selected.videoId, ui.pbpAll ? "" : player.id);
    const clipFor = noteId => clips.find(k => k.id === noteId && k.driveId);
    return h("div", { class: "panel", style: "margin-top:14px" }, h("h2", {}, `Play by play · vs ${selected.opponent}`),
      h("div", { class: "tabs", role: "group", "aria-label": "Play filter" },
        h("button", { "aria-pressed": String(!ui.pbpAll), onclick: () => set({ pbpAll: false }) }, `#${player.number} ${player.name.split(/\s+/).pop()}`),
        h("button", { "aria-pressed": String(!!ui.pbpAll), onclick: () => set({ pbpAll: true }) }, "All plays")),
      groups.length ? groups.map(g => h("div", {}, h("h3", { class: "pbp-period" }, g.period ? `Quarter ${g.period}` : "Quarter not set"),
        h("ul", { class: "pbp" }, g.plays.map(p => h("li", {}, h("b", {}, stampEl(snapshot, selected.videoId, p), kindTag(p, player.id)), h("span", {}, p.text),
          clipFor(p.noteId) ? h("button", { class: "text-button", onclick: () => openClip({ ...clipFor(p.noteId), description: p.text }) }, "▶ Clip") : null)))))
        : h("p", { class: "empty" }, snapshot.playByPlay?.[selected.videoId] ? "No plays involve this player in this game." : "No play-by-play was published for this game."));
  };

  const offense = () => {
    const efg = effectiveFg(t);
    const summaryPanel = h("div", { class: "panel" }, h("h2", {}, "Offensive summary"), h("ul", { class: "kv" },
      kv("Points", t.pts), kv("FG", pct(t.fgm, t.fga)), kv("3PT", pct(t.tpm, t.tpa)), kv("FT", pct(t.ftm, t.fta)), kv("eFG%", one(efg) + "%"), kv("Paint touches", sumOf("ptouch")), kv("Loose balls", sumOf("lb")), kv("Scored in 7 sec or less", sumOf("quick"))));
    const actions = Object.entries(sumMap(rows, "offense"));
    return h("div", { class: "three" }, summaryPanel, chart("Shot chart (offense)"),
      h("div", { class: "panel" }, h("h2", {}, "Offensive actions"), actions.length ? bars(actions) : h("p", { class: "muted" }, "No offensive actions logged yet.")));
  };

  const defense = () => {
    const d = snapshot.defense.find(r => r.playerId === player.id), cov = snapshot.defenseCoverage || { att: 0, attributed: 0 };
    const reasons = Object.entries(d?.reasons || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    const top = h("div", { class: "panel" }, h("h2", {}, `Season defense · ${player.squad || "Varsity"}`), h("div", { class: "two" },
      h("div", {}, h("h3", {}, "Scored on the most"), d && (d.scoredOn > 0 || d.defAtt > 0)
        ? h("ul", { class: "kv" }, kv("Shots defended", d.defAtt), kv("Defended FG%", d.defAtt ? percent(d.defMade, d.defAtt) + "%" : "—"), kv("Scored on", d.scoredOn), kv("Points allowed", d.allowed))
        : h("p", { class: "muted" }, "No opponent shots have a defender yet. In the game log, log an opponent shot, then pick who defended it.")),
      h("div", {}, h("h3", {}, "Defensive breakdowns"), reasons.length ? bars(reasons) : h("p", { class: "muted" }, "No breakdowns tagged yet. Use the Breakdown button in the game log."))),
      h("p", { class: "muted tiny" }, `Coverage: ${cov.attributed} of ${cov.att} logged opponent field goals name a shot defender. Defended FG% is attributed makes ÷ attributed attempts, not an overall defensive rating.`));
    const sum = h("div", { class: "panel" }, h("h2", {}, "Defensive summary"), h("ul", { class: "kv" },
      kv("Blocks", t.blk), kv("Steals", t.stl), kv("Rebounds", t.reb), kv("Contests", sumOf("contested")), kv("Deflections", sumOf("deflections"))));
    return h("div", {}, top, h("div", { class: "two", style: "margin-top:14px" }, sum));
  };

  const clipsTab = () => {
    const game = ui.clipGame ?? (selected?.videoId || ""), side = ui.clipSide || "", kinds = side === "OFF" ? offenseKinds : side === "DEF" ? defenseKinds : null, kind = kinds ? ui.clipKind || "" : "";
    const videos = [...new Map(all.map(g => [g.videoId, g])).values()];
    const { sections, plays, withClips } = clipLines(snapshot, clips, player.id, all, { game, side, kind });
    const line = (sec, p) => h("li", {}, h("b", {}, stampEl(snapshot, sec.game.videoId, p), kindTag(p, player.id)), h("span", {}, p.text),
      p.clip ? h("button", { class: "text-button", onclick: () => openClip({ ...p.clip, description: p.text }) }, "▶ Clip") : null);
    return h("div", { class: "panel" }, h("h2", {}, `Play by play (${plays} play${plays === 1 ? "" : "s"} · ${withClips} with clips)`),
      h("div", { class: "filters" },
        h("label", {}, h("b", {}, "Game"), h("select", { "aria-label": "Game", onchange: e => set({ clipGame: e.target.value }) }, h("option", { value: "" }, "All games"), videos.map(g => h("option", { value: g.videoId, selected: g.videoId === game }, `vs ${g.opponent} · ${shortDate(g.date)}`)))),
        h("div", { class: "tabs", role: "group", "aria-label": "Plays to show" },
          [["", "All plays"], ["OFF", "Offense"], ["DEF", "Defense"]].map(([value, text]) => h("button", { "aria-pressed": String(side === value), onclick: () => set({ clipSide: value, clipKind: "" }) }, text))),
        kinds ? h("div", { class: "tabs offense-filters", role: "group", "aria-label": "Kind of play" },
          kinds.map(([value, text]) => h("button", { class: value ? `kind-pill kind-${value}` : "", "aria-pressed": String(kind === value), onclick: () => set({ clipKind: value }) }, text))) : null),
      sections.map(sec => h("div", { class: "clip-game" }, h("h3", { class: "clip-game-title" }, `vs ${sec.game.opponent} · ${shortDate(sec.game.date)}`),
        sec.groups.length ? sec.groups.map(gr => h("div", {}, h("h4", { class: "pbp-period" }, gr.period ? `Quarter ${gr.period}` : "Quarter not set"), h("ul", { class: "pbp" }, gr.plays.map(p => line(sec, p)))))
          : h("p", { class: "muted" }, !sec.published ? "No play-by-play was published for this game." : kind ? "No plays of this kind for this player in this game." : side ? `No ${side === "OFF" ? "offensive" : "defensive"} plays for this player in this game.` : "No plays involve this player in this game."))));
  };

  const trends = () => {
    const list = h("div", { class: "two" }, [["Points", g => points(g)], ["Rebounds", g => g.reb || 0], ["Assists", g => g.ast || 0], ["Steals + blocks", g => (g.stl || 0) + (g.blk || 0)]].map(([title, f]) =>
      h("div", { class: "panel" }, h("h2", {}, title), bars(all.map(g => [`${shortDate(g.date)} vs ${g.opponent}`, f(g)])))));
    return list;
  };

  const notes = () => h("div", { class: "panel" }, h("h2", {}, "Notes"), h("p", { class: "muted" }, "No coach notes have been published for this player yet."));

  const body = { Overview: overview, Offense: offense, Defense: defense, Clips: clipsTab, Trends: trends, Notes: notes }[tabName]();
  return h("div", {}, back, head, tabs, body);
}

// The play's video time, linked to that moment in the game video when one is public.
// A colored pill naming the kind of play (assists say "Assist"); plays with no kind fall back to their plain label.
const kindTag = (play, playerId) => { const key = playKind(play, playerId); return key ? h("span", { class: `kind-tag kind-${key}` }, key === "assist" ? "Assist" : play.label) : play.label; };
const stampEl = (snapshot, videoId, play) => {
  const stamp = playStamp(snapshot, videoId, play);
  if (!stamp) return null;
  return h("span", { class: "pbp-time" }, stamp.href ? h("a", { href: stamp.href, target: "_blank", rel: "noopener", title: "Open the game video at this play" }, stamp.text) : stamp.text, " · ");
};

export function clipModal(clip, close) {
  const urls = driveUrls(clip.driveId);
  const onKey = e => { if (e.key === "Escape") done(); };
  const done = () => { document.removeEventListener("keydown", onKey); modal.remove(); close?.(); };
  const modal = h("div", { class: "modal", role: "dialog", "aria-modal": "true", onclick: e => { if (e.target === modal) done(); } },
    h("div", { class: "box" }, h("div", { class: "bar" }, h("strong", {}, clip.description),
      h("span", {}, h("a", { href: urls.view, target: "_blank", rel: "noopener" }, "Open in Drive"), " ", h("button", { onclick: done }, "Close"))),
      h("iframe", { src: urls.preview, allow: "autoplay", allowfullscreen: true, title: clip.description })));
  document.addEventListener("keydown", onKey);
  document.body.append(modal);
}

// Cover page for the Scouting tab until it is built.
export function scoutingView() {
  return h("div", { class: "cover" }, h("div", { class: "page-heading" }, h("div", {}, h("h1", {}, "Scouting"), h("p", { class: "season-tag" }, "2026-27 Varsity"))),
    h("div", { class: "panel cover-card" }, h("p", { class: "cover-kicker" }, "Regent Replay"), h("h2", {}, "Coming soon"),
      h("p", { class: "muted" }, "Opponent scouting reports will live here.")));
}

export function teamView(snapshot, key = "", setKey = () => {}) {
  const squad = "Varsity"; // JV is not published on this site
  const allGames = teamGames(snapshot, squad);
  const picked = allGames.find(g => g.key === key);
  const games = picked ? [picked] : allGames, t = teamSeason(games), gp = t.gp;
  const tile = (label, value) => h("div", {}, h("b", {}, value), h("span", {}, label));
  const per = value => gp ? one(value / gp) : "—";
  const stat = value => picked ? value : per(value); // one game shows totals; all games show per-game averages
  // Team points come from the final score when one is published (the players' lines can miss points), otherwise from the players' lines.
  const ptsOf = g => { const s = snapshot.playByPlay?.[g.videoId]?.score; return s && (s.us || s.opp) ? s.us : g.pts; };
  const teamPts = games.reduce((sum, g) => sum + ptsOf(g), 0);
  // Final score under the dropdown, when one game is picked and its score was published.
  // Overall record under the title: wins-losses across every game with a published score, win %, average score, and one chip per game
  // (W / L / – for no score) that opens that game.
  const record = (() => {
    const r = teamRecord(snapshot, allGames);
    const scoreOf = g => { const s = snapshot.playByPlay?.[g.videoId]?.score; return s && (s.us || s.opp) ? s : null; };
    const scored = allGames.map(scoreOf).filter(Boolean);
    if (!scored.length) return null;
    const avg = key => scored.reduce((a, s) => a + s[key], 0) / scored.length;
    const chips = allGames.filter(scoreOf).map(g => {
      const s = scoreOf(g), result = s.us > s.opp ? "W" : s.us < s.opp ? "L" : "T";
      return h("button", { type: "button", class: `result-chip ${result === "W" ? "win" : result === "L" ? "loss" : "tie"}`, "aria-pressed": String(g.key === key),
        title: `vs ${g.opponent} · ${shortDate(g.date)}· ${result} ${s.us}–${s.opp}`, onclick: () => setKey(g.key === key ? "" : g.key) }, result);
    });
    return h("div", { class: "team-record", "aria-label": `Team record ${r.w} wins, ${r.l} losses` },
      h("div", { class: "record-main" }, h("b", {}, `${r.w}–${r.l}${r.t ? `–${r.t}` : ""}`)),
      h("div", { class: "record-meta" }, h("span", {}, `Avg ${one(avg("us"))}–${one(avg("opp"))}`)),
      h("div", { class: "record-chips", role: "group", "aria-label": "Results by game; tap one to open that game" }, chips));
  })();
  const finalScore = g => {
    const s = g && snapshot.playByPlay?.[g.videoId]?.score;
    if (!s || (!s.us && !s.opp)) return null;
    const side = (n, name, cls) => h("div", { class: `board-side ${cls}` }, h("b", {}, n), h("small", {}, name));
    return h("div", { class: "final-board", "aria-label": `Final score: ${g.opponent} ${s.opp}, Regent ${s.us}` },
      side(s.opp, g.opponent, s.opp > s.us ? "lead" : ""), h("span", { class: "board-mid" }, "Final"), side(s.us, "Regent", s.us > s.opp ? "lead" : ""));
  };
  const heading = h("div", { class: "page-heading" }, h("div", {}, h("h1", {}, "Team Overview"), h("p", { class: "season-tag" }, "2026-27 Varsity"), h("p", {}, "Combined stats for every player logged in each game."),
    h("div", { class: "tabs record-row" }, record,
      allGames.length ? h("select", { "aria-label": "Game", onchange: e => setKey(e.target.value) },
        h("option", { value: "" }, `All games (${allGames.length})`),
        allGames.map(g => h("option", { value: g.key, selected: g.key === key }, `vs ${g.opponent} · ${shortDate(g.date)}`))) : null),
    finalScore(picked)));
  if (!allGames.length) return h("div", {}, heading, h("p", { class: "empty" }, `No ${squad} games published yet.`));

  const tiles = h("div", { class: "panel" }, h("div", { class: "tiles team-tiles" },
    tile(picked ? "PTS" : "PPG", stat(teamPts)), tile(picked ? "REB" : "RPG", stat(t.reb)), tile(picked ? "AST" : "APG", stat(t.ast)), tile(picked ? "STL" : "SPG", stat(t.stl)), tile(picked ? "BLK" : "BPG", stat(t.blk)),
    tile(picked ? "TOV" : "TOPG", stat(t.tov)), tile("FG%", percent(t.fgm, t.fga) + "%"), tile("3P%", percent(t.tpm, t.tpa) + "%"), tile("FT%", percent(t.ftm, t.fta) + "%"), tile("eFG%", one(effectiveFg(t)) + "%"),
    tile(picked ? "OREB" : "OREB/G", stat(t.oreb)), tile("GP", gp)));

  const cell = (...v) => v.map(x => h("td", {}, x));
  const lines = g => cell(...boxColumns.map(c => c.show(g)));
  // Game log: one row per game; tap a game to open every player's stats for it (a single picked game opens by itself).
  const who = id => snapshot.players.find(p => p.id === id);
  const gameRows = g => {
    const sorted = g.rows.slice().sort((a, b) => (who(a.playerId)?.number ?? 99) - (who(b.playerId)?.number ?? 99));
    const players = sorted.map(row => { const p = who(row.playerId); return h("tr", { class: "game-player", hidden: !picked }, h("td", {}, p ? `#${p.number} ${p.name}` : row.playerId), cell(...boxColumns.map(c => c.show(lineOf(row))))); });
    const toggle = h("button", { type: "button", class: "text-button game-toggle", "aria-expanded": String(!!picked), title: "Show each player's stats for this game",
      onclick: () => { const open = toggle.getAttribute("aria-expanded") !== "true"; toggle.setAttribute("aria-expanded", String(open)); players.forEach(r => { r.hidden = !open; }); } },
      `vs ${g.opponent} · ${shortDate(g.date)}`);
    return [h("tr", { class: "game-row" }, h("td", {}, toggle), lines({ ...g, pts: ptsOf(g) })), ...players];
  };
  const table = h("div", { class: "panel" }, h("h2", {}, "Game log"), h("div", { class: "table-scroll" }, h("table", { class: "box-wide" },
    h("thead", {}, h("tr", {}, h("th", {}, "Game"), boxColumns.map(c => h("th", { title: c.title }, c.key)))),
    h("tbody", {}, games.flatMap(gameRows)),
    picked ? null : h("tfoot", {}, h("tr", {}, h("td", {}, "Season"), lines({ ...t, pts: teamPts }))))));


  const board = (title, stat) => {
    const list = leaders(snapshot, squad, stat, 3, key);
    return h("div", {}, h("h3", { class: "pbp-period" }, title), list.length
      ? h("ol", { class: "leaders" }, list.map(r => h("li", {}, h("a", { href: `#/player/${encodeURIComponent(r.player.id)}` }, `#${r.player.number} ${r.player.name}`), h("b", {}, one(r.avg)))))
      : h("p", { class: "muted tiny" }, "None yet"));
  };
  const leadersPanel = h("div", { class: "panel" }, h("h2", {}, picked ? "Leaders" : "Leaders (per game)"),
    board("Points", "pts"), board("Rebounds", "reb"), board("Assists", "ast"), board("Steals", "stl"), board("Blocks", "blk"), board("Deflections", "defl"));

  const shots = games.flatMap(g => shotsOf(g.rows)), made = shots.filter(s => s.made).length;
  const chart = h("div", { class: "panel" }, h("h2", {}, `Team shot chart (${picked ? "this game" : "all games"})`), court(shots),
    h("ul", { class: "legend" }, h("li", {}, h("span", { class: "dot made" }), ` Made (${made})`), h("li", {}, h("span", { class: "x" }, "×"), ` Missed (${shots.length - made})`)));

  // Game report: 3 offensive strengths and 3 defensive areas to work on, for one game or one card per game.
  const reportBody = g => {
    const { opp, scoredOn } = oppFor(snapshot, [g.videoId]);
    const report = gameReport(g.rows, opp, scoredOn, 1);
    const list = (items, empty) => items.length ? h("ol", { class: "report-list" }, items.map(item => h("li", {}, h("b", {}, item.title), h("span", {}, item.detail)))) : h("p", { class: "muted tiny" }, empty);
    return h("div", { class: "report-grid" },
      h("div", {}, h("h3", { class: "report-good" }, "3 things we did well on offense"), list(report.offense, "Not enough shots logged for this game to judge the offense.")),
      h("div", {}, h("h3", { class: "report-work" }, "3 things to work on defensively"), list(report.defense, "Not enough film logged for this game to judge the defense.")));
  };
  const reportTitle = g => { const s = snapshot.playByPlay?.[g.videoId]?.score; return `vs ${g.opponent} · ${shortDate(g.date)}${s && (s.us || s.opp) ? ` · ${s.us > s.opp ? "W" : s.us < s.opp ? "L" : "T"} ${s.us}–${s.opp}` : ""}`; };
  const reportPanel = h("div", { class: "panel" }, h("h2", {}, picked ? "Game report" : "Game reports"),
    h("p", { class: "muted tiny" }, "Picked automatically by comparing each area with typical high-school numbers: the three best offensive areas and the three weakest defensive areas."),
    picked ? reportBody(picked)
      : [...games].reverse().map((g, i) => h("details", { class: "report-game", open: i === 0 }, h("summary", {}, reportTitle(g)), reportBody(g))));

  const mix = offenseMix(games), top = mix.length ? mix[0][1] : 1;
  const mixPanel = h("div", { class: "panel" }, h("h2", {}, "How shots were created"),
    mix.length ? h("ul", { class: "mix" }, mix.map(([name, n]) => h("li", {}, h("span", {}, name), h("span", { class: "bar", style: `width:${Math.max(4, n / top * 100)}%` }), h("b", {}, n))))
      : h("p", { class: "muted" }, "No shot types logged yet."));

  const defensePanel = h("div", { class: "panel" }, h("h2", {}, "Defenses played against"), h("p", { class: "muted tiny" }, "Our shot attempts against each defense the opponent was playing."),
    pie(defenseMix(snapshot, games), "Defenses played against"));
  const hustlePanel = h("div", { class: "panel" }, h("h2", {}, "Hustle plays"), h("p", { class: "muted tiny" }, "High fives, deflections, loose balls, jump balls won and paint touches."),
    pie(hustleMix(games.flatMap(g => g.rows)), "Hustle plays"));

  const scored = scoredOnMix(snapshot, games), scoredTop = scored.length ? scored[0][1] : 1;
  const scoredPanel = h("div", { class: "panel" }, h("h2", {}, "How we were scored on the most"),
    h("p", { class: "muted tiny" }, "Opponent made field goals by what went wrong or how it was inbounded. A basket with two tags counts under both."),
    scored.length ? h("ul", { class: "mix" }, scored.map(([name, n]) => h("li", {}, h("span", {}, name), h("span", { class: "bar-track" }, h("span", { class: "bar", style: `width:${Math.max(4, n / scoredTop * 100)}%` })), h("b", {}, n))))
      : h("p", { class: "muted" }, "No opponent baskets logged yet."));

  return h("div", {}, heading, tiles, reportPanel, h("div", { class: "two" }, chart, leadersPanel), h("div", { class: "two" }, defensePanel, hustlePanel), table, h("div", { class: "stack" }, mixPanel, scoredPanel));
}
