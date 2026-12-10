/**
 * 36-Month & Monthly Embedded Accounting TCO Calculator
 * Aligned 1:1 with https://invarent.com/compare/build-vs-buy-accounting-ledger
 */

export function computeScaleWriteMeteredBracketSpend(businesses, writesPerBusiness) {
  const wNorm = Math.min(1, Math.max(0, (writesPerBusiness - 50) / (2500 - 50)));
  const tier1Rate = 5.5 + 6.5 * wNorm; // $5.50..$12.00/SMB for first 250
  const tier2Rate = 4.2 + 5.3 * wNorm; // $4.20..$9.50/SMB for 251..1,000
  const tier3Rate = 3.3 + 4.5 * wNorm; // $3.30..$7.80/SMB for 1,001..2,500
  const tier4Rate = 3.0 + 4.0 * wNorm; // $3.00..$7.00/SMB for 2,501+

  const tier1Count = Math.min(businesses, 250);
  const tier2Count = Math.max(0, Math.min(businesses - 250, 750));
  const tier3Count = Math.max(0, Math.min(businesses - 1000, 1500));
  const tier4Count = Math.max(0, businesses - 2500);

  return (
    tier1Count * tier1Rate +
    tier2Count * tier2Rate +
    tier3Count * tier3Rate +
    tier4Count * tier4Rate
  );
}

export function estimateInvarentMonthly({
  activeBusinesses,
  writesPerBusinessPerMonth,
  useFirstTenantBridge = false,
}) {
  const totalWrites = activeBusinesses * writesPerBusinessPerMonth;

  if (activeBusinesses <= 0) {
    return { plan: "Sandbox", monthlyUsd: 0, effectivePerBusinessUsd: 0, totalWrites };
  }

  const launchExtraBiz = Math.max(0, activeBusinesses - 5) * 49;
  const launchExtraWrites = Math.ceil(Math.max(0, totalWrites - 25_000) / 1_000) * 10;
  const launchBase = activeBusinesses === 1 && useFirstTenantBridge ? 199 : 499;
  const launchTotal = launchBase + launchExtraBiz + launchExtraWrites;

  const growthExtraBiz = Math.max(0, activeBusinesses - 25) * 39;
  const growthExtraWrites = Math.ceil(Math.max(0, totalWrites - 250_000) / 1_000) * 8;
  const growthTotal = 1_499 + growthExtraBiz + growthExtraWrites;

  const scaleBracketRaw = Math.round(
    computeScaleWriteMeteredBracketSpend(activeBusinesses, writesPerBusinessPerMonth),
  );
  const scaleTotal = Math.max(4_000, scaleBracketRaw);

  const candidates = [
    {
      plan:
        activeBusinesses === 1 && useFirstTenantBridge
          ? "Launch (First-Tenant $199/mo 60d Bridge)"
          : "Launch",
      monthlyUsd: launchTotal,
    },
    { plan: "Growth", monthlyUsd: growthTotal },
    { plan: "Scale (High-Count SMB Bracket)", monthlyUsd: scaleTotal },
  ].sort((a, b) => a.monthlyUsd - b.monthlyUsd);

  const best = candidates[0];
  return {
    plan: best.plan,
    monthlyUsd: best.monthlyUsd,
    effectivePerBusinessUsd: Number((best.monthlyUsd / activeBusinesses).toFixed(2)),
    totalWrites,
  };
}

export function compareThreeYearTco({
  activeBusinesses = 250,
  writesPerBusinessPerMonth = 400,
  readsPerBusinessPerMonth = 10_000,
  useAggregator = true,
}) {
  const totalReads = activeBusinesses * readsPerBusinessPerMonth;
  const aggregatorUsd = useAggregator
    ? 750 +
      Math.min(activeBusinesses, 100) * 14 +
      Math.max(0, Math.min(activeBusinesses - 100, 900)) * 9 +
      Math.max(0, activeBusinesses - 1000) * 6
    : 0;
  const partnerReadMeterUsd = Math.round(
    Math.ceil(Math.max(0, totalReads - 50_000) / 1000) * 0.35,
  );
  const syncMaintenanceEngineeringUsd = Math.round(
    3200 + Math.min(activeBusinesses * 2.5, 11_800),
  );
  const externalSyncMonthlyUsd =
    partnerReadMeterUsd + aggregatorUsd + syncMaintenanceEngineeringUsd;
  const externalSync36MoUsd = externalSyncMonthlyUsd * 36;

  const inHouseMonthlyUsd =
    13_000 +
    Math.round(
      Math.sqrt(activeBusinesses) * 280 +
        ((activeBusinesses * writesPerBusinessPerMonth) / 100_000) * 180 +
        (totalReads / 5_000_000) * 120,
    );
  const inHouse36MoUsd = inHouseMonthlyUsd * 36;

  const invarentSteady = estimateInvarentMonthly({
    activeBusinesses,
    writesPerBusinessPerMonth,
    useFirstTenantBridge: false,
  });
  const invarentBridgeSavings = activeBusinesses === 1 ? (499 - 199) * 2 : 0;
  const invarent36MoUsd = invarentSteady.monthlyUsd * 36 - invarentBridgeSavings;

  return {
    inputs: {
      activeBusinesses,
      writesPerBusinessPerMonth,
      readsPerBusinessPerMonth,
      totalReadsPerMonth: totalReads,
      totalWritesPerMonth: invarentSteady.totalWrites,
    },
    externalSyncStack: {
      monthlyUsd: externalSyncMonthlyUsd,
      threeYearUsd: externalSync36MoUsd,
      note: "Excludes separate $35-$235/mo QuickBooks/Xero subscriptions your end customers still pay.",
    },
    inHouseCustomBuild: {
      monthlyEquivalentUsd: inHouseMonthlyUsd,
      threeYearUsd: inHouse36MoUsd,
    },
    invarentEmbedded: {
      recommendedPlan: invarentSteady.plan,
      monthlyUsd: invarentSteady.monthlyUsd,
      effectivePerBusinessUsd: invarentSteady.effectivePerBusinessUsd,
      readMeteringUsd: 0,
      threeYearUsd: invarent36MoUsd,
    },
    threeYearSavingsVsSyncUsd: externalSync36MoUsd - invarent36MoUsd,
    threeYearSavingsVsBuildUsd: inHouse36MoUsd - invarent36MoUsd,
  };
}
