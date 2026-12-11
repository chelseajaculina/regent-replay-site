import { totals } from "./stats.js";
export const gamesFor = (snapshot, playerId) => snapshot.games.filter(g => g.playerId === playerId).sort((a, b) => a.date.localeCompare(b.date));
// Per-game rows for a player. gameId "" means all games.
export const playerRows = (snapshot, playerId, gameId = "") => gamesFor(snapshot, playerId).filter(g => !gameId || g.id === gameId);
export const summary = rows => totals(rows);
export const shotsOf = rows => rows.flatMap(g => g.shots || []);

// Plays of one game, optionally only those involving a player, grouped in order by quarter (null = before the first quarter started).
export function playsFor(snapshot, videoId, playerId = "") {
  const game = snapshot.playByPlay?.[videoId];
  if (!game) return [];
  const plays = game.plays.filter(p => !playerId || p.playerIds.includes(playerId));
  const groups = [];
  for (const play of plays) {
    const last = groups[groups.length - 1];
    if (last && last.period === play.period) last.plays.push(play); else groups.push({ period: play.period, plays: [play] });
  }
  return groups;
}

export const gameKey = g => g.videoId || `${g.date}|${g.opponent}`;
const sumKey = (rows, key) => rows.reduce((a, g) => a + (g[key] || 0), 0);
// Team line for a set of player rows: the usual totals plus turnovers, rebound split and fouls. gp is set by the caller (games, not player rows).
export const teamLine = rows => ({ ...totals(rows), oreb: sumKey(rows, "oreb"), dreb: sumKey(rows, "dreb"), tov: sumKey(rows, "tov"), pf: sumKey(rows, "pf"), deflections: sumKey(rows, "deflections") });

// One entry per game the squad played, combining every player's row for it, oldest first.
export function teamGames(snapshot, squad) {
  const ids = new Set(snapshot.players.filter(p => p.squad === squad).map(p => p.id));
  const byGame = new Map();
  for (const g of snapshot.games) {
    if (!ids.has(g.playerId)) continue;
    const key = gameKey(g);
    if (!byGame.has(key)) byGame.set(key, []);
    byGame.get(key).push(g);
  }
  return [...byGame.entries()].map(([key, rows]) => ({ key, videoId: rows[0].videoId, date: rows[0].date, opponent: rows[0].opponent, rows, ...teamLine(rows), gp: 1 }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Win-loss record from the published final scores. Games with no score (no film logged) are left out and counted separately.
export function teamRecord(snapshot, games) {
  let w = 0, l = 0, t = 0, unscored = 0;
  for (const g of games) {
    const s = snapshot.playByPlay?.[g.videoId]?.score;
    if (!s || (!s.us && !s.opp)) { unscored++; continue; }
    if (s.us > s.opp) w++; else if (s.us < s.opp) l++; else t++;
  }
  return { w, l, t, unscored };
}

// The squad's season line across its games.
export function teamSeason(games) {
  const rows = games.flatMap(g => g.rows);
  return { ...teamLine(rows), gp: games.length };
}

// Top players for one counting stat, by per-game average (needs at least one game). key narrows it to one game ("" = all games).
export function leaders(snapshot, squad, stat, limit = 3, key = "") {
  return snapshot.players.filter(p => p.squad === squad).map(p => {
    const t = totals(gamesFor(snapshot, p.id).filter(g => !key || gameKey(g) === key));
    return { player: p, gp: t.gp, total: t[stat], avg: t.gp ? t[stat] / t.gp : 0 };
  }).filter(r => r.gp > 0 && r.total > 0).sort((a, b) => b.avg - a.avg || b.total - a.total).slice(0, limit);
}

// How the squad's shots were created, from each game's offensive action counts, most used first.
export function offenseMix(games) {
  const counts = {};
  for (const g of games) for (const row of g.rows) for (const [name, n] of Object.entries(row.offense || {})) counts[name] = (counts[name] || 0) + (n || 0);
  return Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
}

// The Clips tab: a player's plays, line by line, game by game (newest game first), each with its clip when one has been uploaded and linked.
// `game` limits it to one video id; `side` ("OFF" or "DEF") keeps just offensive or defensive plays.
// Kinds of play for the filter pills and the colored tags. An assist is a made shot this player set up (assistId), not one they scored.
export const offenseKinds = [["", "All offense"], ["shot", "Shots"], ["assist", "Assists"], ["ft", "Free throws"], ["reb", "Rebounds"], ["tov", "Turnovers"], ["hustle", "Hustle"]];
export const defenseKinds = [["", "All defense"], ["stop", "Stops"], ["steal", "Steals"], ["block", "Blocks"], ["defl", "Deflections"], ["dreb", "Rebounds"], ["lb", "Loose balls"], ["foul", "Fouls"], ["allowed", "Scores allowed"], ["brk", "Breakdowns"]];
export function playKind(play, playerId) {
  if (play.assistId && play.assistId === playerId) return "assist";
  const k = play.kind;
  if (/^fg[23][mx]$/.test(k)) return "shot";
  if (k === "ftm" || k === "ftx") return "ft";
  if (k === "oreb") return "reb";
  if (k === "tov") return "tov";
  if (["ptouch", "jb", "hf"].includes(k)) return "hustle";
  if (k === "stl") return "steal";
  if (k === "blk") return "block";
  if (k === "defl") return "defl";
  if (k === "dreb") return "dreb";
  if (k === "lb") return "lb";
  if (k === "pf" || k === "opf") return "foul";
  if (k === "brk") return "brk";
  if (["ofg2m", "ofg3m", "oftm"].includes(k)) return "allowed";
  if (["ofg2x", "ofg3x", "oftx", "otov"].includes(k)) return "stop";
  return "";
}
export const offenseKind = playKind; // kept for older callers and tests
export const isAssist = (play, playerId) => playKind(play, playerId) === "assist";

export function clipLines(snapshot, clips, playerId, games, { game = "", side = "", kind = "" } = {}) {
  const clipFor = noteId => clips.find(k => k.id === noteId && k.driveId) || null;
  const videos = [...new Map(games.map(g => [g.videoId, g])).values()].sort((a, b) => b.date.localeCompare(a.date) || a.opponent.localeCompare(b.opponent));
  const sections = videos.filter(g => !game || g.videoId === game).map(g => {
    const published = Boolean(snapshot.playByPlay?.[g.videoId]);
    const groups = playsFor(snapshot, g.videoId, playerId)
      .map(group => ({ period: group.period, plays: group.plays.map(p => ({ ...p, clip: clipFor(p.noteId) })).filter(p => (!side || p.side === side) && (!kind || playKind(p, playerId) === kind)) }))
      .filter(group => group.plays.length);
    return { game: g, published, groups };
  });
  const plays = sections.reduce((n, sec) => n + sec.groups.reduce((m, gr) => m + gr.plays.length, 0), 0);
  const withClips = sections.reduce((n, sec) => n + sec.groups.reduce((m, gr) => m + gr.plays.filter(p => p.clip).length, 0), 0);
  return { sections, plays, withClips };
}

// Video time as m:ss (h:mm:ss past an hour).
export function clockTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0)), h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), sec = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}
// A play's timestamp and, for games filmed from YouTube, a link that opens the video 3 seconds before the play (like Film Room does).
export function playStamp(snapshot, videoId, play) {
  if (typeof play.t !== "number") return null;
  const id = snapshot.playByPlay?.[videoId]?.youtubeId;
  return { text: clockTime(play.t), href: id ? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${Math.max(0, Math.floor(play.t) - 3)}s` : null };
}

// Our shot attempts against each defense the opponent played, summed over the given games (Man, Zone, Press), skipping empty ones.
// Shots taken before any defense was tagged ("Not set") count as Zone.
export function defenseMix(snapshot, games) {
  const counts = {};
  for (const g of games) for (const [name, n] of Object.entries(snapshot.playByPlay?.[g.videoId]?.vsDefense || {})) {
    const key = name === "Not set" ? "Zone" : name;
    counts[key] = (counts[key] || 0) + (n || 0);
  }
  const order = ["Man", "Zone", "Press"];
  return Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
}
// Hustle plays across the given player rows, in a fixed order. Plays with a zero count are kept so the pie's legend always lists all five.
export function hustleMix(rows) {
  const sum = key => rows.reduce((a, r) => a + (r[key] || 0), 0);
  return [["High fives", sum("hf")], ["Deflections", sum("deflections")], ["Loose balls", sum("lb")], ["Jump balls", sum("jb")], ["Paint touches", sum("ptouch")]];
}

// How the opponent scored on us: made field goals by breakdown or inbound tag, summed over the games, most common first ("Not tagged" last).
export function scoredOnMix(snapshot, games) {
  const counts = {};
  for (const g of games) for (const [name, n] of Object.entries(snapshot.playByPlay?.[g.videoId]?.scoredOn || {})) counts[name] = (counts[name] || 0) + (n || 0);
  return Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => (a[0] === "Not tagged") - (b[0] === "Not tagged") || b[1] - a[1]);
}
