// TODO: Explain what this code does

function buildRankings(records, options = {}) {
  const keepUnassigned = options.keepUnassigned === true;
  const minItems = typeof options.minItems === "number" ? options.minItems : 1;

  return Object.values(
    records
      .filter((record) => record && Array.isArray(record.tasks) && record.tasks.length)
      .reduce((acc, record) => {
        const owner = record.owner || (keepUnassigned ? "unassigned" : null);

        if (!owner) {
          return acc;
        }

        const active = record.tasks
          .filter((task) => task && task.state !== "done" && task.state !== "cancelled")
          .map((task) => {
            const size = task.size === "xl" ? 8 : task.size === "l" ? 5 : task.size === "s" ? 1 : 3;
            const risk = task.risk === "high" ? 5 : task.risk === "medium" ? 2 : 0;
            const freshness = task.updatedDays > 7 ? -2 : task.updatedDays > 3 ? -1 : 1;
            const carry = task.rollover ? 2 : 0;

            return {
              team: task.team || record.team || "core",
              points: size + risk + freshness + carry,
              blocked: Boolean(task.blocked),
              urgent: task.priority === "urgent",
              label: task.label || "general"
            };
          });

        if (active.length < minItems) {
          return acc;
        }

        if (!acc[owner]) {
          acc[owner] = {
            owner,
            team: record.team || "core",
            total: 0,
            blocked: 0,
            urgent: 0,
            labels: {},
            teams: {},
            items: 0
          };
        }

        active.forEach((item) => {
          acc[owner].total += item.points;
          acc[owner].blocked += item.blocked ? 1 : 0;
          acc[owner].urgent += item.urgent ? 1 : 0;
          acc[owner].items += 1;
          acc[owner].labels[item.label] = (acc[owner].labels[item.label] || 0) + 1;
          acc[owner].teams[item.team] = (acc[owner].teams[item.team] || 0) + 1;
        });

        return acc;
      }, {})
  )
    .map((row) => ({
      owner: row.owner,
      team: row.team,
      items: row.items,
      total: row.total,
      blocked: row.blocked,
      urgent: row.urgent,
      dominantLabel: Object.entries(row.labels).sort((a, b) => b[1] - a[1])[0]?.[0] || "general",
      busiestTeam: Object.entries(row.teams).sort((a, b) => b[1] - a[1])[0]?.[0] || row.team
    }))
    .sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      if (a.blocked !== b.blocked) return a.blocked - b.blocked;
      return a.owner.localeCompare(b.owner);
    });
}

module.exports = { buildRankings };
