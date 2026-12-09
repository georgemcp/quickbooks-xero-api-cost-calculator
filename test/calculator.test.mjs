import assert from "node:assert/strict";
import test from "node:test";
import { compareThreeYearTco, estimateInvarentMonthly } from "../src/index.mjs";

test("First-Live-Tenant 60-day bridge gives $199/mo for 1 pilot business", () => {
  const pilot = estimateInvarentMonthly({
    activeBusinesses: 1,
    writesPerBusinessPerMonth: 1_000,
    useFirstTenantBridge: true,
  });
  assert.equal(pilot.monthlyUsd, 199);
});

test("High-count SMB platform (500 merchants) automatically selects Scale active-merchant bracket ($9/SMB)", () => {
  const res = compareThreeYearTco({
    activeBusinesses: 500,
    writesPerBusinessPerMonth: 300,
    readsPerBusinessPerMonth: 12_000,
  });
  assert.equal(res.invarentEmbedded.readMeteringUsd, 0);
  assert.equal(res.invarentEmbedded.effectivePerBusinessUsd, 9);
  assert.ok(res.threeYearSavingsVsSyncUsd > 500_000);
  assert.ok(res.threeYearSavingsVsBuildUsd > 600_000);
});
