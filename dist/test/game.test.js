import assert from "node:assert/strict";
import test from "node:test";
import { createGame, getCurrentPlayer, getPlayerTotals, getStandings, rollCurrentDice, scoreCurrentTurn, setCurrentDice, toggleHold } from "../src/index.js";
function riggedRandom(values) {
    let index = 0;
    return () => {
        const value = values[index];
        index += 1;
        if (value === undefined) {
            throw new Error("No more rigged random values.");
        }
        return (value - 1) / 6;
    };
}
test("game starts with players and an empty first turn", () => {
    const state = createGame(["SofteR", "Zuza"]);
    assert.equal(state.players.length, 2);
    assert.equal(getCurrentPlayer(state).name, "SofteR");
    assert.equal(state.turn.rollNumber, 0);
    assert.equal(state.turn.dice, null);
    assert.equal(state.handNumber, 1);
});
test("rolling respects held dice between throws", () => {
    let state = createGame(["SofteR"]);
    state = rollCurrentDice(state, riggedRandom([1, 2, 3, 4, 5]));
    assert.deepEqual(state.turn.dice, [1, 2, 3, 4, 5]);
    state = toggleHold(state, 0);
    state = toggleHold(state, 3);
    state = rollCurrentDice(state, riggedRandom([6, 6, 6, 6, 6]));
    assert.deepEqual(state.turn.dice, [1, 6, 6, 4, 6]);
    assert.deepEqual(state.turn.held, [true, false, false, true, false]);
});
test("scoring advances to the next player and stores the score", () => {
    let state = createGame(["SofteR", "Zuza"]);
    state = rollCurrentDice(state, riggedRandom([4, 4, 4, 4, 2]));
    state = scoreCurrentTurn(state, "fourOfKind");
    assert.equal(getCurrentPlayer(state).name, "Zuza");
    assert.equal(state.scorecards["player-1"].fourOfKind?.value, 72);
    assert.equal(state.turn.rollNumber, 0);
    assert.equal(state.turn.dice, null);
});
test("invalid figure can be scratched for zero", () => {
    let state = createGame(["SofteR"]);
    state = rollCurrentDice(state, riggedRandom([1, 2, 3, 4, 6]));
    assert.throws(() => scoreCurrentTurn(state, "full"), /does not match/);
    state = scoreCurrentTurn(state, "full", { scratch: true });
    assert.equal(state.scorecards["player-1"].full?.value, 0);
    assert.equal(state.scorecards["player-1"].full?.scratched, true);
});
test("manual dice can be entered as first or last throw", () => {
    let state = createGame(["SofteR"]);
    state = setCurrentDice(state, [3, 3, 3, 3, 5], 1);
    assert.deepEqual(state.turn.dice, [3, 3, 3, 3, 5]);
    assert.equal(state.turn.rollNumber, 1);
    assert.equal(scoreCurrentTurn(state, "fourOfKind").scorecards["player-1"].fourOfKind?.value, 64);
    state = createGame(["SofteR"]);
    state = setCurrentDice(state, [3, 3, 3, 3, 5], 3);
    assert.equal(state.turn.rollNumber, 3);
    assert.equal(scoreCurrentTurn(state, "fourOfKind").scorecards["player-1"].fourOfKind?.value, 52);
});
test("upper totals include spreadsheet bonus rules", () => {
    let state = createGame(["SofteR"]);
    for (const category of ["ones", "twos", "threes", "fours", "fives", "sixes"]) {
        state = rollCurrentDice(state, riggedRandom([1, 2, 3, 4, 5]));
        state = scoreCurrentTurn(state, category, { scratch: category !== "ones" });
    }
    const totals = getPlayerTotals(state, "player-1");
    assert.equal(totals.upperRaw, -2);
    assert.equal(totals.upperTotal, -102);
});
test("standings are ordered by grand total", () => {
    let state = createGame(["SofteR", "Zuza"]);
    state = rollCurrentDice(state, riggedRandom([6, 6, 6, 6, 6]));
    state = scoreCurrentTurn(state, "general");
    state = rollCurrentDice(state, riggedRandom([1, 2, 3, 4, 5]));
    state = scoreCurrentTurn(state, "chance");
    const standings = getStandings(state);
    assert.equal(standings[0].playerId, "player-1");
    assert.equal(standings[0].grandTotal, 160);
    assert.equal(standings[1].grandTotal, 30);
});
