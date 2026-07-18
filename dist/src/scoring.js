import { getCategoryDefinition, LOWER_CATEGORIES, UPPER_CATEGORIES, UPPER_DIE_VALUE } from "./categories.js";
import { countsByFace, sumDice } from "./dice.js";
const FACES = [1, 2, 3, 4, 5, 6];
export function scoreCategory(categoryId, dice, options = {}) {
    if (isUpperCategory(categoryId)) {
        return scoreUpperCategory(categoryId, dice);
    }
    return scoreLowerCategory(categoryId, dice, options);
}
export function scoreUpperCategory(categoryId, dice) {
    const face = UPPER_DIE_VALUE[categoryId];
    const counts = countsByFace(dice);
    const total = (counts[face] - 3) * face;
    return {
        categoryId,
        available: true,
        dicePoints: total,
        bonus: 0,
        total
    };
}
export function scoreUpperSection(rawScores, bonusThreshold = 12, bonusValue = 100) {
    const subtotal = rawScores.reduce((sum, value) => sum + value, 0);
    if (subtotal < 0) {
        return subtotal - bonusValue;
    }
    if (subtotal >= bonusThreshold) {
        return subtotal + bonusValue;
    }
    return subtotal;
}
export function scoreLowerCategory(categoryId, dice, options = {}) {
    const definition = getCategoryDefinition(categoryId);
    const dicePoints = getLowerDicePoints(categoryId, dice, options);
    const available = dicePoints !== null;
    if (!available) {
        return {
            categoryId,
            available: false,
            dicePoints: 0,
            bonus: definition.bonus,
            total: 0,
            reason: "Roll does not match this figure."
        };
    }
    const multiplier = options.firstThrow ? 2 : 1;
    const total = categoryId === "chance" ? dicePoints * multiplier : definition.bonus + dicePoints * multiplier;
    return {
        categoryId,
        available: true,
        dicePoints: dicePoints * multiplier,
        bonus: categoryId === "chance" ? 0 : definition.bonus,
        total
    };
}
export function listAvailableLowerCategories(dice, options = {}) {
    return LOWER_CATEGORIES
        .map((category) => scoreLowerCategory(category.id, dice, options))
        .filter((score) => score.available);
}
export function isTurtle(dice) {
    const counts = countsByFace(dice);
    return counts[1] === 4 && counts[4] === 1;
}
function getLowerDicePoints(categoryId, dice, options) {
    if (isTurtle(dice)) {
        return 100;
    }
    const counts = countsByFace(dice);
    const sum = sumDice(dice);
    switch (categoryId) {
        case "pair":
            return maxNOfKindSum(counts, 2);
        case "twoPairs":
            return twoPairsSum(counts);
        case "threeOfKind":
            return maxNOfKindSum(counts, 3);
        case "fourOfKind":
            return maxNOfKindSum(counts, 4);
        case "general":
            return maxNOfKindSum(counts, 5);
        case "smallStraight":
            return hasExactFaces(counts, [1, 2, 3, 4, 5]) ? 15 : null;
        case "largeStraight":
            return hasExactFaces(counts, [2, 3, 4, 5, 6]) ? 20 : null;
        case "full":
            return hasFull(counts) ? sum : null;
        case "even":
            return dice.every((die) => die % 2 === 0) ? sum : null;
        case "odd":
            return dice.every((die) => die % 2 === 1) ? sum : null;
        case "crocodile":
            return hasCrocodile(counts) ? sum : null;
        case "twentyOne":
            return sum === 21 ? sum : null;
        case "chance":
            return sum;
    }
}
function isUpperCategory(categoryId) {
    return UPPER_CATEGORIES.some((category) => category.id === categoryId);
}
function maxNOfKindSum(counts, amount) {
    for (let face = 6; face >= 1; face = (face - 1)) {
        if (counts[face] >= amount) {
            return face * amount;
        }
    }
    return null;
}
function twoPairsSum(counts) {
    const pairFaces = FACES.filter((face) => counts[face] >= 2).sort((a, b) => b - a);
    if (pairFaces.length >= 2) {
        return pairFaces[0] * 2 + pairFaces[1] * 2;
    }
    const fiveOfKind = FACES.find((face) => counts[face] >= 4);
    return fiveOfKind ? fiveOfKind * 4 : null;
}
function hasExactFaces(counts, faces) {
    return FACES.every((face) => counts[face] === (faces.includes(face) ? 1 : 0));
}
function hasFull(counts) {
    const values = Object.values(counts).sort((a, b) => a - b);
    return values.join(",") === "0,0,0,0,2,3";
}
function hasCrocodile(counts) {
    for (const tripleFace of FACES) {
        if (counts[tripleFace] !== 3) {
            continue;
        }
        const remaining = [];
        for (const face of FACES) {
            for (let i = 0; i < counts[face] - (face === tripleFace ? 3 : 0); i += 1) {
                remaining.push(face);
            }
        }
        if (remaining.length === 2 && remaining[0] + remaining[1] === tripleFace) {
            return true;
        }
    }
    return false;
}
