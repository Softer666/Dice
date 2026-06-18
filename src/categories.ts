import type { CategoryDefinition, LowerCategoryId, UpperCategoryId } from "./types.js";

export const UPPER_CATEGORIES: readonly CategoryDefinition[] = [
  { id: "ones", sheetLabel: "1", shortLabel: "1", row: 3, bonus: 0 },
  { id: "twos", sheetLabel: "2", shortLabel: "2", row: 4, bonus: 0 },
  { id: "threes", sheetLabel: "3", shortLabel: "3", row: 5, bonus: 0 },
  { id: "fours", sheetLabel: "4", shortLabel: "4", row: 6, bonus: 0 },
  { id: "fives", sheetLabel: "5", shortLabel: "5", row: 7, bonus: 0 },
  { id: "sixes", sheetLabel: "6", shortLabel: "6", row: 8, bonus: 0 }
] as const;

export const LOWER_CATEGORIES: readonly CategoryDefinition[] = [
  { id: "pair", sheetLabel: "Para", shortLabel: "P", row: 11, bonus: 0 },
  { id: "twoPairs", sheetLabel: "2x Para", shortLabel: "2P", row: 12, bonus: 0 },
  { id: "threeOfKind", sheetLabel: "Trójka", shortLabel: "T", row: 13, bonus: 0 },
  { id: "fourOfKind", sheetLabel: "Kareta", shortLabel: "K", row: 14, bonus: 40 },
  { id: "general", sheetLabel: "General", shortLabel: "G", row: 15, bonus: 100 },
  { id: "smallStraight", sheetLabel: "M Strit", shortLabel: "MS", row: 16, bonus: 20 },
  { id: "largeStraight", sheetLabel: "D Strit", shortLabel: "DS", row: 17, bonus: 20 },
  { id: "full", sheetLabel: "Full", shortLabel: "F", row: 18, bonus: 40 },
  { id: "even", sheetLabel: "Parz.", shortLabel: "Pa", row: 19, bonus: 10 },
  { id: "odd", sheetLabel: "Nieparz.", shortLabel: "Npa", row: 20, bonus: 10 },
  { id: "crocodile", sheetLabel: "Krokod.", shortLabel: "Kro", row: 21, bonus: 40 },
  { id: "twentyOne", sheetLabel: "Oczko", shortLabel: "Ocz", row: 22, bonus: 20 },
  { id: "chance", sheetLabel: "Szansa", shortLabel: "Sz", row: 23, bonus: 0 }
] as const;

export const CATEGORY_DEFINITIONS = [...UPPER_CATEGORIES, ...LOWER_CATEGORIES] as const;

export const UPPER_DIE_VALUE: Record<UpperCategoryId, 1 | 2 | 3 | 4 | 5 | 6> = {
  ones: 1,
  twos: 2,
  threes: 3,
  fours: 4,
  fives: 5,
  sixes: 6
};

export function isLowerCategoryId(id: string): id is LowerCategoryId {
  return LOWER_CATEGORIES.some((category) => category.id === id);
}

export function getCategoryDefinition(id: string): CategoryDefinition {
  const definition = CATEGORY_DEFINITIONS.find((category) => category.id === id);
  if (!definition) {
    throw new Error(`Unknown category: ${id}`);
  }

  return definition;
}
