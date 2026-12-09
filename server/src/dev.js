import { randomBytes } from "node:crypto";

await import("dotenv/config");

if (!process.env.NODE_ENV) process.env.NODE_ENV = "development";

if (process.env.NODE_ENV === "development") {
  if (!process.env.MONGODB_URI) {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/ocai_awards";
    console.info("MONGODB_URI not set; using the local development database.");
  }
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    console.warn("JWT_SECRET not set; generated a temporary development secret.");
  }
}

await import("./index.js");
