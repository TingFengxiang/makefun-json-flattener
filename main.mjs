// Fastest Nested JSON Flattener to Dotted CSV entry.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const NEEDS_QUOTE = /[",\n\r]/;

function escapeCell(text) {
  return NEEDS_QUOTE.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

function cellText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

function flattenRows(rows) {
  const columnSet = new Set();
  const flattened = new Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    const cells = new Map();
    const pending = [[rows[r], ""]];
    while (pending.length > 0) {
      const [value, path] = pending.pop();
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        const keys = Object.keys(value);
        for (let k = keys.length - 1; k >= 0; k--) {
          const key = keys[k];
          pending.push([value[key], path === "" ? key : path + "." + key]);
        }
      } else if (path !== "") {
        cells.set(path, cellText(value));
        columnSet.add(path);
      }
    }
    flattened[r] = cells;
  }
  return { columns: [...columnSet].sort(), flattened };
}

function toCsv(inputText) {
  const rows = JSON.parse(inputText);
  const { columns, flattened } = flattenRows(rows);
  const lines = new Array(flattened.length + 1);
  lines[0] = columns.map(escapeCell).join(",");
  for (let r = 0; r < flattened.length; r++) {
    const cells = flattened[r];
    const parts = new Array(columns.length);
    for (let c = 0; c < columns.length; c++) {
      const value = cells.get(columns[c]);
      parts[c] = value === undefined ? "" : escapeCell(value);
    }
    lines[r + 1] = parts.join(",");
  }
  return lines.join("\n") + "\n";
}

if (existsSync("/input")) {
  const names = readdirSync("/input").filter((name) => name.endsWith(".in")).sort();
  if (names.length > 0) {
    mkdirSync("/output", { recursive: true });
    for (const name of names) {
      const csv = toCsv(readFileSync("/input/" + name, "utf8"));
      writeFileSync("/output/" + name.slice(0, -3) + ".out", csv);
    }
  } else {
    process.stdout.write(toCsv(readFileSync(0, "utf8")));
  }
} else {
  process.stdout.write(toCsv(readFileSync(0, "utf8")));
}
