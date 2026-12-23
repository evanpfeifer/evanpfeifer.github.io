// Fetches the US Treasury daily par yield curve and writes curve.json.
// Run by .github/workflows/market-data.yml. Usage: node scripts/fetch-curve.mjs [outfile]
import { writeFileSync } from "node:fs";

const TENORS = ["1 Mo", "2 Mo", "3 Mo", "6 Mo", "1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr", "20 Yr", "30 Yr"];
const LABELS = ["1M", "2M", "3M", "6M", "1Y", "2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"];
const out = process.argv[2] || "curve.json";

const url = (y) =>
  `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${y}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${y}&page&_format=csv`;

async function year(y) {
  const r = await fetch(url(y), { headers: { "User-Agent": "Mozilla/5.0 (personal site data job)" } });
  if (!r.ok) throw new Error(`Treasury ${y}: HTTP ${r.status}`);
  const lines = (await r.text()).trim().split(/\r?\n/);
  const head = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
  const di = head.indexOf("Date");
  if (di < 0) throw new Error("No Date column");
  return lines.slice(1).map((l) => {
    const c = l.split(",").map((v) => v.replace(/"/g, "").trim());
    const [m, d, yy] = c[di].split("/");
    return {
      date: `${yy}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`,
      vals: TENORS.map((t) => { const i = head.indexOf(t); const v = i < 0 ? NaN : parseFloat(c[i]); return Number.isFinite(v) ? v : null; })
    };
  });
}

const y = new Date().getUTCFullYear();
let rows = await year(y);
if (rows.length < 30) rows = rows.concat(await year(y - 1));
rows.sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
const latest = rows[0];
const back = (days) => {
  const t = new Date(latest.date + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() - days);
  const iso = t.toISOString().slice(0, 10);
  return rows.find((r) => r.date <= iso);
};
const data = { source: "U.S. Department of the Treasury", tenors: LABELS, today: latest, weekAgo: back(7), monthAgo: back(30) };
writeFileSync(out, JSON.stringify(data, null, 2) + "\n");
console.log(`curve ${latest.date}: 2Y ${latest.vals[5]} 10Y ${latest.vals[9]}`);
