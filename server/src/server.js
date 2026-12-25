import mongoose from "mongoose";
import { app } from "./app.js";
import { assertEnv, env } from "./config/env.js";

try {
  assertEnv();
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  app.listen(env.port, (err) => {
    if (err) throw err;
    console.log(`API running on http://localhost:${env.port}`);
  });
} catch (err) {
  console.error("Could not start the server:", err.message);
  process.exit(1);
}
