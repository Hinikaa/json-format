"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const indexPath = path.join(__dirname, "index.html");
const html = fs.readFileSync(indexPath, "utf8");

// Extract <script id="json-core"> directly from index.html so tests verify the exact shipped logic.
const coreMatch = html.match(/<script id="json-core">([\s\S]*?)<\/script>/);
assert.ok(coreMatch, "index.html must contain <script id=\"json-core\">");

const sandbox = {
  TextEncoder,
  console,
  globalThis: null
};
sandbox.globalThis = sandbox;
vm.runInNewContext(coreMatch[1], sandbox, { filename: "index.html#json-core" });
const Core = sandbox.JsonCore;
assert.ok(Core, "JsonCore must be attached to globalThis");

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

console.log("json-format test suite\n");

// 1. Offline / zero-dependency check
test("index.html has no external CDN script or stylesheet links", () => {
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(html, /@import\s+url\(/i);
});

// 2. Formatting & Minification
test("formatJson formats with 2 spaces, 4 spaces, and tabs", () => {
  const input = '{"b":1,"a":{"c":[1,2]}}';
  assert.equal(Core.formatJson(input, 2), '{\n  "b": 1,\n  "a": {\n    "c": [\n      1,\n      2\n    ]\n  }\n}');
  assert.equal(Core.formatJson(input, 4), '{\n    "b": 1,\n    "a": {\n        "c": [\n            1,\n            2\n        ]\n    }\n}');
  assert.equal(Core.formatJson(input, "tab"), '{\n\t"b": 1,\n\t"a": {\n\t\t"c": [\n\t\t\t1,\n\t\t\t2\n\t\t]\n\t}\n}');
  assert.equal(Core.formatJson(input, "\t"), '{\n\t"b": 1,\n\t"a": {\n\t\t"c": [\n\t\t\t1,\n\t\t\t2\n\t\t]\n\t}\n}');
});

test("minifyJson strips all insignficant whitespace", () => {
  const pretty = '{\n  "name": "hina",\n  "tags": [ 1, 2, 3 ]\n}';
  assert.equal(Core.minifyJson(pretty), '{"name":"hina","tags":[1,2,3]}');
});

test("formatJson and minifyJson handle primitives and empty containers", () => {
  assert.equal(Core.formatJson("{}", 2), "{}");
  assert.equal(Core.formatJson("[]", 2), "[]");
  assert.equal(Core.formatJson("null", 2), "null");
  assert.equal(Core.minifyJson("  true "), "true");
  assert.throws(() => Core.formatJson("{bad}", 2));
});

// 3. Recursive Key Sorting
test("sortKeysDeep sorts nested object keys alphabetically without mutating input", () => {
  const original = {
    z: 1,
    a: { d: 4, b: 2, c: [{ y: 1, x: 2 }] },
    m: [3, 1, 2]
  };
  const snapshot = JSON.stringify(original);
  const sorted = Core.sortKeysDeep(original);

  assert.equal(JSON.stringify(original), snapshot);
  assert.deepEqual(JSON.parse(JSON.stringify(Object.keys(sorted))), ["a", "m", "z"]);
  assert.deepEqual(JSON.parse(JSON.stringify(Object.keys(sorted.a))), ["b", "c", "d"]);
  assert.deepEqual(JSON.parse(JSON.stringify(Object.keys(sorted.a.c[0]))), ["x", "y"]);
  assert.deepEqual(JSON.parse(JSON.stringify(sorted.m)), [3, 1, 2]); // array order preserved
});

test("formatSortedJson outputs deterministically sorted formatted JSON", () => {
  const raw = '{"z":true,"a":{"c":3,"b":2}}';
  assert.equal(
    Core.formatSortedJson(raw, 2),
    '{\n  "a": {\n    "b": 2,\n    "c": 3\n  },\n  "z": true\n}'
  );
});

// 4. JSONPath / Query Filtering
test("queryJsonPath resolves $.user.roles[0] and unprefixed user.name on sample JSON", () => {
  const sample = JSON.parse(Core.getSampleJson());

  const r1 = Core.queryJsonPath(sample, "$.user.roles[0]");
  assert.equal(r1.ok, true);
  assert.equal(r1.found, true);
  assert.equal(r1.value, "maintainer");
  assert.equal(r1.matches[0].path, "$.user.roles[0]");

  const r2 = Core.queryJsonPath(sample, "user.name");
  assert.equal(r2.ok, true);
  assert.equal(r2.found, true);
  assert.equal(r2.value, "hina");
  assert.equal(r2.matches[0].path, "$.user.name");
});

test("queryJsonPath supports root $, wildcards [*], negative indices, and quoted bracket keys", () => {
  const data = {
    "weird.key": { val: 42 },
    items: [{ id: 10 }, { id: 20 }, { id: 30 }]
  };

  assert.deepEqual(JSON.parse(JSON.stringify(Core.queryJsonPath(data, "$").value)), data);
  assert.equal(Core.queryJsonPath(data, "$['weird.key'].val").value, 42);
  assert.equal(Core.queryJsonPath(data, '$["weird.key"].val').value, 42);
  assert.equal(Core.queryJsonPath(data, "items[-1].id").value, 30);

  const wild = Core.queryJsonPath(data, "$.items[*].id");
  assert.equal(wild.ok, true);
  assert.equal(wild.found, true);
  assert.equal(wild.isWildcard, true);
  assert.deepEqual(JSON.parse(JSON.stringify(wild.value)), [10, 20, 30]);
  assert.deepEqual(JSON.parse(JSON.stringify(wild.matches.map((m) => m.path))), ["$.items[0].id", "$.items[1].id", "$.items[2].id"]);
});

test("queryJsonPath reports missing paths and invalid path syntax cleanly", () => {
  const sample = JSON.parse(Core.getSampleJson());

  const missing = Core.queryJsonPath(sample, "$.user.missing.deep");
  assert.equal(missing.ok, true);
  assert.equal(missing.found, false);

  const oob = Core.queryJsonPath(sample, "$.user.roles[99]");
  assert.equal(oob.ok, true);
  assert.equal(oob.found, false);

  const badSyntax = Core.queryJsonPath(sample, "$.user[unclosed");
  assert.equal(badSyntax.ok, false);
  assert.ok(badSyntax.error);
});

// 5. Tree HTML & Stats Calculation
test("computeStats accurately computes bytes, savings, keys, depth, nodes, and type counts", () => {
  const raw = '{\n  "a": {\n    "b": [1, true, null, "hi"]\n  }\n}';
  const parsed = JSON.parse(raw);
  const stats = Core.computeStats(raw, parsed);

  assert.equal(stats.rawBytes, Buffer.byteLength(raw, "utf8"));
  assert.equal(stats.minifiedBytes, Buffer.byteLength(JSON.stringify(parsed), "utf8"));
  assert.equal(stats.savingsBytes, stats.rawBytes - stats.minifiedBytes);
  assert.ok(stats.savingsPercent > 0);
  assert.equal(stats.keys, 2); // "a", "b"
  assert.equal(stats.depth, 3); // root obj (1) -> a obj (2) -> b arr (3)
  assert.equal(stats.nodes, 7); // root + a + b + 4 primitives
  assert.deepEqual(JSON.parse(JSON.stringify(stats.types)), {
    objects: 2,
    arrays: 1,
    strings: 1,
    numbers: 1,
    booleans: 1,
    nulls: 1
  });
});

test("computeStats measures multi-byte UTF-8 characters properly", () => {
  const raw = '{"emoji":"✨🚀"}';
  const stats = Core.computeStats(raw, JSON.parse(raw));
  assert.equal(stats.rawBytes, Buffer.byteLength(raw, "utf8"));
  assert.ok(stats.rawBytes > raw.length);
  assert.equal(stats.depth, 1);
  assert.equal(stats.keys, 1);
});

test("renderTreeHtml renders type badges, paths, and escapes HTML", () => {
  const data = { "<script>": "<b>xss</b>", ok: true, n: 7, empty: null, arr: [1] };
  const out = Core.renderTreeHtml(data, "$", 0, 3);

  assert.match(out, /b-obj">OBJ</);
  assert.match(out, /b-arr">ARR</);
  assert.match(out, /b-str">STR</);
  assert.match(out, /b-num">NUM</);
  assert.match(out, /b-bool">BOOL</);
  assert.match(out, /b-null">NULL</);
  assert.match(out, /data-path="\$\.arr\[0\]"/);
  assert.doesNotMatch(out, /<script>/);
  assert.doesNotMatch(out, /<b>xss<\/b>/);
  assert.match(out, /&lt;script&gt;/);
  assert.match(out, /&lt;b&gt;xss&lt;\/b&gt;/);
});

// 6. Exact line:column Syntax Error Diagnostics
test("diagnoseJsonError locates exact line and column for trailing comma", () => {
  const bad = '{\n  "a": 1,\n  "b": 2,\n}';
  const diag = Core.diagnoseJsonError(bad);
  assert.equal(diag.line, 3);
  assert.equal(diag.column, 9);
  assert.match(diag.message, /Trailing comma/i);
  assert.match(diag.snippet, /\^/);
});

test("diagnoseJsonError locates exact line and column for missing colon & single quotes", () => {
  const missingColon = '{\n  "a" 1\n}';
  const d1 = Core.diagnoseJsonError(missingColon);
  assert.equal(d1.line, 2);
  assert.equal(d1.column, 7);
  assert.match(d1.message, /Expected ':'/);

  const singleQuote = "{\n  'a': 1\n}";
  const d2 = Core.diagnoseJsonError(singleQuote);
  assert.equal(d2.line, 2);
  assert.equal(d2.column, 3);
  assert.match(d2.message, /double quotes/i);
});

test("diagnoseJsonError locates exact line and column for array errors, numbers, strings, and trailing tokens", () => {
  const arrTrailing = '[\n  1,\n  2,\n]';
  const dArr = Core.diagnoseJsonError(arrTrailing);
  assert.equal(dArr.line, 3);
  assert.equal(dArr.column, 4);

  const badNum = '{\n  "x": 012\n}';
  const dNum = Core.diagnoseJsonError(badNum);
  assert.equal(dNum.line, 2);
  assert.equal(dNum.column, 9);
  assert.match(dNum.message, /Leading zero/i);

  const unclosedStr = '{\n  "x": "abc\n}';
  const dStr = Core.diagnoseJsonError(unclosedStr);
  assert.equal(dStr.line, 2);
  assert.equal(dStr.column, 12);

  const trailing = '{"a":1}\n\n extra';
  const dTrail = Core.diagnoseJsonError(trailing);
  assert.equal(dTrail.line, 3);
  assert.equal(dTrail.column, 2);

  const emptyDiag = Core.diagnoseJsonError("   ");
  assert.equal(emptyDiag.line, 1);
  assert.equal(emptyDiag.column, 1);
});

console.log(`\nAll ${passed} tests passed.`);
