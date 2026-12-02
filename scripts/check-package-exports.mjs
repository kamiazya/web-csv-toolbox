// Fails when package.json points at a file the published package does not contain.
// Run after building: it lists what `npm pack` would publish and checks every
// path in `exports` (all conditions), `module` and `types` against that list.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const [packed] = JSON.parse(
  execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    encoding: "utf8",
  }),
);
const files = new Set(packed.files.map((file) => file.path));

const targets = [];
const collect = (value, key) => {
  if (typeof value === "string") {
    targets.push([key, value]);
  } else if (value !== null && typeof value === "object") {
    for (const [condition, child] of Object.entries(value)) {
      collect(child, `${key} > ${condition}`);
    }
  }
};
collect(pkg.exports, "exports");
for (const field of ["main", "module", "types"]) {
  if (pkg[field]) targets.push([field, pkg[field]]);
}

const missing = targets.filter(
  ([, target]) => !files.has(target.replace(/^\.\//, "")),
);
for (const [key, target] of missing) {
  console.error(`missing from package: ${target} (${key})`);
}
console.log(
  `checked ${targets.length} package.json targets, ${missing.length} missing`,
);
process.exit(missing.length === 0 ? 0 : 1);
