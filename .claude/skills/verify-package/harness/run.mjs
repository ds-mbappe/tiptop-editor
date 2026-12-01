#!/usr/bin/env node
// Compare two tiptop-editor tarballs in a fresh consumer app (Vite + Tailwind v4 + HeroUI v3).
//
//   node run.mjs --work <dir> --a <baseline.tgz> --b <candidate.tgz>
//
// For each tarball: copy ./consumer into <work>/<a|b>, install, build, serve,
// run capture.mjs. Then print a report comparing exports, computed styles,
// screenshots and page errors. Exit code 1 when anything differs or fails.
import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, all) => (v.startsWith('--') ? [...acc, [v.slice(2), all[i + 1]]] : acc), []))
if (!args.work || !args.a || !args.b) {
  console.error('usage: node run.mjs --work <dir> --a <baseline.tgz> --b <candidate.tgz>')
  process.exit(2)
}

const sh = (cmd, cwd) => execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function prepareAndCapture(name, tarball, port) {
  const app = path.join(args.work, name)
  fs.rmSync(app, { recursive: true, force: true })
  fs.cpSync(path.join(here, 'consumer'), app, { recursive: true })
  fs.copyFileSync(path.join(here, 'capture.mjs'), path.join(app, 'capture.mjs'))
  const pkgPath = path.join(app, 'package.json')
  fs.writeFileSync(pkgPath, fs.readFileSync(pkgPath, 'utf8').replace('__TARBALL__', `file:${path.resolve(tarball)}`))

  console.error(`[${name}] installing ${path.basename(tarball)}…`)
  sh('npm install --no-audit --no-fund', app)
  console.error(`[${name}] building…`)
  sh('npm run build', app)
  const cssBytes = fs.readdirSync(path.join(app, 'node_modules/tiptop-editor/dist'))
    .filter((f) => /\.(css|js|cjs)$/.test(f))
    .map((f) => `${f} ${(fs.statSync(path.join(app, 'node_modules/tiptop-editor/dist', f)).size / 1024).toFixed(1)} KB`)

  const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: app, stdio: 'ignore' })
  try {
    for (let i = 0; i < 40; i++) {
      try { if ((await fetch(`http://localhost:${port}`)).ok) break } catch { /* not up yet */ }
      await wait(250)
    }
    console.error(`[${name}] capturing…`)
    sh(`node capture.mjs ${JSON.stringify(path.join(app, 'out'))} http://localhost:${port}`, app)
  } finally {
    server.kill()
  }
  return { out: path.join(app, 'out'), files: cssBytes }
}

const a = await prepareAndCapture('a', args.a, 4301)
const b = await prepareAndCapture('b', args.b, 4302)
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
let problems = 0
const report = []

report.push('## Files', `- A: ${a.files.join(', ')}`, `- B: ${b.files.join(', ')}`)

report.push('', '## Exports')
for (const entry of ['import', 'require']) {
  const ea = read(a.out, 'exports.json')[entry]
  const eb = read(b.out, 'exports.json')[entry]
  if (typeof eb === 'string') { problems++; report.push(`- ❌ B ${entry}: ${eb}`) }
  if (typeof ea === 'string') report.push(`- ⚠️ A ${entry}: ${ea}`)
  if (Array.isArray(ea) && Array.isArray(eb)) {
    const removed = ea.filter((x) => !eb.includes(x))
    const added = eb.filter((x) => !ea.includes(x))
    if (removed.length) problems++
    report.push(`- ${removed.length ? '❌' : '✅'} ${entry}: ${eb.length} exports${added.length ? `, added ${added.join(', ')}` : ''}${removed.length ? `, REMOVED ${removed.join(', ')}` : ''}`)
  } else if (Array.isArray(eb)) {
    report.push(`- ✅ B ${entry}: ${eb.length} exports`)
  }
}

report.push('', '## Computed styles')
const sa = read(a.out, 'styles.json')
const sb = read(b.out, 'styles.json')
for (const theme of ['light', 'dark']) {
  const diffs = []
  for (const sel of Object.keys({ ...sa[theme], ...sb[theme] })) {
    const x = sa[theme][sel]
    const y = sb[theme][sel]
    if (!x !== !y) { diffs.push(`${sel}: ${x ? 'present' : 'missing'} → ${y ? 'present' : 'missing'}`); continue }
    for (const p of Object.keys({ ...x, ...y })) if (x[p] !== y[p]) diffs.push(`${sel} ${p}: ${x[p]} → ${y[p]}`)
  }
  problems += diffs.length
  report.push(`- ${diffs.length ? '⚠️' : '✅'} ${theme}: ${diffs.length} differences`, ...diffs.map((d) => `  - ${d}`))
}

report.push('', '## Screenshots')
for (const f of fs.readdirSync(b.out).filter((f) => f.endsWith('.png')).sort()) {
  const pa = path.join(a.out, f)
  const same = fs.existsSync(pa) && Buffer.compare(fs.readFileSync(pa), fs.readFileSync(path.join(b.out, f))) === 0
  if (!same) problems++
  report.push(`- ${same ? '✅ identical' : '⚠️ DIFFERENT'} ${f}  (A: ${pa}, B: ${path.join(b.out, f)})`)
}

report.push('', '## Page errors')
for (const [label, dir] of [['A', a.out], ['B', b.out]]) {
  const errs = read(dir, 'errors.json')
  if (label === 'B') problems += errs.length
  report.push(`- ${label}: ${errs.length ? errs.join(' | ') : 'none'}`)
}

console.log(report.join('\n'))
console.log(`\n${problems ? `⚠️ ${problems} difference(s) or problem(s) to review` : '✅ No differences'}`)
process.exit(problems ? 1 : 0)
