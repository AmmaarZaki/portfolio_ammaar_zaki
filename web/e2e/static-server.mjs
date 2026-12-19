// Serves the prerendered build the way Azure Static Web Apps will, driven by the real
// staticwebapp.config.json: globalHeaders, route headers (first match wins), the 404
// rewrite and trailingSlash "never". Used instead of `swa start`, whose emulator (v2.1.0)
// applies the 404 rewrite only to the first request and redirects /x to /x/ (see README).
//
// Usage: node e2e/static-server.mjs <root> <port>
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist/portfolio/browser');
const port = Number(process.argv[3] ?? 4280);
const config = JSON.parse(readFileSync(join(root, 'staticwebapp.config.json'), 'utf8'));

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json',
};

/** SWA route globs: `*` is a wildcard, `{a,b}` is a choice. */
function routePattern(route) {
  const source = route
    .replace(/[.+?^$()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\{([^}]+)\}/g, (_, choices) => `(${choices.split(',').join('|')})`);
  return new RegExp(`^${source}$`);
}

const routes = (config.routes ?? []).map((r) => ({ ...r, pattern: routePattern(r.route) }));

function fileFor(urlPath) {
  const candidates =
    urlPath === '/' ? ['index.html'] : [urlPath, `${urlPath}/index.html`, `${urlPath}.html`];
  for (const candidate of candidates) {
    const file = normalize(join(root, candidate));
    if (!file.startsWith(root + sep) && file !== root) continue;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return undefined;
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let urlPath;
  try {
    urlPath = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }

  if (config.trailingSlash === 'never' && urlPath !== '/' && urlPath.endsWith('/')) {
    res.writeHead(301, { Location: url.pathname.replace(/\/+$/, '') + url.search }).end();
    return;
  }

  let status = 200;
  let file = fileFor(urlPath);
  const notFound = config.responseOverrides?.['404'];
  if (!file && notFound) {
    status = notFound.statusCode ?? 404;
    file = fileFor(notFound.rewrite);
  }

  const headers = { ...config.globalHeaders };
  Object.assign(headers, routes.find((r) => r.pattern.test(urlPath))?.headers);
  if (!file) {
    res.writeHead(404, headers).end('Not found');
    return;
  }
  headers['Content-Type'] = contentTypes[extname(file)] ?? 'application/octet-stream';
  res.writeHead(status, headers);
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}).listen(port, 'localhost', () => {
  console.log(`Serving ${root} at http://localhost:${port}`);
});
