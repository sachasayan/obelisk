import { cp, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';

// Stage a fresh copy so retired simulator bundles never leak into a new release.
await mkdir('.wrangler', { recursive: true });
const staging = await mkdtemp('.wrangler/site-build-');
await cp('site', staging, { recursive: true });
// The Worker implements Netlify's external TTC rewrite.
await rm(staging + '/_redirects');
await rm('.wrangler/site', { recursive: true, force: true });
await rename(staging, '.wrangler/site');
