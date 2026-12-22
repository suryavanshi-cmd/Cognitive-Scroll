export const games = [
  [
    "Fraction flip",
    "Mathematics",
    "Can you solve this in 5 seconds?",
    "Divide by a fraction using its reciprocal.",
  ],
  [
    "Next in line",
    "Logic",
    "What comes next?",
    "Find the rule between consecutive numbers.",
  ],
  [
    "Odd one out",
    "Visual",
    "Tap the odd shape",
    "Look closely at each outline.",
  ],
  [
    "Pixel recall",
    "Memory",
    "Remember the lit tiles",
    "Rebuild the grid from memory.",
  ],
  [
    "Quick math",
    "Mathematics",
    "What’s the total?",
    "Multiply first, then add.",
  ],
  [
    "Green light",
    "Reaction",
    "Tap when it turns green",
    "Wait for GO before tapping the circle.",
  ],
  [
    "Pattern loop",
    "Logic",
    "Which symbol is missing?",
    "Follow the repeating pattern.",
  ],
  [
    "Star count",
    "Visual",
    "How many stars?",
    "Count the stars and ignore the planets.",
  ],
  [
    "Number flash",
    "Memory",
    "Remember this number",
    "Enter the digits in the same order.",
  ],
  [
    "Orbit match",
    "Spatial",
    "Match the spinning shape",
    "Find the same piece rotated, never mirrored.",
  ],
] as const;
export const labels = ["Home", "Explore", "Daily", "Stats", "Profile"];
export const levels = ["Easy", "Medium", "Hard"];
export const themes = ["Cosmic", "Aurora", "Sunset"];
export const symbols = [
  "circle",
  "square",
  "triangle",
  "diamond",
  "star",
  "hexagon",
];
export function explain(k: number, d: number[], answer: string) {
  const [a, b, c] = d;
  return [
    [
      `Dividing by 1/${b} means multiplying by ${b}.`,
      `${a} × ${b} + ${c}`,
      `${a * b} + ${c}`,
    ],
    [`Add ${b} at each step.`, `${a + 3 * b} + ${b} = ${answer}`],
    [`Tile ${+answer + 1} is the only ${symbols[c]}.`],
    [`The highlighted tiles are the original ${d.length} positions.`],
    ["Multiply before adding.", `${a} + ${b * c} = ${answer}`],
    [
      "Reaction time is measured from the green cue. Display and input lag affect it.",
    ],
    [
      `Repeat the group of ${d.length} symbols. The next one is a ${symbols[+answer]}.`,
    ],
    [
      `${answer} stars and ${d.length - Number(answer)} planets. The stars are highlighted.`,
    ],
    [`Read left to right → ${d.join(" ")}.`],
    [
      "Rotate the piece until the long arm points up. Check the side of the short arm and the dot.",
    ],
  ][k];
}
