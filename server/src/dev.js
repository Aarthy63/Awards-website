import { randomBytes } from "node:crypto";

await import("dotenv/config");

if (!process.env.NODE_ENV) process.env.NODE_ENV = "development";

if (process.env.NODE_ENV === "development") {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    console.warn("JWT_SECRET not set; generated a temporary development secret.");
  }
}

await import("./index.js");
