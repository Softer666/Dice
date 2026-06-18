import { CATEGORY_DEFINITIONS, LOWER_CATEGORIES, UPPER_CATEGORIES } from "./categories.js";
import { assertDiceRoll, rollDice } from "./dice.js";
import { scoreCategory, scoreUpperSection } from "./scoring.js";
import type {
  CategoryId,
  DiceRoll,
  GameSettings,
  GameState,
  Player,
  PlayerScorecard,
  PlayerTotals,
  ScoreEntry
} from "./types.js";

const DEFAULT_SETTINGS: GameSettings = {
  maxHands: 19,
  upperBonusThreshold: 12,
  upperBonusValue: 100,
  disabledCategories: []
};

const EMPTY_HELD = [false, false, false, false, false] as const;

export function createGame(playerNames: readonly string[], settings: Partial<GameSettings> = {}): GameState {
  const names = playerNames.map((name) => name.trim()).filter(Boolean);
  if (names.length < 1 || names.length > 10) {
    throw new Error("Game requires from 1 to 10 players.");
  }

  const players = names.map((name, index) => ({
    id: `player-${index + 1}`,
    name
  }));

  return {
    players,
    scorecards: Object.fromEntries(players.map((player) => [player.id, {}])),
    turn: {
      playerIndex: 0,
      rollNumber: 0,
      dice: null,
      held: EMPTY_HELD
    },
    handNumber: 1,
    settings: {
      ...DEFAULT_SETTINGS,
      ...settings,
      disabledCategories: settings.disabledCategories ?? DEFAULT_SETTINGS.disabledCategories
    },
    finished: false
  };
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.turn.playerIndex];
}

export function rollCurrentDice(state: GameState, random: () => number = Math.random): GameState {
  ensureGameActive(state);

  if (state.turn.rollNumber >= 3) {
    throw new Error("The current player has already used all 3 rolls.");
  }

  const nextRollNumber = (state.turn.rollNumber + 1) as 1 | 2 | 3;
  const rolled = rollDice(random);
  const dice = state.turn.dice
    ? state.turn.dice.map((die, index) => (state.turn.held[index] ? die : rolled[index])) as unknown as DiceRoll
    : rolled;

  return {
    ...state,
    turn: {
      ...state.turn,
      rollNumber: nextRollNumber,
      dice,
      held: nextRollNumber === 1 ? EMPTY_HELD : state.turn.held
    }
  };
}

export function setCurrentDice(state: GameState, dice: readonly number[], rollNumber: 1 | 3): GameState {
  ensureGameActive(state);
  assertDiceRoll(dice);

  if (rollNumber !== 1 && rollNumber !== 3) {
    throw new Error(`Manual roll must be marked as first or last, got ${rollNumber}.`);
  }

  return {
    ...state,
    turn: {
      ...state.turn,
      rollNumber,
      dice,
      held: EMPTY_HELD
    }
  };
}

export function toggleHold(state: GameState, dieIndex: number): GameState {
  ensureGameActive(state);

  if (!state.turn.dice) {
    throw new Error("Roll before holding dice.");
  }

  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex > 4) {
    throw new Error(`Invalid die index: ${dieIndex}.`);
  }

  const held = state.turn.held.map((value, index) => (index === dieIndex ? !value : value));

  return {
    ...state,
    turn: {
      ...state.turn,
      held
    }
  };
}

export function scoreCurrentTurn(state: GameState, categoryId: CategoryId, options: { scratch?: boolean } = {}): GameState {
  ensureGameActive(state);

  if (!state.turn.dice) {
    throw new Error("Roll before scoring a category.");
  }

  if (state.settings.disabledCategories.includes(categoryId)) {
    throw new Error(`Category is disabled: ${categoryId}`);
  }

  const player = getCurrentPlayer(state);
  const scorecard = state.scorecards[player.id] ?? {};
  if (scorecard[categoryId]) {
    throw new Error(`Category already scored: ${categoryId}`);
  }

  const score = scoreCategory(categoryId, state.turn.dice, {
    firstThrow: state.turn.rollNumber === 1
  });

  if (!options.scratch && !score.available) {
    throw new Error(score.reason ?? `Roll does not match category: ${categoryId}`);
  }

  const entry: ScoreEntry = {
    categoryId,
    value: options.scratch ? 0 : score.total,
    dice: state.turn.dice,
    rollNumber: state.turn.rollNumber,
    scratched: options.scratch
  };

  const nextScorecards = {
    ...state.scorecards,
    [player.id]: {
      ...scorecard,
      [categoryId]: entry
    }
  };

  return advanceTurn({
    ...state,
    scorecards: nextScorecards
  });
}

export function getPlayerTotals(state: GameState, playerId: string): PlayerTotals {
  const scorecard = state.scorecards[playerId];
  if (!scorecard) {
    throw new Error(`Unknown player: ${playerId}`);
  }

  const upperRaw = UPPER_CATEGORIES.reduce((sum, category) => sum + (scorecard[category.id]?.value ?? 0), 0);
  const upperTotal = scoreUpperSection(upperRawValues(scorecard), state.settings.upperBonusThreshold, state.settings.upperBonusValue);
  const lowerTotal = LOWER_CATEGORIES.reduce((sum, category) => sum + (scorecard[category.id]?.value ?? 0), 0);

  return {
    playerId,
    upperRaw,
    upperTotal,
    lowerTotal,
    grandTotal: upperTotal + lowerTotal,
    filledCategories: Object.keys(scorecard).length
  };
}

export function getStandings(state: GameState): PlayerTotals[] {
  return state.players
    .map((player) => getPlayerTotals(state, player.id))
    .sort((a, b) => b.grandTotal - a.grandTotal);
}

export function isPlayerComplete(state: GameState, playerId: string): boolean {
  const scorecard = state.scorecards[playerId];
  if (!scorecard) {
    throw new Error(`Unknown player: ${playerId}`);
  }

  const playableCategories = CATEGORY_DEFINITIONS.filter((category) => !state.settings.disabledCategories.includes(category.id));
  return playableCategories.every((category) => Boolean(scorecard[category.id]));
}

function advanceTurn(state: GameState): GameState {
  const nextPlayerIndex = (state.turn.playerIndex + 1) % state.players.length;
  const nextHandNumber = nextPlayerIndex === 0 ? state.handNumber + 1 : state.handNumber;
  const finished = nextHandNumber > state.settings.maxHands || state.players.every((player) => isPlayerComplete(state, player.id));

  return {
    ...state,
    handNumber: finished ? state.handNumber : nextHandNumber,
    finished,
    turn: {
      playerIndex: finished ? state.turn.playerIndex : nextPlayerIndex,
      rollNumber: 0,
      dice: null,
      held: EMPTY_HELD
    }
  };
}

function upperRawValues(scorecard: PlayerScorecard): number[] {
  return UPPER_CATEGORIES.map((category) => scorecard[category.id]?.value ?? 0);
}

function ensureGameActive(state: GameState): void {
  if (state.finished) {
    throw new Error("Game is already finished.");
  }
}
