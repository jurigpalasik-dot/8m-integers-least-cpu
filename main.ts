// SPDX-License-Identifier: MIT
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

// The grader mounts the case's input read-only at /input (the only file there is
// <id>.in) and a fresh writable directory at /output. The process driver names those
// host directories with MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR; the container drivers
// leave them unset (they mount /input and /output literally). We honor the env vars
// first, then fall back to the literal container paths.
function inputPath(): string {
  const explicit = process.argv[2] ?? process.env.MAKEFUN_INPUT;
  if (explicit) return explicit;
  const dir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const files = readdirSync(dir).filter((f) => f.endsWith(".in"));
  if (files.length > 0) return `${dir}/${files[0]}`;
  const any = readdirSync(dir);
  if (any.length > 0) return `${dir}/${any[0]}`;
  throw new Error("no input file found");
}

// Derive the output path: <id>.out in the grader's output directory. The case id is
// the input file's name without its .in suffix (e.g. ex6-practice.in -> ex6-practice.out).
function outputPath(inp: string): string {
  const base = inp.split("/").pop()!.replace(/\.in$/, "");
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  return `${dir}/${base}.out`;
}

// Parse every whitespace-separated integer in one tight pass over the raw
// bytes. Whitespace is space, tab, LF, CR (CRLF line ends), vertical tab and
// form feed. Each integer: optional '-', then digits (no leading zeros, no -0).
// Count, sum, min and max all accumulate here; the sum fits a JS number
// (at most 8e6 * 1e9 = 8e15 < 2^53), so plain + is exact.
function solve(buf: Buffer): [number, number, number, number] {
  const n = buf.length;
  let count = 0;
  let sum = 0;
  let min = 0;
  let max = 0;
  let i = 0;
  let first = true;
  while (i < n) {
    const c = buf[i];
    // Skip whitespace (space, tab, LF, CR, VT, FF).
    if (c === 32 || c === 9 || c === 10 || c === 13 || c === 11 || c === 12) {
      i++;
      continue;
    }
    let sign = 1;
    if (c === 45) {
      sign = -1;
      i++;
    }
    let val = 0;
    // Accumulate digits.
    while (i < n) {
      const d = buf[i] - 48;
      if (d < 0 || d > 9) break;
      val = val * 10 + d;
      i++;
    }
    const num = sign * val;
    sum += num;
    count++;
    if (first) {
      min = num;
      max = num;
      first = false;
    } else {
      if (num < min) min = num;
      else if (num > max) max = num;
    }
  }
  return [count, sum, min, max];
}

const buf = readFileSync(inputPath());
const [count, sum, min, max] = solve(buf);
writeFileSync(outputPath(inputPath()), `${count}\n${sum}\n${min}\n${max}\n`);
