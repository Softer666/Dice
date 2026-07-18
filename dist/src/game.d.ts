import type { CategoryId, GameSettings, GameState, Player, PlayerTotals } from "./types.js";
export declare function createGame(playerNames: readonly string[], settings?: Partial<GameSettings>): GameState;
export declare function getCurrentPlayer(state: GameState): Player;
export declare function rollCurrentDice(state: GameState, random?: () => number): GameState;
export declare function setCurrentDice(state: GameState, dice: readonly number[], rollNumber: 1 | 3): GameState;
export declare function toggleHold(state: GameState, dieIndex: number): GameState;
export declare function scoreCurrentTurn(state: GameState, categoryId: CategoryId, options?: {
    scratch?: boolean;
}): GameState;
export declare function getPlayerTotals(state: GameState, playerId: string): PlayerTotals;
export declare function getStandings(state: GameState): PlayerTotals[];
export declare function isPlayerComplete(state: GameState, playerId: string): boolean;
