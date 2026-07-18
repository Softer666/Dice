import type { DiceRoll, DieValue } from "./types.js";
export declare function assertDiceRoll(dice: readonly number[]): asserts dice is DiceRoll;
export declare function countsByFace(dice: DiceRoll): Record<DieValue, number>;
export declare function sumDice(dice: DiceRoll): number;
export declare function rollDice(random?: () => number): DiceRoll;
