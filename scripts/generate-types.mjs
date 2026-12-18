#!/usr/bin/env node
// Generates TypeScript types from the backend OpenAPI spec using openapi-typescript.
// Usage:
//   node scripts/generate-types.mjs            # fetch latest spec and regenerate
//   node scripts/generate-types.mjs --check    # verify generated types are up-to-date (CI)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const SPEC_URL = process.env.OPENAPI_SPEC_URL || 'http://localhost:8000/openapi.json';
const SPEC_PATH = resolve(root, 'openapi.json');
const OUTPUT_PATH = resolve(root, 'src/types/api.generated.ts');

const checkMode = process.argv.includes('--check');

async function fetchSpec() {
  const res = await fetch(SPEC_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch OpenAPI spec from ${SPEC_URL}: ${res.status} ${res.statusText}`);
  }
  const spec = await res.text();
  writeFileSync(SPEC_PATH, spec, 'utf8');
  return spec;
}

function generateTypes() {
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  execFileSync(
    'npx',
    ['openapi-typescript', SPEC_PATH, '-o', OUTPUT_PATH],
    { cwd: root, stdio: 'inherit' }
  );
}

async function main() {
  if (checkMode) {
    // In CI, regenerate from the committed spec and fail if the output differs.
    if (!existsSync(SPEC_PATH)) {
      throw new Error(`OpenAPI spec not found at ${SPEC_PATH}. Run "npm run generate:types" first.`);
    }
    const before = existsSync(OUTPUT_PATH) ? readFileSync(OUTPUT_PATH, 'utf8') : '';
    generateTypes();
    const after = readFileSync(OUTPUT_PATH, 'utf8');
    if (before !== after) {
      console.error('Generated API types are out of date. Run "npm run generate:types" and commit the result.');
      process.exit(1);
    }
    console.log('Generated API types are up to date.');
    return;
  }

  await fetchSpec();
  generateTypes();
  console.log(`Generated ${OUTPUT_PATH} from ${SPEC_URL}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
