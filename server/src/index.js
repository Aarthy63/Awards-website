import "dotenv/config";
import app from "./app.js";
import { closeDatabase, isConnectionError } from "./config/db.js";

const port = Number(process.env.PORT) || 5000;

function listen(port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    const onError = (error) => {
      server.removeListener("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener("error", onError);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
  });
}

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    throw new Error("JWT_SECRET must be configured with at least 24 characters.");
  }
  if (!process.env.SUPABASE_DB_URL) {
    throw new Error("SUPABASE_DB_URL is required to reach the database.");
  }
  await listen(port);
  console.log(`OCAI Awards API listening on http://localhost:${port}`);
} catch (error) {
  const message = error.code === "EADDRINUSE"
    ? `Port ${port} is already in use. The API may already be running; reuse it or stop the existing instance before starting another.`
    : error.message;
  console.error("API startup failed:", message);
  try {
    await closeDatabase();
  } catch (closeError) {
    console.error("Failed to close the database connection:", closeError.message);
  }
  process.exitCode = 1;
}
