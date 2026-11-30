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
