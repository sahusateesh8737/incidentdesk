import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

process.env.JWT_SECRET = "test-secret";
const { app } = await import("../src/app.js");
const { User } = await import("../src/models/User.js");
const { Service } = await import("../src/models/Service.js");
const { Incident } = await import("../src/models/Incident.js");

export { app, Incident, Service, User };

let memoryServer;

/**
 * Uses MONGO_TEST_URI if set, otherwise an in-memory MongoDB.
 * Every test file gets its own randomly named database, so real data is never touched.
 */
export async function connectTestDb() {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: `incidentdesk_test_${randomUUID().slice(0, 8)}` });
  await Promise.all([User.init(), Service.init(), Incident.init()]);
}

export async function closeTestDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await memoryServer?.stop();
}

export async function clearDb() {
  await Promise.all([User, Service, Incident].map((model) => model.deleteMany({})));
}

export async function createUser(name, role = "member") {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name, email: `${name}@test.com`, password: "password123" });
  if (role === "admin") await User.updateOne({ _id: res.body.user._id }, { role });
  return { id: res.body.user._id, token: res.body.token };
}

/** Sends an authenticated request: api(user).post("/incidents", body) */
export const api = (user) =>
  Object.fromEntries(
    ["get", "post", "patch"].map((method) => [
      method,
      (path, body) => request(app)[method](`/api${path}`).set("Authorization", `Bearer ${user.token}`).send(body),
    ])
  );
