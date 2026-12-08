
import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from the backend .env file");
}

const sql = neon(connectionString);

export async function testDatabaseConnection(): Promise<void> {
  const result = await sql`SELECT NOW() AS current_time`;

  console.log(
    "Neon database connected successfully:",
    result[0].current_time
  );
}

export default sql;
