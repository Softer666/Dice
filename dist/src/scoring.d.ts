import type { CategoryId, CategoryScore, DiceRoll, LowerCategoryId, ScoreOptions, UpperCategoryId } from "./types.js";
export declare function scoreCategory(categoryId: CategoryId, dice: DiceRoll, options?: ScoreOptions): CategoryScore;
export declare function scoreUpperCategory(categoryId: UpperCategoryId, dice: DiceRoll): CategoryScore;
export declare function scoreUpperSection(rawScores: readonly number[], bonusThreshold?: number, bonusValue?: number): number;
export declare function scoreLowerCategory(categoryId: LowerCategoryId, dice: DiceRoll, options?: ScoreOptions): CategoryScore;
export declare function listAvailableLowerCategories(dice: DiceRoll, options?: ScoreOptions): CategoryScore[];
export declare function isTurtle(dice: DiceRoll): boolean;
