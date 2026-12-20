/*
    mdo-n2: Augmented N2 diagrams for multidisciplinary design optimization

    Copyright 2022-2026 Christopher A. Lupp

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

        http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

    Distribution A: This work has been cleared for public release, distribution
    unlimited, case number: AFRL-2026-2488.

    The views expressed are those of the authors and do not reflect the
    official guidance or position of the United States Government, the
    Department of Defense or of the United States Air Force.

    Statement from DoD: The Appearance of external hyperlinks does not
    constitute endorsement by the United States Department of Defense (DoD) of
    the linked websites, of the information, products, or services contained
    therein. The DoD does not exercise any editorial, security, or other
    control over the information you may find at these locations.
*/

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempRoot = await mkdtemp(join(tmpdir(), "mdo-n2-package-"));
const childEnv = {
  ...process.env,
  npm_config_dry_run: "false",
  npm_config_json: "false",
};

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, env: childEnv, stdio: "inherit" });
}

async function writeConsumer(directory) {
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "package.json"),
    `${JSON.stringify({ name: "mdo-n2-smoke-test", private: true, type: "module" }, null, 2)}\n`,
  );
  await writeFile(
    join(directory, "smoke.mjs"),
    `import assert from "node:assert/strict";
import { N2Data, N2Element, resolveStyle } from "mdo-n2";

const data = new N2Data();
const element = new N2Element("Aerodynamics", "aero", "explicit");
data.disciplines.push(element);

assert.equal(data.findElement("aero"), element);
assert.equal(resolveStyle().text.fontFamily, "Arial");
`,
  );
  await writeFile(
    join(directory, "smoke.cjs"),
    `const assert = require("node:assert/strict");
const { N2Data, N2Element } = require("mdo-n2");

const data = new N2Data();
const element = new N2Element("Aerodynamics", "aero", "explicit");
data.disciplines.push(element);

assert.equal(data.findElement("aero"), element);
`,
  );
  await writeFile(
    join(directory, "smoke.ts"),
    `import { N2Data, N2Element, resolveStyle } from "mdo-n2";
import type { N2StyleInput } from "mdo-n2";

const style: N2StyleInput = { text: { fontSize: 18 } };
const data = new N2Data();
data.style = style;
data.disciplines.push(new N2Element("Aerodynamics", "aero", "explicit"));
resolveStyle(style);
`,
  );
}

try {
  execFileSync(
    "npm",
    ["pack", "--silent", "--dry-run=false", "--json=false", "--pack-destination", tempRoot],
    { cwd: root, env: childEnv, stdio: "ignore" },
  );
  const tarballs = (await readdir(tempRoot)).filter((file) => file.endsWith(".tgz"));
  assert.equal(tarballs.length, 1, "npm pack did not create exactly one tarball");

  const tarball = join(tempRoot, tarballs[0]);
  const npmConsumer = join(tempRoot, "npm-consumer");
  await writeConsumer(npmConsumer);

  run("npm", ["install", "--no-audit", "--no-fund", tarball], npmConsumer);
  run(process.execPath, ["smoke.mjs"], npmConsumer);
  run(process.execPath, ["smoke.cjs"], npmConsumer);
  run(
    process.execPath,
    [
      join(root, "node_modules", "typescript", "bin", "tsc"),
      "--noEmit",
      "--strict",
      "--skipLibCheck",
      "false",
      "--target",
      "ES2020",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      "smoke.ts",
    ],
    npmConsumer,
  );

  const bunVersion = spawnSync("bun", ["--version"], { encoding: "utf8" });
  if (bunVersion.status === 0) {
    const bunConsumer = join(tempRoot, "bun-consumer");
    await writeConsumer(bunConsumer);
    run("bun", ["add", tarball], bunConsumer);
    run("bun", ["smoke.mjs"], bunConsumer);
    run("bun", ["smoke.cjs"], bunConsumer);
  } else {
    console.warn("Bun is not installed; skipped the Bun consumer smoke test.");
  }

  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const bunResult = bunVersion.status === 0 ? " and Bun" : "; Bun unavailable";
  console.log(`Verified ${manifest.name}@${manifest.version} with npm, Node ESM/CJS, TypeScript${bunResult}.`);
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
