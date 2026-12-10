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

test("High-count SMB platforms (500 to 5,000 merchants) stay strictly in $3-$12/active SMB bracket with positive 36-mo savings", () => {
  for (const merchants of [500, 1000, 2500, 5000]) {
    for (const writes of [50, 350, 2500]) {
      const res = compareThreeYearTco({
        activeBusinesses: merchants,
        writesPerBusinessPerMonth: writes,
        readsPerBusinessPerMonth: 8_000,
      });
      assert.equal(res.invarentEmbedded.readMeteringUsd, 0);
      assert.ok(res.invarentEmbedded.effectivePerBusinessUsd >= 3);
      assert.ok(res.invarentEmbedded.effectivePerBusinessUsd <= 12);
      assert.ok(res.threeYearSavingsVsSyncUsd > 0);
      assert.ok(res.threeYearSavingsVsBuildUsd > 0);
    }
  }
});
