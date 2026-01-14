import "dotenv/config";
import pg from "pg";
const { Client } = pg;

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}

const client = new Client({
  connectionString: url,
  ssl: process.env.PGSSL === "false" ? false : { rejectUnauthorized: false },
});

try {
  console.log("Connecting to:", url.replace(/\/\/.*?:.*?@/, "//***:***@"));
  await client.connect();
  const r = await client.query("select now() as now");
  console.log("✅ PG OK:", r.rows[0]);
} catch (e) {
  console.error("❌ PG connect failed:", e);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
