export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;
export type DiceRoll = readonly [DieValue, DieValue, DieValue, DieValue, DieValue];
export type UpperCategoryId = "ones" | "twos" | "threes" | "fours" | "fives" | "sixes";
export type LowerCategoryId = "pair" | "twoPairs" | "threeOfKind" | "fourOfKind" | "general" | "smallStraight" | "largeStraight" | "full" | "even" | "odd" | "crocodile" | "twentyOne" | "chance";
export type CategoryId = UpperCategoryId | LowerCategoryId;
export interface CategoryDefinition {
    id: CategoryId;
    sheetLabel: string;
    shortLabel: string;
    row: number;
    bonus: number;
}
export interface ScoreOptions {
    /**
     * In the spreadsheet, figures scored from the first throw can be doubled.
     */
    firstThrow?: boolean;
    /**
     * Turtle is detected automatically as a special 1,1,1,1,4 roll worth 100 in any lower cell.
     */
    turtleOverride?: boolean;
}
export interface CategoryScore {
    categoryId: CategoryId;
    available: boolean;
    dicePoints: number;
    bonus: number;
    total: number;
    reason?: string;
}
export interface Player {
    id: string;
    name: string;
}
export interface ScoreEntry {
    categoryId: CategoryId;
    value: number;
    dice?: DiceRoll;
    rollNumber?: number;
    scratched?: boolean;
}
export type PlayerScorecard = Partial<Record<CategoryId, ScoreEntry>>;
export interface TurnState {
    playerIndex: number;
    rollNumber: 0 | 1 | 2 | 3;
    dice: DiceRoll | null;
    held: readonly boolean[];
}
export interface GameSettings {
    maxHands: number;
    upperBonusThreshold: number;
    upperBonusValue: number;
    disabledCategories: readonly CategoryId[];
}
export interface GameState {
    players: readonly Player[];
    scorecards: Record<string, PlayerScorecard>;
    turn: TurnState;
    handNumber: number;
    settings: GameSettings;
    finished: boolean;
}
export interface PlayerTotals {
    playerId: string;
    upperRaw: number;
    upperTotal: number;
    lowerTotal: number;
    grandTotal: number;
    filledCategories: number;
}
