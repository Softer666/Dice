import assert from "node:assert/strict";
import test from "node:test";
import { isTurtle, listAvailableLowerCategories, scoreCategory, scoreLowerCategory, scoreUpperSection } from "../src/index.js";
test("upper section scores around three matching dice as zero", () => {
    assert.equal(scoreCategory("fours", [4, 4, 4, 2, 6]).total, 0);
    assert.equal(scoreCategory("fours", [4, 4, 1, 2, 6]).total, -4);
    assert.equal(scoreCategory("fours", [4, 4, 4, 4, 4]).total, 8);
});
test("upper section applies bonus and anti-bonus like the spreadsheet", () => {
    assert.equal(scoreUpperSection([0, 1, -2, 4, 5, 6]), 114);
    assert.equal(scoreUpperSection([0, -4, 3, -8, -10, -6]), -125);
    assert.equal(scoreUpperSection([0, 0, 0, 4, 5, 6]), 115);
});
test("lower figure examples from comments are detected", () => {
    assert.equal(scoreLowerCategory("pair", [6, 6, 1, 2, 3]).total, 12);
    assert.equal(scoreLowerCategory("twoPairs", [6, 6, 4, 4, 1]).total, 20);
    assert.equal(scoreLowerCategory("threeOfKind", [2, 2, 2, 5, 6]).total, 6);
    assert.equal(scoreLowerCategory("fourOfKind", [3, 3, 3, 3, 5]).total, 52);
    assert.equal(scoreLowerCategory("general", [4, 4, 4, 4, 4]).total, 120);
    assert.equal(scoreLowerCategory("full", [5, 5, 2, 2, 2]).total, 56);
    assert.equal(scoreLowerCategory("smallStraight", [1, 2, 3, 4, 5]).total, 35);
    assert.equal(scoreLowerCategory("largeStraight", [2, 3, 4, 5, 6]).total, 40);
    assert.equal(scoreLowerCategory("even", [2, 4, 4, 2, 6]).total, 28);
    assert.equal(scoreLowerCategory("odd", [1, 3, 3, 5, 1]).total, 23);
    assert.equal(scoreLowerCategory("chance", [1, 5, 4, 6, 2]).total, 18);
});
test("crocodile, twenty one and turtle special rules", () => {
    assert.equal(scoreLowerCategory("crocodile", [4, 4, 4, 1, 3]).total, 56);
    assert.equal(scoreLowerCategory("twentyOne", [3, 3, 4, 6, 5]).total, 41);
    const turtle = [1, 1, 1, 1, 4];
    assert.equal(isTurtle(turtle), true);
    assert.equal(scoreLowerCategory("full", turtle).available, true);
    assert.equal(scoreLowerCategory("full", turtle).total, 140);
    assert.equal(scoreLowerCategory("general", turtle, { firstThrow: true }).total, 300);
});
test("first throw doubles dice points for lower figures", () => {
    assert.equal(scoreLowerCategory("fourOfKind", [3, 3, 3, 3, 5], { firstThrow: true }).total, 64);
    assert.equal(scoreLowerCategory("chance", [1, 2, 3, 4, 5], { firstThrow: true }).total, 30);
});
test("available figure list includes all matching categories", () => {
    const available = listAvailableLowerCategories([2, 2, 2, 2, 2]).map((score) => score.categoryId);
    assert.deepEqual(available, ["pair", "twoPairs", "threeOfKind", "fourOfKind", "general", "even", "chance"]);
});
test("turtle is available in every lower category with figure bonuses", () => {
    const scores = listAvailableLowerCategories([1, 1, 1, 1, 4]);
    assert.equal(scores.length, 13);
    assert.deepEqual(scores.map((score) => [score.categoryId, score.total]), [
        ["pair", 100],
        ["twoPairs", 100],
        ["threeOfKind", 100],
        ["fourOfKind", 140],
        ["general", 200],
        ["smallStraight", 120],
        ["largeStraight", 120],
        ["full", 140],
        ["even", 110],
        ["odd", 110],
        ["crocodile", 140],
        ["twentyOne", 120],
        ["chance", 100]
    ]);
});
