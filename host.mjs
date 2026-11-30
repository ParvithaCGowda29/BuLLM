// BuLLM hosted bundle: one static site with BAM at the root, Masters under /masters and Admin under /admin.
//   node host.mjs          build all three apps, assemble hosted/ and serve it on http://localhost:8080
//   node host.mjs build    stop after assembling hosted/ (upload that folder to any static host)
//   node host.mjs serve    serve an existing hosted/ without rebuilding
// No dependencies: Node 18+ is enough.
import { spawnSync } from 'node:child_process'
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
// [folder, mount point on the hosted site] - BAM owns the root.
const apps = [['BAM_UI', ''], ['BuLLMind_Masters', 'masters'], ['Admin', 'admin']]

function build() {
  for (const [dir] of apps) {
    console.log(`\n=== Building ${dir} ===`)
    const r = spawnSync(npm, ['run', 'build'], { cwd: join(root, dir), stdio: 'inherit', shell: false })
    if (r.status !== 0) { console.error(`${dir} build failed`); process.exit(1) }
  }
  const out = join(root, 'hosted')
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const [dir, sub] of apps) cpSync(join(root, dir, 'dist'), sub ? join(out, sub) : out, { recursive: true })
  // Netlify-style fallbacks: each app's client routes return its own index.html.
  writeFileSync(join(out, '_redirects'), '/masters/* /masters/index.html 200\n/admin/* /admin/index.html 200\n/* /index.html 200\n')
  console.log('\nhosted/ is ready: BAM at /, Masters at /masters, Admin at /admin.')
  console.log('Upload the hosted folder to any static host (Netlify drop, Vercel, company server).')
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.webp': 'image/webp', '.mp4': 'video/mp4', '.txt': 'text/plain', '.map': 'application/json' }

function serve() {
  const out = join(root, 'hosted')
  if (!existsSync(join(out, 'index.html'))) { console.error('hosted/ is missing - run: node host.mjs build'); process.exit(1) }
  const port = Number(process.env.PORT || 8080)
  createServer(async (req, res) => {
    try {
      const p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      // Folder mounts need a trailing slash, or the apps' relative asset URLs break.
      if (p === '/masters' || p === '/admin') { res.writeHead(301, { Location: p + '/' }); return res.end() }
      let file = normalize(join(out, p))
      if (!file.startsWith(normalize(out + sep))) { res.writeHead(403); return res.end() }
      if (!existsSync(file) || !statSync(file).isFile()) {
        // Client-side routes fall back to the owning app's index.html.
        file = join(out, p === '/masters' || p.startsWith('/masters/') ? 'masters/index.html' : p === '/admin' || p.startsWith('/admin/') ? 'admin/index.html' : 'index.html')
      }
      const body = await readFile(file)
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' })
      res.end(body)
    } catch { res.writeHead(404); res.end('Not found') }
  }).listen(port, () => console.log(`BuLLM hosted build at http://localhost:${port}  (BAM /, Masters /masters, Admin /admin)`))
}

const cmd = process.argv[2] || 'all'
if (cmd === 'build') build()
else if (cmd === 'serve') serve()
else { build(); serve() }
