// Moves showcases whose last day has passed (Eastern time) from "events" to "past"
// in src/_data/showcases.json. "past" is read-only in Sveltia CMS, so ended showcases
// can be seen there but not edited. Run daily by .github/workflows/archive-showcases.yml (on main).
// Usage: node scripts/archive-showcases.mjs   (prints what moved; exit 0 either way)
import fs from "node:fs";

const FILE = new URL("../src/_data/showcases.json", import.meta.url);
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); // YYYY-MM-DD
const str = (s) => String(s ?? "").trim();

const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const events = data.events || [];
const lastDay = (e) => str(e.end) || str(e.start);
const ended = events.filter((e) => lastDay(e) && lastDay(e) < today);

if (!ended.length) {
  console.log(`No showcases ended before ${today}.`);
} else {
  data.events = events.filter((e) => !ended.includes(e));
  data.past = [...ended, ...(data.past || [])].sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n");
  ended.forEach((e) => console.log(`Archived: ${e.name} (ended ${lastDay(e)})`));
}
