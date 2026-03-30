// TODO: Add proper JSDoc documentation

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function pickRegionWeight(region) {
  if (region === "intl") return 1.18;
  if (region === "priority") return 1.1;
  if (region === "partner") return 1.06;
  return 1;
}

function pickBaseFee(amount, source) {
  let feeRate = amount > 1000 ? 0.14 : amount > 500 ? 0.11 : 0.06;

  if (source === "reseller") {
    feeRate += 0.03;
  }

  if (source === "internal") {
    feeRate -= 0.02;
  }

  return Math.max(0, feeRate);
}

function scoreFlags(entry) {
  const tags = Array.isArray(entry.tags) ? entry.tags : [];
  let score = 0;

  if (tags.includes("vip")) score += 3;
  if (tags.includes("renewal")) score += 1;
  if (tags.includes("upsell")) score += 2;
  if (entry.manualReview) score -= 2;
  if (entry.region === "intl") score -= 1;

  return score;
}

function normalizeEntry(entry, teamSet) {
  if (!entry || entry.state === "void") {
    return null;
  }

  if (typeof entry.amount !== "number" || entry.amount <= 0) {
    return null;
  }

  if (teamSet && !teamSet.has(entry.team)) {
    return null;
  }

  const tags = Array.isArray(entry.tags) ? entry.tags : [];
  const parts = Array.isArray(entry.parts) ? entry.parts : [];
  const adjustments = Array.isArray(entry.adjustments) ? entry.adjustments : [];
  const partCount = parts.length;
  const adjustmentTotal = adjustments.reduce((sum, item) => {
    const value = typeof item?.value === "number" ? item.value : 0;
    return sum + value;
  }, 0);

  const baseFeeRate = pickBaseFee(entry.amount, entry.source);
  const fee = entry.amount * baseFeeRate;
  const regionWeight = pickRegionWeight(entry.region);
  const supportCost = partCount > 4 ? 8 : partCount > 1 ? 3 : 0;
  const urgencyCost = entry.rush ? 6 : 0;
  const flagScore = scoreFlags(entry);
  const boost = tags.includes("vip") ? 1.12 : tags.includes("renewal") ? 1.04 : 1;
  const weightedRaw = entry.amount * regionWeight;
  const net = round2(weightedRaw * boost - fee - supportCost - urgencyCost + adjustmentTotal);

  return {
    who: entry.team || "misc",
    channel: entry.source || "direct",
    raw: round2(entry.amount),
    weightedRaw: round2(weightedRaw),
    net,
    count: partCount,
    tags,
    flagScore,
    riskBand: net < 0 ? "loss" : net < 150 ? "watch" : "healthy"
  };
}

function summarizeOwner(account, teamSet) {
  const rows = account.entries
    .map((entry) => normalizeEntry(entry, teamSet))
    .filter(Boolean);

  const summary = rows.reduce(
    (acc, row) => {
      acc.net += row.net;
      acc.raw += row.raw;
      acc.weightedRaw += row.weightedRaw;
      acc.count += row.count;
      acc.rows += 1;
      acc.flagScore += row.flagScore;

      if (!acc.channels[row.channel]) {
        acc.channels[row.channel] = { channel: row.channel, totalNet: 0, rows: 0 };
      }

      acc.channels[row.channel].totalNet += row.net;
      acc.channels[row.channel].rows += 1;
      return acc;
    },
    {
      owner: account.owner || "unknown",
      dept: account.dept || "none",
      region: account.region || "unknown",
      segment: account.segment || "general",
      net: 0,
      raw: 0,
      weightedRaw: 0,
      count: 0,
      rows: 0,
      flagScore: 0,
      channels: {}
    }
  );

  return {
    owner: summary.owner,
    dept: summary.dept,
    region: summary.region,
    segment: summary.segment,
    rows,
    totalNet: round2(summary.net),
    totalRaw: round2(summary.raw),
    weightedRaw: round2(summary.weightedRaw),
    avgParts: summary.rows ? round2(summary.count / summary.rows) : 0,
    flagScore: summary.flagScore,
    channels: Object.values(summary.channels)
      .map((item) => ({
        channel: item.channel,
        rows: item.rows,
        totalNet: round2(item.totalNet)
      }))
      .sort((a, b) => b.totalNet - a.totalNet)
  };
}

function mash(items, cfg = {}) {
  const min = typeof cfg.minNet === "number" ? cfg.minNet : 0;
  const limitOwners = typeof cfg.limitOwners === "number" ? cfg.limitOwners : Infinity;
  const teams =
    Array.isArray(cfg.teams) && cfg.teams.length ? new Set(cfg.teams) : null;
  const allowedSegments =
    Array.isArray(cfg.segments) && cfg.segments.length ? new Set(cfg.segments) : null;

  const owners = items
    .filter((account) => account && account.enabled !== false && Array.isArray(account.entries))
    .map((account) => summarizeOwner(account, teams))
    .filter((account) => account.totalNet >= min)
    .filter((account) => !allowedSegments || allowedSegments.has(account.segment))
    .sort((a, b) => b.totalNet - a.totalNet)
    .slice(0, limitOwners);

  return Object.values(
    owners.reduce((acc, owner) => {
      const key = owner.dept;

      if (!acc[key]) {
        acc[key] = {
          dept: key,
          owners: [],
          totalNet: 0,
          totalRaw: 0,
          weightedRaw: 0,
          flagScore: 0,
          channels: {},
          regions: {},
          segments: {}
        };
      }

      acc[key].owners.push({
        owner: owner.owner,
        region: owner.region,
        segment: owner.segment,
        totalNet: owner.totalNet,
        totalRaw: owner.totalRaw,
        weightedRaw: owner.weightedRaw,
        avgParts: owner.avgParts,
        flagScore: owner.flagScore,
        channels: owner.channels
      });
      acc[key].totalNet += owner.totalNet;
      acc[key].totalRaw += owner.totalRaw;
      acc[key].weightedRaw += owner.weightedRaw;
      acc[key].flagScore += owner.flagScore;
      acc[key].regions[owner.region] = (acc[key].regions[owner.region] || 0) + 1;
      acc[key].segments[owner.segment] = (acc[key].segments[owner.segment] || 0) + 1;

      owner.channels.forEach((channel) => {
        if (!acc[key].channels[channel.channel]) {
          acc[key].channels[channel.channel] = { totalNet: 0, rows: 0 };
        }

        acc[key].channels[channel.channel].totalNet += channel.totalNet;
        acc[key].channels[channel.channel].rows += channel.rows;
      });

      return acc;
    }, {})
  )
    .map((dept) => ({
      dept: dept.dept,
      ownerCount: dept.owners.length,
      totalNet: round2(dept.totalNet),
      totalRaw: round2(dept.totalRaw),
      weightedRaw: round2(dept.weightedRaw),
      avgParts: round2(
        dept.owners.reduce((sum, owner) => sum + owner.avgParts, 0) / dept.owners.length
      ),
      flagScore: dept.flagScore,
      topRegion: Object.entries(dept.regions).sort((a, b) => b[1] - a[1])[0]?.[0] || "unknown",
      topSegment:
        Object.entries(dept.segments).sort((a, b) => b[1] - a[1])[0]?.[0] || "general",
      channels: Object.entries(dept.channels)
        .map(([channel, value]) => ({
          channel,
          rows: value.rows,
          totalNet: round2(value.totalNet)
        }))
        .sort((a, b) => b.totalNet - a.totalNet),
      owners: dept.owners.sort((a, b) => b.totalNet - a.totalNet)
    }))
    .sort((a, b) => b.totalNet - a.totalNet);
}

module.exports = { mash };
