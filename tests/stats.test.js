import test from "node:test";
import assert from "node:assert/strict";
import { points, percent, effectiveFg, totals, perGame } from "../js/stats.js";
import { playerRows, summary } from "../js/model.js";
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
