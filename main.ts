// Entry checker for the make.fun Boost X bounty of 15 December 2026.
// Reads POSTS.json beside this file, validates the list of X post URLs,
// prints the accepted posts, and exits 0. Any problem exits 1.
// Node 22+, standard library only, no network access.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const manifestPath = join(here, "POSTS.json");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(manifestPath, "utf8");
} catch {
  fail("POSTS.json could not be read");
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof data !== "object" || data === null || !("posts" in data)) {
  fail('POSTS.json must be an object with a "posts" field');
}

const posts = (data as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must hold between 1 and 4 entries, found ${posts.length}`);
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;
let owner: string | null = null;
let ownerLower: string | null = null;
const seenIds = new Set<string>();
const accepted: string[] = [];

for (const entry of posts) {
  if (typeof entry !== "string") {
    fail("every post entry must be a string URL");
  }
  const match = pattern.exec(entry);
  if (match === null) {
    fail(`not an X post URL of the expected shape: ${entry}`);
  }
  const [, handle, id] = match;
  // X handles are case-insensitive, so @Yanethbal and @yanethbal are the
  // same account; require one consistent casing instead of misreporting
  // a casing difference as a second account.
  if (owner === null || ownerLower === null) {
    owner = handle;
    ownerLower = handle.toLowerCase();
  } else if (handle.toLowerCase() !== ownerLower) {
    fail(`posts belong to more than one account: @${owner} and @${handle}`);
  } else if (handle !== owner) {
    fail(
      `inconsistent handle casing for the same account: @${owner} and @${handle}; use @${owner} in every URL`,
    );
  }
  if (seenIds.has(id)) {
    fail(`duplicate post id: ${id}`);
  }
  seenIds.add(id);
  accepted.push(entry);
}

console.log(`${accepted.length} post(s) by @${owner}:`);
for (const url of accepted) {
  console.log(`- ${url}`);
}
process.exit(0);
