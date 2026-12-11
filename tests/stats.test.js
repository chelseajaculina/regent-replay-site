import test from "node:test";
import assert from "node:assert/strict";
import { points, percent, effectiveFg, totals, perGame, boxColumns, lineOf } from "../js/stats.js";
import { gameReport, oppFor } from "../js/report.js";
import { playerRows, summary, clockTime, playStamp, defenseMix, hustleMix, scoredOnMix, offenseKind, isAssist, teamRecord } from "../js/model.js";
import { clipsForPlayer, driveUrls } from "../js/clips.js";

const g = (id, rest = {}) => ({ id, playerId: "p", date: "2026-01-0" + id, opponent: "X", reb: 1, ast: 2, stl: 0, blk: 0, fgm: 3, fga: 6, tpm: 1, tpa: 2, ftm: 2, fta: 2, shots: [], ...rest });

test("points counts 2*fgm+tpm+ftm", () => assert.equal(points({ fgm: 3, tpm: 1, ftm: 2 }), 9));
test("percent returns 0 when attempts are 0", () => assert.equal(percent(0, 0), 0));
test("effectiveFg", () => assert.equal(effectiveFg({ fgm: 3, tpm: 1, fga: 6 }), 58.333333333333336));
test("totals of empty list has gp 0 and no NaN", () => {
  const t = totals([]); assert.equal(t.gp, 0);
  assert.deepEqual(perGame(t), { pts: 0, reb: 0, ast: 0 });
});
test("All games totals match sum of rows; empty player has none", () => {
  const snap = { games: [g("1"), g("2"), g("3", { playerId: "q" })] };
  const rows = playerRows(snap, "p");
  assert.equal(rows.length, 2);
  assert.equal(summary(rows).pts, 18);
  assert.deepEqual(playerRows(snap, "nobody"), []);
  assert.equal(playerRows(snap, "p", "2").length, 1);
});
test("clipsForPlayer hides clips without driveId", () => {
  const base = { playerIds: ["p"], videoId: "v", start: 0, end: 1, description: "" };
  const r = clipsForPlayer([{ ...base, id: 1, type: "OFF", driveId: "A" }, { ...base, id: 2, type: "DEF" }, { ...base, id: 3, type: "DEF", driveId: "B" }], "p");
  assert.deepEqual([r.off.length, r.def.length], [1, 1]);
});
test("driveUrls builds preview and view links", () => {
  assert.equal(driveUrls("X").preview, "https://drive.google.com/file/d/X/preview");
  assert.equal(driveUrls("X").view, "https://drive.google.com/file/d/X/view");
});

import { playsFor } from "../js/model.js";
test("playsFor groups by quarter and filters by player; missing game gives none", () => {
  const snap = { playByPlay: { v: { plays: [
    { id: 1, period: 1, text: "a", playerIds: ["p"] }, { id: 2, period: 1, text: "b", playerIds: ["q"] }, { id: 3, period: 2, text: "c", playerIds: ["p"] } ] } } };
  assert.deepEqual(playsFor(snap, "v").map(g => [g.period, g.plays.length]), [[1, 2], [2, 1]]);
  assert.deepEqual(playsFor(snap, "v", "p").map(g => [g.period, g.plays.length]), [[1, 1], [2, 1]]);
  assert.deepEqual(playsFor(snap, "nope"), []);
  assert.deepEqual(playsFor({}, "v"), []);
});

import { teamGames, teamSeason, leaders, offenseMix } from "../js/model.js";
const team = () => ({
  players: [{ id: "a", number: 1, name: "A", squad: "Varsity" }, { id: "b", number: 2, name: "B", squad: "Varsity" }, { id: "j", number: 9, name: "J", squad: "JV" }],
  games: [
    g("1", { playerId: "a", videoId: "v1", opponent: "X", tov: 1, offense: { "Put Back": 1, "Cuts": 2 } }),
    g("1", { playerId: "b", videoId: "v1", opponent: "X", tov: 2, fgm: 1, fga: 1, tpm: 0, tpa: 0, ftm: 0, fta: 0, offense: { "Put Back": 2 } }),
    g("2", { playerId: "a", videoId: "v2", opponent: "Y", tov: 0 }),
    g("3", { playerId: "j", videoId: "v3", opponent: "Z" }),
  ],
});
test("teamGames combines players per game, only for the squad, oldest first", () => {
  const games = teamGames(team(), "Varsity");
  assert.deepEqual(games.map(x => [x.videoId, x.rows.length]), [["v1", 2], ["v2", 1]]);
  assert.equal(games[0].pts, 9 + 2);
  assert.equal(games[0].tov, 3);
  assert.deepEqual(teamGames(team(), "JV").map(x => x.videoId), ["v3"]);
  assert.deepEqual(teamGames(team(), "Nope"), []);
});
test("teamSeason counts games, not player rows", () => {
  const s = teamSeason(teamGames(team(), "Varsity"));
  assert.equal(s.gp, 2); assert.equal(s.pts, 9 + 2 + 9); assert.equal(s.tov, 3);
  assert.equal(teamSeason([]).gp, 0);
});
test("leaders rank by per-game average and skip players with none", () => {
  const l = leaders(team(), "Varsity", "pts");
  assert.deepEqual(l.map(r => r.player.id), ["a", "b"]);
  assert.equal(l[0].avg, 9);
  assert.deepEqual(leaders(team(), "Varsity", "blk"), []);
});
test("offenseMix sums action counts across players, most used first", () => {
  assert.deepEqual(offenseMix(teamGames(team(), "Varsity")), [["Put Back", 3], ["Cuts", 2]]);
});
test("leaders can be narrowed to one game", () => {
  const snap = team();
  snap.games.push(g("4", { playerId: "b", videoId: "v2", opponent: "Y", fgm: 5 }));
  assert.deepEqual(leaders(snap, "Varsity", "pts", 3, "v2").map(r => r.player.id), ["b", "a"]);
  assert.equal(leaders(snap, "Varsity", "pts", 3, "v2")[0].avg, 13);
  assert.deepEqual(leaders(snap, "Varsity", "pts", 3, "nope"), []);
});

test("box score columns are in the requested order and a game row matches the season row", () => {
  assert.deepEqual(boxColumns.map(c => c.key), ["PTS", "PF", "FG", "3PT", "FT", "TO", "ORB", "DRB", "REB", "AST", "STL", "BLK", "DEFL", "PAINT", "LB"]);
  const game = { id: "1", fgm: 3, fga: 6, tpm: 1, tpa: 2, ftm: 2, fta: 2, reb: 5, ast: 2, stl: 1, blk: 0, pf: 3, tov: 2, oreb: 2, dreb: 3, deflections: 4, ptouch: 6, lb: 3 };
  const row = boxColumns.map(c => c.show(lineOf(game)));
  assert.deepEqual(row, [9, 3, "3-6", "1-2", "2-2", 2, 2, 3, 5, 2, 1, 0, 4, 6, 3]);
  assert.deepEqual(boxColumns.map(c => c.show(totals([game, game]))), [18, 6, "6-12", "2-4", "4-4", 4, 4, 6, 10, 4, 2, 0, 8, 12, 6]);
});
test("a game with no film-only fields shows zeros, not blanks", () => {
  const row = boxColumns.map(c => c.show(lineOf({ fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 })));
  assert.deepEqual(row, [0, 0, "0-0", "0-0", "0-0", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

import { clipLines } from "../js/model.js";
test("clipLines lists a player's plays game by game (newest first), with clips attached, and can keep only offensive or defensive plays", () => {
  const snap = { playByPlay: {
    a: { opponent: "A", date: "2026-11-01", plays: [{ id: 1, period: 1, label: "2PT made", text: "x", playerIds: ["p"], side: "OFF", noteId: 11 }, { id: 2, period: 1, label: "Steal", text: "y", playerIds: ["q"], side: "DEF", noteId: 12 }] },
    b: { opponent: "B", date: "2026-11-09", plays: [{ id: 3, period: 2, label: "TO", text: "z", playerIds: ["p"], side: "OFF", noteId: 13 }, { id: 4, period: 2, label: "Def. rebound", text: "w", playerIds: ["p"], side: "DEF", noteId: null }] },
  } };
  const clips = [{ id: 13, driveId: "D13" }, { id: 11 }];                       // only 13 is uploaded and linked
  const games = [{ videoId: "a", opponent: "A", date: "2026-11-01" }, { videoId: "b", opponent: "B", date: "2026-11-09" }, { videoId: "c", opponent: "C", date: "2026-11-20" }];
  const all = clipLines(snap, clips, "p", games);
  assert.deepEqual(all.sections.map(s => s.game.videoId), ["c", "b", "a"]);           // newest game first
  assert.equal(all.sections[0].published, false);                                      // game c has no play-by-play
  assert.deepEqual(all.sections[1].groups[0].plays.map(p => [p.id, Boolean(p.clip)]), [[3, true], [4, false]]);
  assert.deepEqual([all.plays, all.withClips], [3, 1]);                                // plays involving "p": ids 1, 3, 4; one has a clip
  const off = clipLines(snap, clips, "p", games, { side: "OFF" }), def = clipLines(snap, clips, "p", games, { side: "DEF" });
  assert.deepEqual([off.plays, off.withClips], [2, 1]);
  assert.deepEqual([def.plays, def.withClips], [1, 0]);
  const one = clipLines(snap, clips, "p", games, { game: "a" });
  assert.deepEqual(one.sections.map(s => s.game.videoId), ["a"]);
  assert.deepEqual(clipLines({}, [], "p", games).plays, 0);                            // no published play-by-play at all
});

test("play timestamps read m:ss and link to the YouTube video 3 seconds earlier", () => {
  assert.equal(clockTime(754), "12:34");
  assert.equal(clockTime(3725), "1:02:05");
  const snap = { playByPlay: { yt: { youtubeId: "abc" }, up: {} } };
  assert.deepEqual(playStamp(snap, "yt", { t: 100.4 }), { text: "1:40", href: "https://www.youtube.com/watch?v=abc&t=97s" });
  assert.deepEqual(playStamp(snap, "up", { t: 60 }), { text: "1:00", href: null }); // uploaded games have no public video
  assert.equal(playStamp(snap, "yt", {}), null); // snapshots published before timestamps existed
});

test("defenseMix sums shot attempts by opponent defense across games, counting untagged shots as Zone; hustleMix keeps plays with a zero count", () => {
  const snap = { playByPlay: { a: { vsDefense: { Zone: 5, Man: 10, "Not set": 2 } }, b: { vsDefense: { Man: 3, Press: 1 } }, c: {} } };
  assert.deepEqual(defenseMix(snap, [{ videoId: "a" }, { videoId: "b" }, { videoId: "c" }]), [["Man", 13], ["Zone", 7], ["Press", 1]]);
  assert.deepEqual(defenseMix(snap, []), []);
  assert.deepEqual(hustleMix([{ hf: 2, deflections: 3, lb: 0, jb: 1, ptouch: 4 }, { hf: 1, deflections: 1 }]), [["High fives", 3], ["Deflections", 4], ["Loose balls", 0], ["Jump balls", 1], ["Paint touches", 4]]);
});

test("scoredOnMix sums opponent baskets by tag, most common first and Not tagged last", () => {
  const snap = { playByPlay: { a: { scoredOn: { "Late closeout": 2, "Not tagged": 5, SLOB: 1 } }, b: { scoredOn: { SLOB: 2 } }, c: {} } };
  assert.deepEqual(scoredOnMix(snap, [{ videoId: "a" }, { videoId: "b" }, { videoId: "c" }]), [["Late closeout", 2], ["SLOB", 3], ["Not tagged", 5]].sort((x, y) => (x[0] === "Not tagged") - (y[0] === "Not tagged") || y[1] - x[1]));
  assert.deepEqual(scoredOnMix(snap, []), []);
});

test("gameReport picks the 3 best offensive areas and 3 weakest defensive areas, and tolerates missing opponent data", () => {
  const rows = [{ fgm: 20, fga: 40, tpm: 6, tpa: 12, ftm: 8, fta: 10, ast: 15, oreb: 12, dreb: 15, tov: 22, stl: 3, deflections: 4, pf: 20, ptouch: 14, quick: 5 }];
  const opp = { fgm: 24, fga: 45, tpm: 8, tpa: 14, ftm: 15, fta: 20, tov: 8, reb: 30, pf: 12, pts: 71 };
  const r = gameReport(rows, opp, { "Late closeout": 5, "Not tagged": 9, Transition: 1 }, 1);
  assert.equal(r.offense.length, 3);
  assert.ok(r.offense.every(item => item.title && item.detail));
  assert.ok(!r.offense.some(item => item.key === "tov")); // 22 turnovers is not something to praise
  assert.equal(r.defense.length, 3);
  assert.ok(r.defense.some(item => item.title.includes("Late closeout")) || r.defense.some(item => item.key === "oppfg")); // a weak area of the game
  assert.equal(gameReport(rows, null, {}, 1).defense.every(item => item.key === "active" || item.key === "dreb"), true); // no opponent data: only our own defensive stats
  assert.deepEqual(gameReport([{ fgm: 1, fga: 3 }], null, {}, 1), { offense: [], defense: [] }); // too little film to say anything
});
test("oppFor adds up the opponent totals the snapshot published, or reports none", () => {
  const snap = { playByPlay: { a: { oppTotals: { fgm: 3, fga: 8, tpm: 1, tpa: 2, ftm: 2, fta: 3, tov: 4, reb: 5, pf: 6 }, score: { us: 40, opp: 30 }, scoredOn: { SLOB: 1 } }, b: {} } };
  const r = oppFor(snap, ["a", "b"]);
  assert.deepEqual([r.opp.fgm, r.opp.pts, r.scoredOn], [3, 30, { SLOB: 1 }]);
  assert.equal(oppFor(snap, ["b"]).opp, null);
});

test("offenseKind marks a player's assists apart from their own shots", () => {
  const made = { kind: "fg2m", assistId: "b", playerIds: ["a", "b"] };
  assert.equal(offenseKind(made, "a"), "shot");
  assert.equal(offenseKind(made, "b"), "assist");
  assert.equal(isAssist(made, "b"), true);
  assert.equal(offenseKind({ kind: "ftx", assistId: null, playerIds: ["a"] }, "a"), "ft");
  assert.equal(offenseKind({ kind: "oreb", assistId: null, playerIds: ["a"] }, "a"), "reb");
  assert.equal(offenseKind({ kind: "dreb", assistId: null, playerIds: ["a"] }, "a"), "dreb");
  assert.equal(offenseKind({ kind: "ofg3m", assistId: null, playerIds: ["a"] }, "a"), "allowed");
});

test("clipLines filters offense plays by kind", () => {
  const plays = [
    { id: 1, t: 1, period: 1, side: "OFF", kind: "fg2m", assistId: "b", label: "2PT made", text: "", playerIds: ["a", "b"], noteId: null },
    { id: 2, t: 2, period: 1, side: "OFF", kind: "fg3x", assistId: null, label: "3PT missed", text: "", playerIds: ["b"], noteId: null },
    { id: 3, t: 3, period: 1, side: "DEF", kind: "stl", assistId: null, label: "Steal", text: "", playerIds: ["b"], noteId: null },
  ];
  const snap = { playByPlay: { v: { plays } } };
  const games = [{ videoId: "v", date: "2026-01-01", opponent: "X" }];
  const count = opts => clipLines(snap, [], "b", games, opts).plays;
  assert.equal(count({}), 3);
  assert.equal(count({ side: "OFF" }), 2);
  assert.equal(count({ side: "OFF", kind: "assist" }), 1);
  assert.equal(count({ side: "OFF", kind: "shot" }), 1);
  assert.equal(count({ side: "DEF", kind: "steal" }), 1);
});

test("teamRecord counts wins and losses from published scores and skips unscored games", () => {
  const snap = { playByPlay: { a: { score: { us: 53, opp: 42 } }, b: { score: { us: 40, opp: 50 } }, c: { score: { us: 0, opp: 0 } }, d: { score: { us: 30, opp: 30 } } } };
  const games = ["a", "b", "c", "d", "e"].map(videoId => ({ videoId }));
  assert.deepEqual(teamRecord(snap, games), { w: 1, l: 1, t: 1, unscored: 2 });
});
