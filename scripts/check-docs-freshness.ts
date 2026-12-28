#!/usr/bin/env bun
// Check that docs carrying last_reviewed front-matter are still within their
// review interval. Exits 1 when a page is past its review deadline, so the
// weekly workflow fails until the page is reviewed (or its last_reviewed date
// is refreshed after a real review).
//
// Front-matter format (at the very top of the .md file):
//   ---
//   last_reviewed: 2026-12-28
//   review_interval_days: 90
//   ---
// review_interval_days defaults to 180 when omitted. Only pages that carry
// last_reviewed are checked; other pages are ignored.
//
// Usage: bun run docs:freshness
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const root = join(import.meta.dir, "..");
const docsRoot = join(root, "docs");
const DEFAULT_INTERVAL_DAYS = 180;
const WARN_WITHIN_DAYS = 14;

const today = new Date();
today.setHours(0, 0, 0, 0);

function parseDate(value: string): Date | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseFrontMatter(text: string): Record<string, string> | null {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;
  const out: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.+?)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && entry.name.endsWith(".md")) yield path;
  }
}

const overdue: string[] = [];
const dueSoon: string[] = [];
const ok: string[] = [];
const errors: string[] = [];
let checked = 0;

for await (const path of walk(docsRoot)) {
  const text = await readFile(path, "utf8");
  const fm = parseFrontMatter(text);
  if (!fm) continue;
  const rel = relative(root, path);
  const hasReviewed = "last_reviewed" in fm;
  const hasInterval = "review_interval_days" in fm;
  if (!hasReviewed && !hasInterval) continue;
  checked += 1;
  if (!hasReviewed) {
    errors.push(`${rel}: review_interval_days is set but last_reviewed is missing`);
    continue;
  }
  const reviewed = parseDate(fm.last_reviewed);
  if (!reviewed) {
    errors.push(`${rel}: last_reviewed is not a YYYY-MM-DD date (${fm.last_reviewed})`);
    continue;
  }
  const interval = hasInterval ? Number(fm.review_interval_days) : DEFAULT_INTERVAL_DAYS;
  if (!Number.isInteger(interval) || interval <= 0) {
    errors.push(`${rel}: review_interval_days is not a positive integer (${fm.review_interval_days})`);
    continue;
  }
  const due = new Date(reviewed);
  due.setDate(due.getDate() + interval);
  const daysLeft = Math.floor((due.getTime() - today.getTime()) / 86_400_000);
  const line = `${rel}: reviewed ${fm.last_reviewed}, due ${due.toLocaleDateString("sv-SE")} (${daysLeft >= 0 ? `${daysLeft} days left` : `${-daysLeft} days overdue`})`;
  if (daysLeft < 0) overdue.push(line);
  else if (daysLeft <= WARN_WITHIN_DAYS) dueSoon.push(line);
  else ok.push(line);
}

for (const line of ok) console.log(`  ok: ${line}`);
for (const line of dueSoon) console.log(`  due soon: ${line}`);
for (const line of overdue) console.log(`  OVERDUE: ${line}`);
for (const line of errors) console.log(`  ERROR: ${line}`);
console.log(`checked ${checked} pages with last_reviewed (${ok.length} ok, ${dueSoon.length} due soon, ${overdue.length} overdue, ${errors.length} errors)`);

if (overdue.length || errors.length) {
  console.log("docs freshness check failed: review the pages above, then update their last_reviewed date.");
  process.exit(1);
}
