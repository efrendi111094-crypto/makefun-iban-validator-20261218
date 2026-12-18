import { readFileSync, readdirSync, writeFileSync } from "node:fs";

// Byte value table: digits 0-9, letters (either case) 10-35, else -1.
const VAL = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) VAL[48 + i] = i;
for (let i = 0; i < 26; i++) {
  VAL[65 + i] = 10 + i;
  VAL[97 + i] = 10 + i;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;

// Output buffer, grown by doubling only if a test of short lines needs it.
let cap = Math.max(1 << 20, n);
let out = Buffer.allocUnsafe(cap);
let o = 0;
let i = 0;

while (i < n) {
  let pos = 0; // characters kept so far (spaces removed)
  let rem = 0; // running value of characters from position 4 on, mod 97
  let ok = 1;
  let c0 = 88; // 'X'
  let c1 = 88;
  let f0 = 0;
  let f1 = 0;
  let f2 = 0;
  let f3 = 0;

  while (i < n) {
    const c = buf[i++];
    if (c === 10) break; // LF ends the line
    if (c === 32) continue; // spaces are removed
    const v = VAL[c];
    if (pos === 0) {
      if (v < 10) {
        // Fewer than two leading letters: XX INVALID, skip the line.
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        pos = 1;
        break;
      }
      c0 = c & ~32;
      f0 = v;
      pos = 1;
      continue;
    }
    if (pos === 1) {
      if (v < 10) {
        c0 = 88;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        pos = 2;
        break;
      }
      c1 = c & ~32;
      f1 = v;
      pos = 2;
      continue;
    }
    if (pos === 2) {
      if (v < 0 || v > 9) {
        ok = 0;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        pos = 3;
        break;
      }
      f2 = v;
      pos = 3;
      continue;
    }
    if (pos === 3) {
      if (v < 0 || v > 9) {
        ok = 0;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        pos = 4;
        break;
      }
      f3 = v;
      pos = 4;
      continue;
    }
    pos++;
    if (v < 0 || pos > 34) {
      // Bad character, or already too long: answer is settled, skip line.
      ok = 0;
      const j = buf.indexOf(10, i);
      i = j < 0 ? n : j + 1;
      break;
    }
    // Rearranged number starts with position 4 onward; a letter counts
    // as two digits. Reduce mod 97 only once the value grows large:
    // with rem <= 1e12 before a step, rem * 100 + 35 stays far below
    // 2^53, so every intermediate integer is still exact in a double
    // and the wider threshold just means fewer modulo operations.
    rem = v < 10 ? rem * 10 + v : rem * 100 + v;
    if (rem > 1000000000000) rem %= 97;
  }

  if (pos < 2) {
    c0 = 88;
    c1 = 88;
  }
  let valid = 0;
  if (ok && pos >= 15 && pos <= 34) {
    rem %= 97;
    rem = (rem * 100 + f0) % 97;
    rem = (rem * 100 + f1) % 97;
    rem = (rem * 10 + f2) % 97;
    rem = (rem * 10 + f3) % 97;
    valid = rem === 1 ? 1 : 0;
  }

  if (o + 11 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
    cap *= 2;
  }
  out[o++] = c0;
  out[o++] = c1;
  out[o++] = 32;
  if (valid) {
    out[o++] = 86; // VALID
    out[o++] = 65;
    out[o++] = 76;
    out[o++] = 73;
    out[o++] = 68;
  } else {
    out[o++] = 73; // INVALID
    out[o++] = 78;
    out[o++] = 86;
    out[o++] = 65;
    out[o++] = 76;
    out[o++] = 73;
    out[o++] = 68;
  }
  out[o++] = 10;
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outDir + "/" + outName, out.subarray(0, o));
