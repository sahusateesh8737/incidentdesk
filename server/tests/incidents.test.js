import { api, clearDb, closeTestDb, connectTestDb, createUser, Incident, Service } from "./helpers.js";

let admin, asha, ravi, service;

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(async () => {
  await clearDb();
  [admin, asha, ravi] = await Promise.all([createUser("admin", "admin"), createUser("asha"), createUser("ravi")]);
  service = await Service.create({ name: "Payments API" });
});

const input = (extra) => ({
  title: "Payments failing at checkout",
  description: "Customers see an error",
  service: service.id,
  severity: "critical",
  ...extra,
});
const report = async (extra) => (await api(asha).post("/incidents", input(extra))).body;

describe("creating", () => {
  test("saves the incident with the reporter from the token", async () => {
    const res = await api(asha).post("/incidents", input({ reporter: ravi.id, status: "resolved" }));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: "open", reporter: { _id: asha.id }, assignee: null });
    expect(res.body.timeline.map((entry) => entry.type)).toEqual(["created"]);
    expect(await Incident.countDocuments()).toBe(1);
  });

  test("rejects missing titles, bad severities and inactive services", async () => {
    const missing = await api(asha).post("/incidents", input({ title: undefined }));
    expect(missing.status).toBe(400);
    expect(missing.body.error.fields.title).toBe("Title is required");
    expect((await api(asha).post("/incidents", input({ severity: "huge" }))).status).toBe(400);
    await Service.updateOne({ _id: service.id }, { isActive: false });
    expect((await api(asha).post("/incidents", input())).body.error.fields.service).toBeDefined();
  });

  test("members can assign only themselves", async () => {
    expect((await api(asha).post("/incidents", input({ assignee: ravi.id }))).status).toBe(403);
    expect((await api(asha).post("/incidents", input({ assignee: asha.id }))).status).toBe(201);
  });
});

describe("assignment", () => {
  test("a member can claim an unassigned incident, but not take one over", async () => {
    const { _id } = await report();
    const path = `/incidents/${_id}/assignee`;
    expect((await api(asha).patch(path, { assignee: ravi.id })).status).toBe(403);
    expect((await api(ravi).patch(path, { assignee: ravi.id })).body.assignee._id).toBe(ravi.id);
    expect((await api(asha).patch(path, { assignee: asha.id })).status).toBe(409);
    expect((await api(admin).patch(path, { assignee: asha.id })).status).toBe(200);
  });
});

describe("status flow", () => {
  test("goes from open to investigating to resolved and records it", async () => {
    const { _id } = await report({ assignee: asha.id });
    const path = `/incidents/${_id}/status`;
    expect((await api(asha).patch(path, { status: "investigating" })).status).toBe(200);
    const res = await api(asha).patch(path, { status: "resolved", resolutionNote: "Raised pool size" });
    expect(res.status).toBe(200);
    expect(res.body.resolvedAt).toBeDefined();
    expect(res.body.timeline.at(-1)).toMatchObject({
      from: "investigating", to: "resolved", message: "Raised pool size", user: { name: "asha" },
    });
    expect((await api(asha).patch(path, { status: "investigating" })).status).toBe(409);
  });

  test("rejects skipped steps, missing notes and other members", async () => {
    const { _id } = await report({ assignee: asha.id });
    const path = `/incidents/${_id}/status`;
    expect((await api(ravi).patch(path, { status: "investigating" })).status).toBe(403);
    expect((await api(asha).patch(path, { status: "resolved", resolutionNote: "Done" })).status).toBe(409);
    await api(asha).patch(path, { status: "investigating" });
    const res = await api(asha).patch(path, { status: "resolved", resolutionNote: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.resolutionNote).toBeDefined();
  });

  test("simultaneous changes are applied only once", async () => {
    const { _id } = await report({ assignee: asha.id });
    const change = () => api(asha).patch(`/incidents/${_id}/status`, { status: "investigating" });
    const statuses = (await Promise.all([change(), change(), change()])).map((res) => res.status);
    expect(statuses.sort()).toEqual([200, 409, 409]);
    const saved = await Incident.findById(_id);
    expect(saved.timeline.filter((entry) => entry.type === "status")).toHaveLength(1);
  });
});

describe("reopening", () => {
  async function createResolvedIncident() {
    const { _id } = await report({ assignee: asha.id });
    const path = `/incidents/${_id}/status`;
    await api(asha).patch(path, { status: "investigating" });
    await api(asha).patch(path, { status: "resolved", resolutionNote: "Fixed the issue" });
    return _id;
  }

  test("an admin reopens a resolved incident and records the reason", async () => {
    const _id = await createResolvedIncident();
    const res = await api(admin).post(`/incidents/${_id}/reopen`, { reason: "The issue returned" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("investigating");
    expect(res.body.resolvedAt).toBeUndefined();
    expect(res.body.resolutionNote).toBeUndefined();
    expect(res.body.timeline.at(-1)).toMatchObject({
      type: "status",
      from: "resolved",
      to: "investigating",
      message: "The issue returned",
      user: { name: "admin" },
    });
  });

  test("a member cannot reopen an incident", async () => {
    const _id = await createResolvedIncident();
    expect((await api(asha).post(`/incidents/${_id}/reopen`, { reason: "Retrying" })).status).toBe(403);
  });

  test("requires a reason", async () => {
    const _id = await createResolvedIncident();
    const res = await api(admin).post(`/incidents/${_id}/reopen`, {});
    expect(res.status).toBe(400);
    expect(res.body.error.fields.reason).toBeDefined();
  });

  test("cannot reopen an incident that is not resolved", async () => {
    const { _id } = await report();
    expect((await api(admin).post(`/incidents/${_id}/reopen`, { reason: "Retrying" })).status).toBe(409);
  });
});

test("comments are added to the timeline and cannot be blank", async () => {
  const { _id } = await report();
  const res = await api(ravi).post(`/incidents/${_id}/comments`, { message: "Looking into it" });
  expect(res.status).toBe(201);
  expect(res.body.timeline.at(-1)).toMatchObject({ type: "comment", message: "Looking into it" });
  expect((await api(ravi).post(`/incidents/${_id}/comments`, { message: " " })).status).toBe(400);
});

test("unknown and malformed ids return 404 and 400", async () => {
  expect((await api(asha).get("/incidents/64b000000000000000000000")).status).toBe(404);
  expect((await api(asha).get("/incidents/not-an-id")).status).toBe(400);
});

test("the list filters, searches literally and paginates", async () => {
  await report();
  await report({ title: "Refund (partial) error", severity: "low" });
  await report({ title: "Another refund problem", severity: "low" });
  const get = async (query) => (await api(asha).get(`/incidents?${query}`)).body;
  expect((await get("severity=low")).total).toBe(2);
  expect((await get("search=REFUND")).total).toBe(2);
  expect((await get("search=(partial)")).total).toBe(1);
  expect((await get("search=.*")).total).toBe(0);
  const page = await get("limit=2&page=2");
  expect(page).toMatchObject({ total: 3, pages: 2 });
  expect(page.items).toHaveLength(1);
  expect((await api(asha).get("/incidents?status=banana")).status).toBe(400);
});

test("dashboard numbers match hand-calculated values", async () => {
  const empty = (await api(asha).get("/dashboard")).body;
  expect(empty.avgResolutionMs).toBeNull();

  const base = { ...input(), reporter: asha.id };
  const createdAt = new Date("2026-01-01T10:00:00Z");
  await Incident.create([
    { ...base, status: "resolved", createdAt, resolvedAt: new Date("2026-01-01T11:00:00Z") },
    { ...base, status: "resolved", createdAt, resolvedAt: new Date("2026-01-01T13:00:00Z") },
    { ...base, severity: "low" },
  ]);
  const { body } = await api(asha).get("/dashboard");
  expect(body.avgResolutionMs).toBe(2 * 60 * 60 * 1000); // (1h + 3h) / 2
  expect(body.byStatus).toEqual({ open: 1, investigating: 0, resolved: 2 });
  expect(body.unresolvedBySeverity).toEqual({ low: 1, medium: 0, high: 0, critical: 0 });
  expect(body.topServices).toEqual([{ _id: service.id, name: "Payments API", count: 3 }]);
});
