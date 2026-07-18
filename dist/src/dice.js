export function assertDiceRoll(dice) {
    if (dice.length !== 5) {
        throw new Error(`A roll must contain exactly 5 dice, got ${dice.length}.`);
    }
    for (const die of dice) {
        if (!Number.isInteger(die) || die < 1 || die > 6) {
            throw new Error(`Invalid die value: ${die}.`);
        }
    }
}
export function countsByFace(dice) {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const die of dice) {
        counts[die] += 1;
    }
    return counts;
}
export function sumDice(dice) {
    return dice.reduce((sum, die) => sum + die, 0);
}
export function rollDice(random = Math.random) {
    return [rollDie(random), rollDie(random), rollDie(random), rollDie(random), rollDie(random)];
}
function rollDie(random) {
    return (Math.floor(random() * 6) + 1);
}
