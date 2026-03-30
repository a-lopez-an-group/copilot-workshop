const workItems = [
  {
    id: "W-101",
    name: "Retry failed syncs",
    owner: "Mina",
    group: "platform",
    priority: "high",
    points: 8,
    weight: 1.3,
    days: 2,
    blocked: false,
    open: true,
    archived: false,
    size: "l",
    tags: ["customer", "ops"]
  },
  {
    id: "W-102",
    name: "Export CSV cleanup",
    owner: "Jon",
    group: "reporting",
    priority: "medium",
    points: 5,
    weight: 1.1,
    days: 5,
    blocked: true,
    open: true,
    archived: false,
    size: "m",
    tags: ["internal"]
  },
  {
    id: "W-103",
    name: "Legacy dashboard bug",
    owner: "Mina",
    group: "reporting",
    priority: "high",
    points: 13,
    weight: 1,
    days: 12,
    blocked: false,
    open: true,
    archived: false,
    size: "xl",
    tags: ["customer"]
  }
];

const rankingInput = [
  {
    owner: "Mina",
    team: "platform",
    tasks: [
      { state: "doing", size: "l", risk: "medium", updatedDays: 2, rollover: false, blocked: false, priority: "high", label: "infra", team: "platform" },
      { state: "todo", size: "m", risk: "high", updatedDays: 8, rollover: true, blocked: true, priority: "urgent", label: "reliability", team: "platform" }
    ]
  },
  {
    owner: null,
    team: "growth",
    tasks: [
      { state: "doing", size: "s", risk: "low", updatedDays: 1, rollover: false, blocked: false, priority: "medium", label: "experiments", team: "growth" }
    ]
  }
];

const releaseChanges = [
  {
    title: "New billing retry flow",
    area: "payments",
    owner: "platform",
    users: 420,
    type: "feature",
    successRate: 97,
    rollback: false,
    incidents: 0,
    visibility: "public",
    daysAgo: 4
  },
  {
    title: "Fix stale seat counts",
    area: "admin",
    owner: "ops",
    users: 85,
    type: "fix",
    successRate: 78,
    rollback: true,
    incidents: 1,
    visibility: "internal",
    daysAgo: 3
  },
  {
    title: "Trim audit log payload",
    area: "platform",
    owner: "platform",
    users: 120,
    type: "maintenance",
    successRate: 99,
    rollback: false,
    incidents: 0,
    visibility: "public",
    daysAgo: 10
  }
];

module.exports = {
  rankingInput,
  releaseChanges,
  workItems
};
