import type { DiceRoll, DieValue } from "./types.js";

export function assertDiceRoll(dice: readonly number[]): asserts dice is DiceRoll {
  if (dice.length !== 5) {
    throw new Error(`A roll must contain exactly 5 dice, got ${dice.length}.`);
  }

  for (const die of dice) {
    if (!Number.isInteger(die) || die < 1 || die > 6) {
      throw new Error(`Invalid die value: ${die}.`);
    }
  }
}

export function countsByFace(dice: DiceRoll): Record<DieValue, number> {
  const counts: Record<DieValue, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  for (const die of dice) {
    counts[die] += 1;
  }

  return counts;
}

export function sumDice(dice: DiceRoll): number {
  return dice.reduce((sum, die) => sum + die, 0);
}

export function rollDice(random: () => number = Math.random): DiceRoll {
  return [rollDie(random), rollDie(random), rollDie(random), rollDie(random), rollDie(random)];
}

function rollDie(random: () => number): DieValue {
  return (Math.floor(random() * 6) + 1) as DieValue;
}
