import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from 'vitest/config'

// Tests only. Kept apart from vite.config.ts so the library build is untouched.
// Two forks at most: this box shares its RAM with an Android emulator.
//
// Two projects:
// - "next": this repo's Tiptap (the 3.x the web will move to).
// - "web-prod": the same tiptop extension sources, run on the Tiptap and
//   ProseMirror packages MultiMagic web ships today (tiptop 2.3.1's stack,
//   Tiptap 3.22.5). The extension sources are identical between v2.3.1 and
//   HEAD (git diff), so this is the production editor. It only runs the
//   oracle tests, and only when the MultiMagic checkout is present
//   (MULTI_MAGIC_DIR, default ~/Apps/Personal/multi_magic).
const multiMagic = process.env.MULTI_MAGIC_DIR ?? join(homedir(), 'Apps/Personal/multi_magic')
const prodModules = join(multiMagic, 'node_modules')
const hasProd = existsSync(join(prodModules, '@tiptap/core/package.json'))

const shared = {
  pool: 'forks' as const,
  poolOptions: { forks: { maxForks: 2, minForks: 1 } },
  css: false,
}

export default defineConfig({
  test: {
    projects: [
      {
        // package.json is not in these packages' "exports"; point at the files.
        resolve: {
          alias: [
            { find: '@tiptap/core/package.json', replacement: join(__dirname, 'node_modules/@tiptap/core/package.json') },
            { find: 'prosemirror-model/package.json', replacement: join(__dirname, 'node_modules/prosemirror-model/package.json') },
          ],
        },
        test: { ...shared, name: 'next', include: ['src/**/*.test.ts'], environment: 'node' },
      },
      ...(hasProd
        ? [{
            resolve: {
              alias: [
                { find: /^@tiptap\/(.*)$/, replacement: `${prodModules}/@tiptap/$1` },
                { find: /^(prosemirror-[a-z-]+)((?:\/.*)?)$/, replacement: `${prodModules}/$1$2` },
              ],
            },
            test: {
              ...shared,
              name: 'web-prod',
              include: ['src/**/*.oracle.test.ts'],
              environment: 'node',
              env: { TIPTAP_STACK: 'web-prod' },
            },
          }]
        : []),
    ],
  },
})
