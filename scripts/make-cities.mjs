// Writes public/data/cities.json, the list behind the city search for prayer times.
// The data is GeoNames (CC BY 4.0). It changes rarely, so its packages are not dependencies of the app:
//   npm install --no-save all-the-cities@3.1.0 pbf@3 tz-lookup@6.1.25 && node scripts/make-cities.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(process.env.PACKAGES ?? import.meta.url);
const cities = require("all-the-cities"), zoneAt = require("tz-lookup");
const admin = await (await fetch("https://raw.githubusercontent.com/lutangar/cities.json/master/admin1.json")).json();
const regionName = new Map(admin.map((a) => [a.code, a.name]));

const zones = [], regions = [""];
const indexIn = (list, value) => { const i = list.indexOf(value); return i < 0 ? list.push(value) - 1 : i; };
const rows = cities
  // PPLX is a part of a city that is already listed.
  .filter((c) => c.population >= 15_000 && c.featureCode !== "PPLX")
  .sort((a, b) => b.population - a.population)
  .map((c) => {
    const [lng, lat] = c.loc.coordinates;
    const region = regionName.get(`${c.country}.${c.adminCode}`) ?? "";
    // Two decimals is about a kilometre, a few seconds of prayer time.
    return [c.name, indexIn(regions, region === c.name ? "" : region), c.country, lat.toFixed(2), lng.toFixed(2), indexIn(zones, zoneAt(lat, lng))].join("|");
  });
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/cities.json", JSON.stringify({ zones, regions, cities: rows }));
console.log(rows.length, "cities,", zones.length, "time zones");
