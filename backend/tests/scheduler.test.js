const test = require("node:test");
const assert = require("node:assert/strict");
const { processTeam } = require("../jobs/scheduler");
const Standup = require("../models/Standup");
const Digest = require("../models/Digest");
const Notification = require("../models/Notification");

test("a new team only receives reminders for deadlines it could meet", async (t) => {
  const team = {
    _id: "team", name: "Design", members: ["member"], admins: [],
    timezone: "Asia/Kolkata", workdays: [1, 2, 3, 4, 5],
    digestFrequency: "daily", standupTime: "09:00",
    createdAt: new Date("2026-12-30T04:30:00Z"), // 10 am local
  };
  t.mock.method(Standup, "find", () => ({ select: async () => [] }));
  const digests = t.mock.method(Digest, "updateOne", async () => ({}));
  const alerts = t.mock.method(Notification, "updateOne", async () => ({}));
  await processTeam(team, null, new Date("2026-12-31T03:30:00Z"));
  assert.deepEqual(alerts.mock.calls.map(c => c.arguments[0].dedupeKey),
    ["reminder:team:member:2026-12-31"]);
  assert.equal(digests.mock.callCount(), 1);
});

test("a team created at midnight has no completed digest period", async (t) => {
  const digests = t.mock.method(Digest, "updateOne", async () => ({}));
  t.mock.method(Standup, "find", () => ({ select: async () => [] }));
  const createdAt = new Date("2026-12-30T18:30:00Z");
  await processTeam({
    _id: "team", members: [], admins: [], workdays: [],
    timezone: "Asia/Kolkata", digestFrequency: "daily", createdAt,
  }, null, createdAt);
  assert.equal(digests.mock.callCount(), 0);
});
