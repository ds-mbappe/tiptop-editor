/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { visualizer } from 'rollup-plugin-visualizer'
import pkg from './package.json' with { type: 'json' }

// Every runtime dependency and peer dependency is provided by the consumer's
// node_modules, never bundled. This guarantees a single instance of React,
// React-Aria (@heroui/react) and Tiptap/ProseMirror. Duplicated Tiptap core or
// ProseMirror instances break `instanceof` checks, plugin keys and schemas.
// Matching on the package name prefix also covers deep imports such as
// `@tiptap/pm/state` or `@tiptap/react/menus`.
const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
]

// Every export uses React hooks/context: mark the bundles as client code so they
// can be imported from React Server Components (Next.js App Router). Added after
// minification, which would otherwise strip the directive from the UMD build.
const clientDirectivePlugin = (): Plugin => ({
  name: 'tiptop:use-client',
  generateBundle(_options, bundle) {
    for (const chunk of Object.values(bundle)) {
      if (chunk.type === 'chunk' && chunk.isEntry) chunk.code = `"use client";\n${chunk.code}`
    }
  },
})

const isExternal = (id: string) =>
  id === 'react/jsx-runtime' ||
  externalPackages.some((name) => id === name || id.startsWith(`${name}/`))

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dts({
      entryRoot: 'src',
      outDir: 'dist',
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.app.json',
      // Playground, stories and tests are not part of the public API
      exclude: ['src/App.tsx', 'src/main.tsx', 'src/**/*.stories.tsx', 'src/**/*.test.ts', 'src/**/*.test.tsx', 'src/test/**'],
    }),
    clientDirectivePlugin(),
    // `npm run build:analyze` writes a bundle report to stats.html
    process.env.ANALYZE ? visualizer({ filename: 'stats.html', open: true, gzipSize: true }) : null,
  ],
  // public/ only serves the local playground, it must not be copied into dist
  publicDir: false,
  build: {
    minify: 'esbuild',
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'TiptopEditor',
      // .cjs: the package is "type": "module", so a .js UMD file would be loaded
      // as ESM by Node and `require()` would get no exports.
      fileName: (format) => (format === "umd" ? "tiptop-editor.umd.cjs" : `tiptop-editor.${format}.js`),
    },
    rollupOptions: {
      external: isExternal,
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react/jsx-runtime': 'ReactJSXRuntime',
        },
        assetFileNames: 'tiptop-editor.[ext]',
        // Unwrap `default` exports of CommonJS dependencies in the UMD build
        // (e.g. require('@tiptap/extension-code-block-lowlight').default).
        interop: 'auto',
      },
    },
    // Emit the stylesheet only as dist/tiptop-editor.css (consumers import it
    // explicitly) instead of also inlining it into the UMD bundle.
    cssCodeSplit: false,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
})
