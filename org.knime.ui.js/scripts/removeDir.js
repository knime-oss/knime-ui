import { rm } from "node:fs/promises";

const dir = process.argv[2];

if (!dir) {
  throw new Error("Usage: node removeDir.js <path>");
}

try {
  await rm(dir, {
    recursive: true,
    force: true,
  });
} catch (err) {
  throw new Error("Failed to remove directory", { cause: err });
}
