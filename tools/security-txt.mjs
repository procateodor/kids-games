#!/usr/bin/env node
// Writes <outDir>/.well-known/security.txt (RFC 9116) for the app and the site (doc 13 Phase 20 §5.9).
//   SECURITY_CONTACT=mailto:…|https://… [SECURITY_POLICY_URL=https://…] node tools/security-txt.mjs <outDir>
// The contact is the product owner's decision and is not invented here: without SECURITY_CONTACT no file is written
// and the build says so (docs/launch-checklist.md lists it as blocking). Expires is set 180 days after the build,
// within the RFC's one-year limit, so a build older than that stops advertising a stale contact.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) { console.error('security-txt: output directory required'); process.exit(2); }
const contact = process.env.SECURITY_CONTACT;
if (!contact) { console.log('security-txt: SECURITY_CONTACT unset, no security.txt written (launch checklist)'); process.exit(0); }
if (!/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(contact)) { console.error('security-txt: SECURITY_CONTACT must be mailto: or https://'); process.exit(2); }
const policy = process.env.SECURITY_POLICY_URL;
if (policy && !/^https:\/\/\S+$/.test(policy)) { console.error('security-txt: SECURITY_POLICY_URL must be https://'); process.exit(2); }
const expires = new Date(Date.now() + 180 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
const lines = [`Contact: ${contact}`, `Expires: ${expires}`, 'Preferred-Languages: ro, en', ...(policy ? [`Policy: ${policy}`] : [])];
mkdirSync(join(out, '.well-known'), { recursive: true });
writeFileSync(join(out, '.well-known', 'security.txt'), lines.join('\n') + '\n');
console.log(`security-txt: ${join(out, '.well-known', 'security.txt')}`);
