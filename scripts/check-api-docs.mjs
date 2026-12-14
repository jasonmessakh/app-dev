// Run from the project root. This is a source-shape check for this application,
// not a general TypeScript parser. Extend the supported forms with their docs.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";

const read = (file) => readFileSync(file, "utf8");
const methods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);

function* sourceFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = posix.join(directory, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(file);
    else if (/\.[cm]?[jt]sx?$/.test(entry.name)) yield file;
  }
}

function checkNames(actual, expected, label) {
  assert.deepEqual([...actual].sort(), [...expected].sort(), label);
}

function routePath(file) {
  const segments = posix.dirname(file).slice("src/app".length).split("/").filter(Boolean);
  const publicParts = [];
  for (const segment of segments) {
    if (/^\([\w-]+\)$/.test(segment)) continue;
    if (/^[a-zA-Z0-9-][\w-]*$/.test(segment)) publicParts.push(segment);
    else if (/^\[\w+\]$/.test(segment)) publicParts.push(`{${segment.slice(1, -1)}}`);
    else throw new Error(`${file}: extend routePath for segment ${segment}`);
  }
  return "/" + publicParts.join("/");
}

function csvColumns(source, file) {
  const headers = [...source.matchAll(/\bconst\s+head\s*=\s*(\[[^\]]*\])\s*;/g)];
  assert.equal(headers.length, 1, `${file}: expected one literal CSV header named head`);
  const columns = JSON.parse(headers[0][1].replace(/,\s*\]$/, "]"));
  assert(Array.isArray(columns) && columns.length && columns.every(c => typeof c === "string"),
    `${file}: unsupported CSV header declaration`);
  return columns;
}

function handlerMethods(source, file) {
  const names = [];
  // Every top-level export in the shipped handlers begins on its own line.
  for (const line of source.split(/\r?\n/)) {
    if (!/^\s*export\b/.test(line)) continue;
    if (/^\s*export const dynamic\s*=\s*["']force-dynamic["'];?\s*$/.test(line)) continue;
    const name = line.match(/^\s*export\s+(?:async\s+)?function\s+(\w+)\s*\(/)?.[1];
    assert(methods.has(name), `${file}: unsupported route export: ${line}`);
    names.push(name.toLowerCase());
  }
  assert(names.length, `${file}: missing HTTP method`);
  return names;
}

function actionNames(source, file) {
  const trimmed = source.replace(/^\uFEFF/, "").trimStart();
  if (!/["']use server["']/.test(trimmed)) return null;
  assert(/^(?:"use server"|'use server');?\s*(?:\r?\n|$)/.test(trimmed),
    `${file}: inspect inline action or new directive style`);
  const names = [];
  for (const line of source.split(/\r?\n/)) {
    if (!/^\s*export\b/.test(line)) continue;
    const name = line.match(/^\s*export\s+async\s+function\s+(\w+)\s*\(/)?.[1];
    assert(name, `${file}: unsupported server-action export: ${line}`);
    names.push(name);
  }
  assert(names.length, `${file}: no exported server actions`);
  return names;
}

function documentedActions(markdown) {
  const files = new Map();
  let current;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      const file = line.match(/^## `(src\/[^\x60]+)`\s*$/)?.[1];
      assert(file && !files.has(file), `Invalid or duplicate action section: ${line}`);
      current = [];
      files.set(file, current);
    } else if (line.startsWith("| `")) {
      const name = line.match(/^\| `(\w+)` · \d+ \|/)?.[1];
      assert(current && name, `Invalid action row: ${line}`);
      current.push(name);
    }
  }
  return files;
}

function main() {
  const { paths } = JSON.parse(read("docs/api/openapi.json"));
  const actions = documentedActions(read("docs/api/server-actions.md"));
  const routeFiles = new Set();
  const actionFiles = new Set();
  let methodCount = 0;
  let actionCount = 0;
  for (const file of sourceFiles("src")) {
    const source = read(file);
    if (file.startsWith("src/app/") && /^route\.[cm]?[jt]sx?$/.test(posix.basename(file))) {
      const path = routePath(file);
      assert(!routeFiles.has(path), `Duplicate route: ${path}`);
      routeFiles.add(path);
      assert(paths[path], `Missing OpenAPI path: ${path}`);
      const names = handlerMethods(source, file);
      checkNames(names, Object.keys(paths[path]), `${path}: HTTP methods differ`);
      const columns = csvColumns(source, file);
      for (const name of names) {
        const op = paths[path][name];
        assert.equal(op["x-source"], file, `${path}: x-source differs`);
        assert.deepEqual(op["x-csv-columns"], columns, `${path}: CSV columns differ`);
      }
      methodCount += names.length;
    }
    const names = actionNames(source, file);
    if (names) {
      assert(actions.has(file), `${file}: missing action section`);
      checkNames(names, actions.get(file), `${file}: action names differ`);
      actionFiles.add(file);
      actionCount += names.length;
    }
  }
  checkNames(routeFiles, Object.keys(paths), "OpenAPI path set differs");
  checkNames(actionFiles, actions.keys(), "Server-action file set differs");
  console.log(`API docs match: ${routeFiles.size} paths, ${methodCount} methods, ${actionCount} actions in ${actionFiles.size} files.`);
}

try {
  main();
} catch (error) {
  console.error(`API docs check failed: ${error.message}`);
  process.exitCode = 1;
}
