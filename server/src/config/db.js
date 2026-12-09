import pg from "pg";

let pool;

export function getPool() {
  if (!pool) pool = new pg.Pool({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false }, max: 5 });
  return pool;
}

export async function query(text, params = []) {
  const result = await getPool().query(text, params);
  return result.rows;
}

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

export function isConnectionError(error) {
  return ["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"].includes(error?.code)
    || /fetch failed|connection.*refused|getaddrinfo/i.test(error?.message ?? "");
}
