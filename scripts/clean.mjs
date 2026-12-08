import { rmSync } from "node:fs";

for (const dir of ["dist", "miniprogram_dist"]) {
  rmSync(dir, { recursive: true, force: true });
}
