import path from "node:path";
import postgres from "postgres";

async function main() {
  const file = process.argv[2];
  const url = process.env.DATABASE_URL;
  if (!file || !url) {
    console.error("Usage: npm run migrate -- <file.sql>  (DATABASE_URL must be set in .env.local)");
    process.exit(1);
  }
  const sql = postgres(url, { prepare: false, ssl: "require", max: 1 });
  try {
    await sql.file(path.resolve(file));
    console.log(`applied ${file}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
