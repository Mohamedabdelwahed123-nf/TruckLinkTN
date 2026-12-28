import { startLocalDatabase } from "../../../scripts/local-db";

const TEST_DB_PORT = 5545;

export default async function setup(): Promise<() => Promise<void>> {
  const database = await startLocalDatabase({ port: TEST_DB_PORT });
  process.env.DATABASE_URL = database.url;
  process.env.UPLOAD_DIR = ".data/test-uploads";
  return () => database.stop();
}
