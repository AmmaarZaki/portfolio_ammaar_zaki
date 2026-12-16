// Writes a hash-based script CSP <meta> into every prerendered HTML page (spec §3.1).
//
// Angular's `security.autoCsp` would do this, but Angular 21 refuses it alongside SSR or
// prerendering ("Cannot set both SSR and auto-CSP at the same time"). The response header
// CSP in staticwebapp.config.json deliberately has no script-src; this <meta> adds it, and
// browsers enforce both. Inline scripts (hydration's event-replay contract) are allowed by
// their SHA-256 hash; the app's own bundles by 'self'.
//
// Runs after `ng build` as the `postbuild` npm script. Usage: node scripts/add-script-csp.mjs [dir]
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? 'dist/portfolio/browser';
const executableTypes = new Set(['', 'text/javascript', 'application/javascript', 'module']);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

function scriptPolicy(html) {
  const hashes = new Set();
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attributes)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1]?.toLowerCase() ?? '';
    if (!executableTypes.has(type)) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return ["script-src 'self'", ...hashes].join(' ');
}

for (const file of htmlFiles(root)) {
  const html = readFileSync(file, 'utf8');
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  const meta = `<meta http-equiv="Content-Security-Policy" content="${scriptPolicy(html)}">`;
  const withMeta = html.replace(
    /<meta charset="?utf-8"?\s*\/?>/i,
    (charset) => `${charset}${meta}`,
  );
  if (withMeta === html) throw new Error(`No <meta charset> to put the CSP after in ${file}`);
  writeFileSync(file, withMeta);
  console.log(`Script CSP added to ${file}`);
}
