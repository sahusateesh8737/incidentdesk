import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS) || 0,
  isTest: process.env.NODE_ENV === "test",
};

export function assertEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. See .env.example.`);
  }
}
