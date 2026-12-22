import { randomBytes, createHash } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync("tmp", { recursive: true });
const codes = Array.from({ length: 10 }, () => randomBytes(20).toString("hex"));
writeFileSync(
  "tmp/BrainScroll-pilot-codes.txt",
  "Private BrainScroll pilot codes. Send one per person privately. Anyone with a code can read and replace that save.\nProfile → Pilot backup → enter code → Save or Restore.\n\n" +
    codes.map((c, i) => "Seat " + (i + 1) + "   " + c).join("\n"),
  { flag: "wx", mode: 0o600 },
);
writeFileSync(
  "tmp/slots.sql",
  "insert into brainscroll.pilot_slots(seat,code_hash) values " +
    codes
      .map(
        (c, i) =>
          "(" +
          (i + 1) +
          ",decode('" +
          createHash("sha256").update(c).digest("hex") +
          "','hex'))",
      )
      .join(",") +
    ";",
);
