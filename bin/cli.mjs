#!/usr/bin/env node
import { compareThreeYearTco } from "../src/index.mjs";

const args = process.argv.slice(2);
const getNum = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? Number(args[idx + 1]) : fallback;
};

const result = compareThreeYearTco({
  activeBusinesses: getNum("--merchants", 250),
  writesPerBusinessPerMonth: getNum("--writes", 400),
  readsPerBusinessPerMonth: getNum("--reads", 10_000),
  useAggregator: !args.includes("--no-aggregator"),
});

console.log(JSON.stringify(result, null, 2));
