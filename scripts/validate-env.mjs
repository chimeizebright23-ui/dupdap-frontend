#!/usr/bin/env node
/**
 * Validates that required environment variables are set.
 *
 * See `.env.local.example` for the full list of variables, grouped by
 * purpose (API, Auth, Analytics, Feature Flags), with `# REQUIRED` and
 * `# OPTIONAL (default: ...)` annotations and links to relevant docs.
 *
 * Usage: node scripts/validate-env.mjs
 */

const REQUIRED_VARS = [
  // API
  'NEXT_PUBLIC_API_URL',
  // Auth
  'NEXTAUTH_URL',
  'NEXTAUTH_SECRET',
];

const missing = REQUIRED_VARS.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(
    `Missing required environment variables:\n${missing
      .map((name) => `  - ${name}`)
      .join('\n')}\n\nCopy .env.local.example to .env.local and fill in the required values.`
  );
  process.exit(1);
}

console.log('All required environment variables are set.');
