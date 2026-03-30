// TODO: Explain what this code does

function buildReleaseDigest(changes, config = {}) {
  const windowDays = typeof config.windowDays === "number" ? config.windowDays : 14;
  const includeInternal = config.includeInternal === true;

  const selected = changes
    .filter((change) => change && change.daysAgo <= windowDays)
    .filter((change) => includeInternal || change.visibility !== "internal")
    .map((change) => {
      const impact =
        (change.users || 0) * (change.type === "feature" ? 1.4 : change.type === "fix" ? 1.1 : 0.8);
      const quality = (change.successRate || 0) - (change.rollback ? 25 : 0) - (change.incidents || 0) * 8;
      const score = impact + quality + (change.owner === "platform" ? 4 : 0);

      return {
        lane: change.area || "general",
        title: change.title,
        owner: change.owner || "unknown",
        score,
        type: change.type || "task",
        risky: quality < 50 || Boolean(change.rollback),
        customerFacing: change.visibility === "public"
      };
    })
    .sort((a, b) => b.score - a.score);

  return Object.values(
    selected.reduce((acc, item) => {
      if (!acc[item.lane]) {
        acc[item.lane] = {
          lane: item.lane,
          total: 0,
          risky: 0,
          publicCount: 0,
          owners: {},
          top: []
        };
      }

      acc[item.lane].total += item.score;
      acc[item.lane].risky += item.risky ? 1 : 0;
      acc[item.lane].publicCount += item.customerFacing ? 1 : 0;
      acc[item.lane].owners[item.owner] = (acc[item.lane].owners[item.owner] || 0) + 1;
      acc[item.lane].top.push(item);
      return acc;
    }, {})
  )
    .map((lane) => ({
      lane: lane.lane,
      total: Number(lane.total.toFixed(2)),
      risky: lane.risky,
      publicCount: lane.publicCount,
      leadOwner: Object.entries(lane.owners).sort((a, b) => b[1] - a[1])[0]?.[0] || "unknown",
      topTitles: lane.top.slice(0, 3).map((item) => item.title)
    }))
    .sort((a, b) => b.total - a.total);
}

module.exports = { buildReleaseDigest };
