/**
 * 36-Month & Monthly Embedded Accounting TCO Calculator
 * Compares:
 *   1. External Accounting Sync Stack (QuickBooks CorePlus read metering / Xero 2026 API tiers + Unified Aggregator + Sync Maintenance)
 *   2. In-House Custom Ledger Engineering Build (Staff/Senior engineering build + ongoing close/reconciliation maintenance)
 *   3. Invarent Native Embedded Accounting ($0 reads, $199/mo 60-day First-Live-Tenant bridge -> Launch -> Growth -> Scale volume brackets)
 *
 * Interactive Web Version: https://invarent.com/compare/build-vs-buy-accounting-ledger
 */

export function estimateInvarentMonthly({
  activeBusinesses,
  writesPerBusinessPerMonth,
  useFirstTenantBridge = false,
}) {
  const totalWrites = activeBusinesses * writesPerBusinessPerMonth;

  if (activeBusinesses <= 0) {
    return { plan: "Sandbox", monthlyUsd: 0, effectivePerBusinessUsd: 0, totalWrites };
  }

  // Launch ($499/mo: 5 live businesses, 25,000 writes, +$49/business, +$10/1k writes)
  const launchExtraBiz = Math.max(0, activeBusinesses - 5) * 49;
  const launchExtraWrites = Math.ceil(Math.max(0, totalWrites - 25_000) / 1_000) * 10;
  const launchBase = activeBusinesses === 1 && useFirstTenantBridge ? 199 : 499;
  const launchTotal = launchBase + launchExtraBiz + launchExtraWrites;

  // Growth ($1,499/mo: 25 live businesses, 250,000 writes, +$39/business, +$8/1k writes)
  const growthExtraBiz = Math.max(0, activeBusinesses - 25) * 39;
  const growthExtraWrites = Math.ceil(Math.max(0, totalWrites - 250_000) / 1_000) * 8;
  const growthTotal = 1_499 + growthExtraBiz + growthExtraWrites;

  // Scale (from $4,000/mo: 100 included entities, 1,000,000 writes; high-count SMB brackets 250-10,000+ at $3-$12/active SMB metered primarily by writes)
  let scaleTotal = 4_000;
  if (activeBusinesses > 100 && activeBusinesses < 250) {
    scaleTotal = 4_000 + (activeBusinesses - 100) * 15;
  } else if (activeBusinesses >= 250) {
    const bracketPerSmb =
      activeBusinesses >= 2_500 ? 4 : activeBusinesses >= 1_000 ? 6 : 9;
    scaleTotal = Math.max(4_000, activeBusinesses * bracketPerSmb);
  }
  if (totalWrites > 1_000_000) {
    scaleTotal += Math.ceil((totalWrites - 1_000_000) / 1_000) * 5;
  }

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
  aggregatorPerOrgUsd = 45,
}) {
  const totalReads = activeBusinesses * readsPerBusinessPerMonth;

  // 1. External QBO/Xero Partner API metering + Unified Aggregator + 0.5 FTE sync maintenance ($9,000/mo)
  const partnerReadMeterUsd =
    totalReads <= 500_000
      ? 300
      : totalReads <= 2_500_000
        ? 1_200
        : Math.min(4_500, 1_200 + Math.ceil((totalReads - 2_500_000) / 1_000_000) * 650);
  const aggregatorUsd = useAggregator ? activeBusinesses * aggregatorPerOrgUsd : 0;
  const syncMaintenanceEngineeringUsd = activeBusinesses >= 25 ? 8_500 : 3_500;
  const externalSyncMonthlyUsd =
    partnerReadMeterUsd + aggregatorUsd + syncMaintenanceEngineeringUsd;
  const externalSync36MoUsd = externalSyncMonthlyUsd * 36;

  // 2. In-House Custom GAAP Ledger Build (1.5-2.5 FTE build Year 1 + 1 FTE maintenance Years 2-3 + audit/infra)
  const inHouseYear1Usd = 380_000;
  const inHouseYears2To3Usd = 220_000 * 2;
  const inHouse36MoUsd = inHouseYear1Usd + inHouseYears2To3Usd;

  // 3. Invarent Native Embedded Accounting ($0 read metering)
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
      monthlyEquivalentUsd: Math.round(inHouse36MoUsd / 36),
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
