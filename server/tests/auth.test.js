import request from "supertest";
import { api, app, clearDb, closeTestDb, connectTestDb, createUser, User } from "./helpers.js";

beforeAll(connectTestDb);
beforeEach(clearDb);
afterAll(closeTestDb);

const valid = { name: "Asha", email: "asha@test.com", password: "password123" };
const register = (body) => request(app).post("/api/auth/register").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);

test("registration ignores a supplied admin role and never returns the hash", async () => {
  const res = await register({ ...valid, role: "admin" });
  expect(res.status).toBe(201);
  expect(res.body.user.role).toBe("member");
  expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  expect((await User.findOne({ email: valid.email })).role).toBe("member");
});

test("registration reports invalid fields", async () => {
  const res = await register({ name: "A", email: "nope", password: "short" });
  expect(res.status).toBe(400);
  expect(Object.keys(res.body.error.fields).sort()).toEqual(["email", "name", "password"]);
});

test("a duplicate email returns 409, ignoring case", async () => {
  await register(valid);
  const res = await register({ ...valid, email: "ASHA@test.com" });
  expect(res.status).toBe(409);
  expect(res.body.error.fields.email).toBeDefined();
});

test("login works with the right password and fails the same way otherwise", async () => {
  await register(valid);
  expect((await login(valid)).status).toBe(200);
  const wrongPassword = await login({ ...valid, password: "wrong-password" });
  const unknownEmail = await login({ ...valid, email: "nobody@test.com" });
  expect(wrongPassword.status).toBe(401);
  expect(unknownEmail.status).toBe(401);
  expect(unknownEmail.body).toEqual(wrongPassword.body);
});

test("protected routes reject missing and invalid tokens", async () => {
  expect((await request(app).get("/api/incidents")).status).toBe(401);
  expect((await api({ token: "bad" }).get("/auth/me")).status).toBe(401);
});

test("only admins can create services or list users", async () => {
  const member = api(await createUser("member"));
  const admin = api(await createUser("boss", "admin"));
  expect((await member.post("/services", { name: "Payments" })).status).toBe(403);
  expect((await member.get("/users")).status).toBe(403);
  expect((await admin.post("/services", { name: "Payments" })).status).toBe(201);
  expect((await admin.post("/services", { name: "Payments" })).status).toBe(409);
  expect((await admin.get("/users")).body).toHaveLength(2);
});

test("malformed JSON and unknown routes return clean errors", async () => {
  const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{oops");
  expect(bad.status).toBe(400);
  expect((await request(app).get("/api/nope")).status).toBe(404);
});
