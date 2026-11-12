// Copies the TypeScript source of tiptop-editor/schema (src/schema, tests and
// fixtures excluded) into another project, with a SOURCE.md that records the
// commit and the sha256 of every file. The receiving project checks those
// hashes in a test, so nobody edits the copy by hand.
//
//   node scripts/vendor-schema.mjs <destination dir>
//
// Until tiptop-editor has a remote the mobile app can depend on, this is how
// the same codec reaches React Native.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(repo, 'src/schema')
const dest = process.argv[2]
if (!dest) {
  console.error('usage: node scripts/vendor-schema.mjs <destination dir>')
  process.exit(1)
}

const dirty = execSync('git status --porcelain -- src/schema', { cwd: repo }).toString().trim()
if (dirty) {
  console.error(`src/schema has uncommitted changes; commit first so SOURCE.md names a real commit:\n${dirty}`)
  process.exit(1)
}
const commit = execSync('git rev-parse HEAD', { cwd: repo }).toString().trim()
const version = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')).version

function files(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name.startsWith('__') ? [] : files(path)
    return name.endsWith('.ts') ? [path] : []
  })
}

rmSync(dest, { recursive: true, force: true })
const rows = []
for (const path of files(from).sort()) {
  const rel = relative(from, path)
  const body = readFileSync(path)
  mkdirSync(dirname(join(dest, rel)), { recursive: true })
  writeFileSync(join(dest, rel), body)
  rows.push(`| \`${rel}\` | \`${createHash('sha256').update(body).digest('hex')}\` |`)
}

writeFileSync(join(dest, 'SOURCE.md'), `# Vendored: tiptop-editor/schema

Do not edit these files. They are a copy of \`src/schema\` from tiptop-editor
${version}, commit \`${commit}\`, made by \`scripts/vendor-schema.mjs\`.
Change the code in tiptop-editor (where it is tested against the real web
editor), then copy it again. A test here recomputes every hash below.

| File | sha256 |
|---|---|
${rows.join('\n')}
`)
console.log(`vendored ${rows.length} files from ${commit.slice(0, 8)} into ${dest}`)
