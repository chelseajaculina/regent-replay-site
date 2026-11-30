import { totals } from "./stats.js";
export const gamesFor = (snapshot, playerId) => snapshot.games.filter(g => g.playerId === playerId).sort((a, b) => a.date.localeCompare(b.date));
// Per-game rows for a player. gameId "" means all games.
export const playerRows = (snapshot, playerId, gameId = "") => gamesFor(snapshot, playerId).filter(g => !gameId || g.id === gameId);
export const summary = rows => totals(rows);
export const shotsOf = rows => rows.flatMap(g => g.shots || []);
