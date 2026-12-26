// Yatzy-blaðið: reitir, möguleg stig og bónus. Reglur með 15 reitum (skandinavískt Yatzy).
const dice = [1, 2, 3, 4, 5, 6];
const uniq = list => [...new Set(list)].sort((a, b) => a - b);
const twoOf = f => uniq(dice.flatMap(a => dice.filter(b => b !== a).map(b => f(a, b))));

export const UPPER = 6; // fjöldi reita í efri hluta
export const BONUS_AT = 63;
const BONUS = 50;

/** values eru öll stig sem reitur getur gefið, fyrir utan 0 (strikað út). */
export const CATEGORIES = [
  ...["Ásar", "Tvistar", "Þristar", "Fjarkar", "Fimmur", "Sexur"].map((name, i) => ({ name, values: [1, 2, 3, 4, 5].map(n => n * (i + 1)) })),
  { name: "Eitt par", values: dice.map(d => 2 * d) },
  { name: "Tvö pör", values: twoOf((a, b) => 2 * a + 2 * b) },
  { name: "Þrír eins", values: dice.map(d => 3 * d) },
  { name: "Fjórir eins", values: dice.map(d => 4 * d) },
  { name: "Lítil röð", values: [15] },
  { name: "Stór röð", values: [20] },
  { name: "Fullt hús", values: twoOf((a, b) => 3 * a + 2 * b) },
  { name: "Áhætta", values: Array.from({ length: 26 }, (_, i) => i + 5) },
  { name: "Yatzy", values: [50] },
];

export const emptyCells = () => Array(CATEGORIES.length).fill(null);
const sum = cells => cells.reduce((s, v) => s + (v ?? 0), 0);
export const upperSum = cells => sum(cells.slice(0, UPPER));
export const bonus = cells => (upperSum(cells) >= BONUS_AT ? BONUS : 0);
export const sheetTotal = cells => sum(cells) + bonus(cells);
export const filled = cells => cells.filter(v => v !== null).length;
