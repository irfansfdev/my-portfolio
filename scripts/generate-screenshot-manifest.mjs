import { readdir, readFile, stat, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { imageSize } from "image-size";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screenshotsDirectory = path.join(root, "public", "Pictures");
const manifestPath = path.join(root, "src", "data", "project-screenshots.json");
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"]);
const largeImageThreshold = 1.5 * 1024 * 1024;

function projectSlugFromName(name) {
  const normalized = name.toLowerCase();
  if (normalized.includes("babul")) return "marketplace";
  if (normalized.includes("construction")) return "ai-construction-agent";
  if (normalized.startsWith("food ")) return "chickbite";
  if (normalized.startsWith("global ")) return "education";
  if (normalized.includes("hospital-management-system")) return "hospital";
  if (normalized.includes("irfan-php-domain")) return "php-store";
  if (normalized.startsWith("theaterreservation")) return "cinebook";
  if (normalized.startsWith("typing-speed-test")) return "typing-speed-test";
  return undefined;
}

async function main() {
  const entries = (await readdir(screenshotsDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
    .sort((left, right) => left.name.localeCompare(right.name));
  const manifest = {};

  for (const entry of entries) {
    const filePath = path.join(screenshotsDirectory, entry.name);
    const file = await readFile(filePath);
    const details = await stat(filePath);
    const slug = projectSlugFromName(entry.name);
    if (!slug) {
      throw new Error(`Could not map screenshot "${entry.name}" to a project. Add an explicit project alias.`);
    }

    const dimensions = imageSize(file);
    if (dimensions.width <= 0 || dimensions.height <= 0) {
      throw new Error(`Could not determine screenshot dimensions for "${entry.name}".`);
    }
    const device = dimensions.width / dimensions.height >= 1 ? "desktop" : "mobile";

    if (details.size > largeImageThreshold) {
      console.warn(`Large screenshot: public/Pictures/${entry.name} (${(details.size / (1024 * 1024)).toFixed(2)} MiB)`);
    }

    (manifest[slug] ??= []).push({
      src: `/Pictures/${encodeURIComponent(entry.name)}`,
      width: dimensions.width,
      height: dimensions.height,
      device,
    });
  }

  await mkdir(path.dirname(manifestPath), { recursive: true });
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`Generated screenshot manifest for ${entries.length} files.`);
}

main().catch((error) => {
  console.error("Screenshot manifest generation failed:", error);
  process.exitCode = 1;
});
