// Next 16 static export ghi segment prefetch vào thư mục lồng
// (out/pro/__next.pro/__PAGE__.txt) nhưng client lại xin tên phẳng
// (out/pro/__next.pro.__PAGE__.txt) → 404 trên host tĩnh. Tạo thêm bản tên
// phẳng cạnh thư mục __next.* để prefetch dùng được.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve("out");
let made = 0;

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (!e.isDirectory()) continue;
    if (e.name.startsWith("__next.")) flatten(dir, p, e.name);
    else walk(p);
  }
}

function flatten(parent, segDir, prefix) {
  for (const e of fs.readdirSync(segDir, { withFileTypes: true })) {
    const p = path.join(segDir, e.name);
    const name = `${prefix}.${e.name}`;
    if (e.isDirectory()) flatten(parent, p, name);
    else {
      const target = path.join(parent, name);
      if (!fs.existsSync(target)) {
        fs.copyFileSync(p, target);
        made++;
      }
    }
  }
}

if (fs.existsSync(out)) walk(out);
console.log(`flatten-rsc: ${made} file`);
