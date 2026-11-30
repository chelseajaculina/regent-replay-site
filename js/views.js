import { h } from "./dom.js";
import { court } from "./court.js";
import { average, effectiveFg, one, percent, perGame, points } from "./stats.js";
import { gamesFor, leaders, offenseMix, playerRows, playsFor, shotsOf, summary, teamGames, teamSeason } from "./model.js";
import { clipsForPlayer, driveUrls } from "./clips.js";

const initials = name => name.split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();
const shortDate = v => new Date(v + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function rosterView(snapshot, squad, setSquad) {
  const squads = ["Varsity", "JV"];
  const list = snapshot.players.filter(p => p.squad === squad).sort((a, b) => a.number - b.number);
  return h("div", {},
    h("div", { class: "page-heading" }, h("div", {}, h("h1", {}, "Player Analytics"), h("p", {}, "Individual game stats and performance insights."),
      h("div", { class: "tabs", role: "group", "aria-label": "Roster" }, squads.map(s =>
        h("button", { "aria-pressed": String(s === squad), onclick: () => setSquad(s) }, `${s} (${snapshot.players.filter(p => p.squad === s).length})`))))),
    list.length ? h("div", { class: "roster-grid" }, list.map(p => {
      const t = summary(gamesFor(snapshot, p.id)), pg = perGame(t), d = snapshot.defense.find(r => r.playerId === p.id);
      return h("a", { class: "roster-tile", href: `#/player/${encodeURIComponent(p.id)}` },
        h("span", { class: "avatar", "aria-hidden": "true" }, initials(p.name)), h("strong", {}, `#${p.number} ${p.name}`),
        h("small", { class: "muted" }, [p.position, p.grade ? `Grade ${p.grade}` : ""].filter(Boolean).join(" · ") || p.squad),
        h("span", { class: "roster-stats" }, t.gp ? [["PTS", pg.pts], ["REB", pg.reb], ["AST", pg.ast]].map(([l, v]) => h("span", {}, h("b", {}, one(v)), l)) : h("em", { class: "muted" }, "No games logged")),
        d && (d.allowed > 0 || d.breakdowns > 0) ? h("small", { class: "muted" }, `Scored on: ${d.allowed} pts · Breakdowns: ${d.breakdowns}`) : null);
    })) : h("p", { class: "empty" }, `No ${squad} players published yet.`));
}

export function profileView(snapshot, clips, playerId, gameId, setGame, openClip, pbpAll = false, setPbpAll = () => {}) {
  const player = snapshot.players.find(p => p.id === playerId);
  if (!player) return h("div", {}, h("a", { class: "back", href: "#/players" }, "← All players"), h("p", { class: "empty" }, "That player isn't on the roster."));
  const all = gamesFor(snapshot, player.id);
  const selected = all.find(g => g.id === gameId);
  const rows = selected ? [selected] : all;
  const t = summary(rows), pg = perGame(t);
  const tile = (label, value) => h("div", {}, h("b", {}, value), h("span", {}, label));
  const head = h("div", { class: "page-heading" }, h("div", {}, h("a", { class: "back", href: "#/players" }, "← All players"),
    h("h1", {}, `#${player.number} ${player.name}`), h("p", {}, [player.squad, player.position, player.grade ? "Grade " + player.grade : ""].filter(Boolean).join(" · "))));
  if (!all.length) return h("div", {}, head, h("p", { class: "empty" }, "No games published for this player yet."));

  const select = h("select", { "aria-label": "Game", onchange: e => setGame(e.target.value) },
    h("option", { value: "" }, `All games (${all.length})`),
    all.map(g => h("option", { value: g.id, selected: g.id === gameId }, `vs ${g.opponent} · ${shortDate(g.date)}`)));
  const tiles = selected
    ? [tile("PTS", points(selected)), tile("REB", selected.reb), tile("AST", selected.ast), tile("STL", selected.stl), tile("BLK", selected.blk), tile("FG%", percent(selected.fgm, selected.fga) + "%"), tile("3P%", percent(selected.tpm, selected.tpa) + "%"), tile("eFG%", one(effectiveFg(selected)) + "%")]
    : [tile("GP", t.gp), tile("PPG", one(pg.pts)), tile("RPG", one(pg.reb)), tile("APG", one(pg.ast)), tile("SPG", one(t.stl / t.gp)), tile("BPG", one(t.blk / t.gp)), tile("FG%", percent(t.fgm, t.fga) + "%"), tile("3P%", percent(t.tpm, t.tpa) + "%")];

  const cell = (...v) => v.map(x => h("td", {}, x));
  const table = h("div", { class: "table-scroll" }, h("table", {},
    h("thead", {}, h("tr", {}, ["Game", "PTS", "REB", "AST", "STL", "BLK", "FG", "3P", "FT"].map(x => h("th", {}, x)))),
    h("tbody", {}, all.map(g => h("tr", {}, h("td", {}, h("button", { class: "text-button", onclick: () => setGame(g.id) }, `vs ${g.opponent} · ${shortDate(g.date)}`)),
      cell(points(g), g.reb, g.ast, g.stl, g.blk, `${g.fgm}-${g.fga}`, `${g.tpm}-${g.tpa}`, `${g.ftm}-${g.fta}`)))),
    h("tfoot", {}, h("tr", {}, h("td", {}, "Season"), (() => { const s = summary(all); return cell(s.pts, s.reb, s.ast, s.stl, s.blk, `${s.fgm}-${s.fga}`, `${s.tpm}-${s.tpa}`, `${s.ftm}-${s.fta}`); })()))));

  const shots = shotsOf(rows);
  const made = shots.filter(s => s.made).length;
  const chart = h("div", { class: "panel" }, h("h2", {}, `Shot chart (${selected ? "this game" : "all games"})`), court(shots),
    h("ul", { class: "legend" }, h("li", {}, h("span", { class: "dot made" }), ` Made (${made})`), h("li", {}, h("span", { class: "x" }, "×"), ` Missed (${shots.length - made})`)));

  const d = snapshot.defense.find(r => r.playerId === player.id);
  const defense = h("div", { class: "panel" }, h("h2", {}, "Defense (season)"),
    d ? h("div", { class: "tiles", style: "grid-template-columns:repeat(auto-fit,minmax(110px,1fr))" }, tile("Shots defended", d.defAtt), tile("Defended FG%", d.defAtt ? percent(d.defMade, d.defAtt) + "%" : "—"), tile("Scored on", d.scoredOn), tile("Points allowed", d.allowed), tile("Breakdowns", d.breakdowns))
      : h("p", { class: "empty" }, "No defensive possessions logged for this player yet."));

  const c = clipsForPlayer(clips, player.id, selected?.videoId || "");
  const clipBlock = (title, list) => list.length ? h("div", { class: "panel" }, h("h2", {}, `${title} (${list.length})`),
    h("ul", { class: "clip-list" }, list.map(k => h("li", {}, h("button", { onclick: () => openClip(k) }, `▶ ${k.description} · ${mmss(k.start)}`))))) : null;

  const pbp = (() => {
    if (!selected) return h("div", { class: "panel" }, h("h2", {}, "Play by play"), h("p", { class: "muted" }, "Pick a game above to see its play by play."));
    const groups = playsFor(snapshot, selected.videoId, pbpAll ? "" : player.id);
    const clipFor = noteId => clips.find(k => k.id === noteId && k.driveId);
    return h("div", { class: "panel" }, h("h2", {}, `Play by play · vs ${selected.opponent}`),
      h("div", { class: "tabs", role: "group", "aria-label": "Play filter" },
        h("button", { "aria-pressed": String(!pbpAll), onclick: () => setPbpAll(false) }, `#${player.number} ${player.name.split(/\s+/).pop()}`),
        h("button", { "aria-pressed": String(pbpAll), onclick: () => setPbpAll(true) }, "All plays")),
      groups.length ? groups.map(g => h("div", {}, h("h3", { class: "pbp-period" }, g.period ? `Quarter ${g.period}` : "Quarter not set"),
        h("ul", { class: "pbp" }, g.plays.map(p => h("li", {}, h("b", {}, p.label), h("span", {}, p.text),
          clipFor(p.noteId) ? h("button", { class: "text-button", onclick: () => openClip({ ...clipFor(p.noteId), description: p.text }) }, "▶ Clip") : null)))))
        : h("p", { class: "empty" }, selected && snapshot.playByPlay?.[selected.videoId] ? "No plays involve this player in this game." : "No play-by-play was published for this game."));
  })();

  return h("div", {}, head, h("div", { class: "tabs" }, select), h("div", { class: "panel" }, h("div", { class: "tiles" }, tiles)),
    h("div", { class: "two" }, chart, h("div", {}, defense)), h("div", { class: "panel" }, h("h2", {}, "Game log"), table), pbp,
    clipBlock("Offensive clips", c.off), clipBlock("Defensive clips", c.def));
}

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

export function teamView(snapshot, squad, setSquad, key = "", setKey = () => {}) {
  const squads = ["Varsity", "JV"];
  const allGames = teamGames(snapshot, squad);
  const picked = allGames.find(g => g.key === key);
  const games = picked ? [picked] : allGames, t = teamSeason(games), gp = t.gp;
  const tile = (label, value) => h("div", {}, h("b", {}, value), h("span", {}, label));
  const per = value => gp ? one(value / gp) : "—";
  const stat = value => picked ? value : per(value); // one game shows totals; all games show per-game averages
  const heading = h("div", { class: "page-heading" }, h("div", {}, h("h1", {}, "Team Overview"), h("p", {}, "Combined stats for every player logged in each game."),
    h("div", { class: "tabs", role: "group", "aria-label": "Squad" }, squads.map(s =>
      h("button", { "aria-pressed": String(s === squad), onclick: () => setSquad(s) }, `${s} (${snapshot.players.filter(p => p.squad === s).length})`)),
      allGames.length ? h("select", { "aria-label": "Game", onchange: e => setKey(e.target.value) },
        h("option", { value: "" }, `All games (${allGames.length})`),
        allGames.map(g => h("option", { value: g.key, selected: g.key === key }, `vs ${g.opponent} · ${shortDate(g.date)}`))) : null)));
  if (!allGames.length) return h("div", {}, heading, h("p", { class: "empty" }, `No ${squad} games published yet.`));

  const tiles = h("div", { class: "panel" }, h("div", { class: "tiles" },
    tile("GP", gp), tile(picked ? "PTS" : "PPG", stat(t.pts)), tile(picked ? "REB" : "RPG", stat(t.reb)), tile(picked ? "AST" : "APG", stat(t.ast)), tile(picked ? "STL" : "SPG", stat(t.stl)), tile(picked ? "BLK" : "BPG", stat(t.blk)), tile(picked ? "TOV" : "TOPG", stat(t.tov)), tile("FG%", percent(t.fgm, t.fga) + "%"),
    tile("3P%", percent(t.tpm, t.tpa) + "%"), tile("FT%", percent(t.ftm, t.fta) + "%"), tile("eFG%", one(effectiveFg(t)) + "%"), tile(picked ? "OREB" : "OREB/G", stat(t.oreb))));

  const cell = (...v) => v.map(x => h("td", {}, x));
  const lines = g => cell(points(g), g.reb, g.ast, g.stl, g.blk, g.tov, `${g.fgm}-${g.fga}`, `${g.tpm}-${g.tpa}`, `${g.ftm}-${g.fta}`);
  const table = h("div", { class: "panel" }, h("h2", {}, "Game log"), h("div", { class: "table-scroll" }, h("table", {},
    h("thead", {}, h("tr", {}, ["Game", "PTS", "REB", "AST", "STL", "BLK", "TOV", "FG", "3P", "FT"].map(x => h("th", {}, x)))),
    h("tbody", {}, games.map(g => h("tr", {}, h("td", {}, `vs ${g.opponent} · ${shortDate(g.date)}`), lines(g)))),
    picked ? null : h("tfoot", {}, h("tr", {}, h("td", {}, "Season"), lines(t))))));

  const board = (title, stat) => {
    const list = leaders(snapshot, squad, stat, 3, key);
    return h("div", {}, h("h3", { class: "pbp-period" }, title), list.length
      ? h("ol", { class: "leaders" }, list.map(r => h("li", {}, h("a", { href: `#/player/${encodeURIComponent(r.player.id)}` }, `#${r.player.number} ${r.player.name}`), h("b", {}, one(r.avg)))))
      : h("p", { class: "muted tiny" }, "None yet"));
  };
  const leadersPanel = h("div", { class: "panel" }, h("h2", {}, picked ? "Leaders" : "Leaders (per game)"),
    board("Points", "pts"), board("Rebounds", "reb"), board("Assists", "ast"), board("Steals", "stl"), board("Blocks", "blk"));

  const shots = games.flatMap(g => shotsOf(g.rows)), made = shots.filter(s => s.made).length;
  const chart = h("div", { class: "panel" }, h("h2", {}, `Team shot chart (${picked ? "this game" : "all games"})`), court(shots),
    h("ul", { class: "legend" }, h("li", {}, h("span", { class: "dot made" }), ` Made (${made})`), h("li", {}, h("span", { class: "x" }, "×"), ` Missed (${shots.length - made})`)));

  const mix = offenseMix(games), top = mix.length ? mix[0][1] : 1;
  const mixPanel = h("div", { class: "panel" }, h("h2", {}, "How shots were created"),
    mix.length ? h("ul", { class: "mix" }, mix.map(([name, n]) => h("li", {}, h("span", {}, name), h("span", { class: "bar", style: `width:${Math.max(4, n / top * 100)}%` }), h("b", {}, n))))
      : h("p", { class: "muted" }, "No shot types logged yet."));

  return h("div", {}, heading, tiles, h("div", { class: "two" }, chart, leadersPanel), table, mixPanel);
}
