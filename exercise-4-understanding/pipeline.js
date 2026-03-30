// TODO: Explain what this code does

function makeBoard(rows, opts = {}) {
  const minScore = typeof opts.minScore === "number" ? opts.minScore : 0;
  const includeArchived = opts.includeArchived === true;
  const limitPerBucket = typeof opts.limitPerBucket === "number" ? opts.limitPerBucket : Infinity;

  const picked = rows
    .filter((x) => x && (includeArchived || x.archived !== true))
    .filter((x) => x.open !== false || x.reopened === true)
    .map((x) => {
      const points = Number(x.points || 0);
      const weight = Number(x.weight || 1);
      const urgency = x.priority === "high" ? 1.4 : x.priority === "medium" ? 1.15 : 1;
      const freshness = x.days > 10 ? 0.8 : x.days > 3 ? 0.92 : 1;
      const penalty = x.blocked ? 8 : 0;
      const bonus = Array.isArray(x.tags) && x.tags.includes("customer") ? 6 : 0;
      const score = points * weight * urgency * freshness - penalty + bonus;

      return {
        id: x.id,
        name: x.name,
        owner: x.owner || "unassigned",
        bucket: x.group || "other",
        priority: x.priority || "low",
        late: x.days > 3,
        blocked: Boolean(x.blocked),
        score,
        size: x.size || "m",
        tags: Array.isArray(x.tags) ? x.tags : []
      };
    })
    .filter((x) => x.score >= minScore)
    .sort((a, b) => {
      if (a.blocked !== b.blocked) {
        return a.blocked ? 1 : -1;
      }
      if (a.late !== b.late) {
        return a.late ? 1 : -1;
      }
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.name.localeCompare(b.name);
    });

  return Object.values(
    picked.reduce((acc, row) => {
      if (!acc[row.bucket]) {
        acc[row.bucket] = {
          bucket: row.bucket,
          total: 0,
          openCount: 0,
          blockedCount: 0,
          lateCount: 0,
          owners: {},
          items: []
        };
      }

      const bucket = acc[row.bucket];
      bucket.total += row.score;
      bucket.openCount += 1;
      bucket.blockedCount += row.blocked ? 1 : 0;
      bucket.lateCount += row.late ? 1 : 0;
      bucket.owners[row.owner] = (bucket.owners[row.owner] || 0) + 1;
      bucket.items.push({
        id: row.id,
        name: row.name,
        owner: row.owner,
        priority: row.priority,
        blocked: row.blocked,
        late: row.late,
        size: row.size,
        score: Number(row.score.toFixed(2)),
        tags: row.tags
      });

      return acc;
    }, {})
  )
    .map((bucket) => ({
      bucket: bucket.bucket,
      total: Number(bucket.total.toFixed(2)),
      openCount: bucket.openCount,
      blockedCount: bucket.blockedCount,
      lateCount: bucket.lateCount,
      topOwner:
        Object.entries(bucket.owners).sort((a, b) => b[1] - a[1])[0]?.[0] || "unassigned",
      items: bucket.items.slice(0, limitPerBucket)
    }))
    .sort((a, b) => {
      if (b.total !== a.total) {
        return b.total - a.total;
      }
      return a.bucket.localeCompare(b.bucket);
    });
}

module.exports = { makeBoard };
