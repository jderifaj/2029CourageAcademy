import { execFileSync } from "node:child_process";

export default function (eleventyConfig) {
  // Compile Tailwind after each build (and on every --serve rebuild) into _site/assets/css/tailwind.css.
  eleventyConfig.on("eleventy.after", () => {
    execFileSync(
      "npx",
      ["tailwindcss", "-c", "tailwind.config.cjs", "-i", "tailwind.input.css", "-o", "_site/assets/css/tailwind.css", "--minify"],
      { stdio: ["ignore", "ignore", "inherit"] }
    );
  });

  // Copied as-is, never processed as templates.
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.addPassthroughCopy("src/admin");
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/favicon.ico");

  // Player data files live in src/_data/players/*.json (one per player, edited via Sveltia CMS).
  const list = (players) => Object.values(players || {});

  // Profiles are listed alphabetically by last name.
  // Guest players always come after the regular roster.
  const guestsLast = (a, b) => Number(!!a.guest) - Number(!!b.guest);

  eleventyConfig.addFilter("byLastName", (players) =>
    list(players).sort(
      (a, b) =>
        guestsLast(a, b) ||
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName)
    )
  );

  // The "Find Player" menu and the printable sheet go in jersey order.
  eleventyConfig.addFilter("byJersey", (players) =>
    list(players).sort((a, b) => guestsLast(a, b) || Number(a.jersey) - Number(b.jersey))
  );

  // Group a jersey-sorted roster into [{ year, players }] for the "Find Player" menu.
  // Guest players get their own "Guest" group at the end.
  eleventyConfig.addFilter("byClassYear", (players) => {
    const groups = new Map();
    for (const p of players) {
      if (p.guest) continue;
      if (!groups.has(p.classYear)) groups.set(p.classYear, []);
      groups.get(p.classYear).push(p);
    }
    const years = [...groups].sort(([a], [b]) => a - b).map(([year, players]) => ({ year, players }));
    const guests = players.filter((p) => p.guest);
    return guests.length ? [...years, { year: "Guest", players: guests }] : years;
  });

  // Social links accept a full URL or just a handle ("@name" or "name").
  const socialBase = { instagram: "https://www.instagram.com/", x: "https://x.com/" };
  eleventyConfig.addFilter("socialUrl", (value, network) => {
    const v = String(value || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (/^(www\.)?(instagram\.com|x\.com|twitter\.com)\//i.test(v)) return "https://" + v;
    return socialBase[network] + v.replace(/^@/, "").replace(/\/+$/, "");
  });

  // 10-digit US numbers display as (919) 555-1234; anything else is shown as typed.
  eleventyConfig.addFilter("phoneFormat", (s) => {
    const d = String(s || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(s || "");
  });

  // Mobile name size: widest name ("First Last") in ems, estimated at ~0.64em per character
  // (Inter Black italic, uppercase). Used so every name fits on one line on phones.
  eleventyConfig.addFilter("nameEms", (players) =>
    Math.max(...list(players).map((p) => `${p.firstName} ${p.lastName}`.length)) * 0.64
  );

  eleventyConfig.addFilter("telHref", (s) => "tel:" + String(s || "").replace(/[^\d+]/g, ""));

  // Font sizes scale down for long text so it fits its box.
  eleventyConfig.addFilter("positionSize", (s = "") =>
    // One step smaller on narrow phones so the box never overflows next to the jersey number.
    s.length <= 16 ? "text-2xl sm:text-3xl" : s.length <= 22 ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
  );
  eleventyConfig.addFilter("majorSize", (s = "") => (s.length <= 17 ? "text-xs" : "text-[8px]"));
  eleventyConfig.addFilter("isNA", (s) => /^n\/?a$/i.test(String(s || "").trim()));

  return {
    dir: { input: "src", output: "_site" },
    htmlTemplateEngine: "njk",
  };
}
