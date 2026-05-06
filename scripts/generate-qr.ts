import { mkdir } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";

async function main() {
  const url = process.env.SITE_URL;
  if (!url) {
    console.error(
      "Set SITE_URL=https://your-domain before running. Example: SITE_URL=https://example.com npm run qr"
    );
    process.exit(1);
  }

  const outDir = path.resolve("public");
  await mkdir(outDir, { recursive: true });

  const png = path.join(outDir, "qr.png");
  const svg = path.join(outDir, "qr.svg");

  await QRCode.toFile(png, url, { width: 1024, margin: 2 });
  await QRCode.toFile(svg, url, { type: "svg", margin: 2 });

  console.log(`Wrote QR for ${url}`);
  console.log(`  ${png}`);
  console.log(`  ${svg}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
