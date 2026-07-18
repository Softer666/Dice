import type { CategoryDefinition, LowerCategoryId, UpperCategoryId } from "./types.js";
export declare const UPPER_CATEGORIES: readonly CategoryDefinition[];
export declare const LOWER_CATEGORIES: readonly CategoryDefinition[];
export declare const CATEGORY_DEFINITIONS: readonly CategoryDefinition[];
export declare const UPPER_DIE_VALUE: Record<UpperCategoryId, 1 | 2 | 3 | 4 | 5 | 6>;
export declare function isLowerCategoryId(id: string): id is LowerCategoryId;
export declare function getCategoryDefinition(id: string): CategoryDefinition;
