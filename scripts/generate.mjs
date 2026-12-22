import { deck, validate } from "../src/engine.ts";
import fs from "node:fs";
const n = Number(
  process.argv.find((x) => x.startsWith("--count="))?.split("=")[1] ?? 100,
);
if (!Number.isInteger(n) || n < 1 || n > 10000)
  throw Error("Choose 1–10000 puzzles");
const puzzles = deck(n);
puzzles.forEach(validate);
if (!process.argv.includes("--validate")) {
  fs.mkdirSync("exports", { recursive: true });
  fs.writeFileSync("exports/puzzles.json", JSON.stringify(puzzles, null, 2));
}
console.log(n, "validated puzzles");
