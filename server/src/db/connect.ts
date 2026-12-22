import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";
import { sleep } from "../utils/sleep.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
});
export const db = drizzle({ client: pool });

const MAX_RETRIES = 3;

export async function connectDb(): Promise<void> {
  let retries = 0;
  while (retries < MAX_RETRIES) {
    try {
      await pool.query("SELECT 1");
      console.log(`Database connected successfully`);
      break;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);

      if (retries === MAX_RETRIES - 1) {
        console.error(`All database connections failed. ${errMsg}`);
        throw err;
      }

      const backOffDelayMs = Math.min(Math.pow(2, retries) * 1000, 8000);
      console.warn(
        `Database connection attempt ${retries + 1}/${MAX_RETRIES} failed: ${errMsg}. ` +
          `Retrying in ${backOffDelayMs / 1000}s...`,
      );

      await sleep(backOffDelayMs);
      retries++;
    }
  }
}
