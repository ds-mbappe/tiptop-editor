// Runs inside a prepared consumer app (cwd) whose build is served at BASE_URL.
// Writes <outDir>/{light,dark}-{page,slash}.png, styles.json, exports.json, errors.json
import { chromium } from 'playwright-core'
import { createRequire } from 'node:module'
import fs from 'node:fs'

const [, , outDir, baseUrl] = process.argv
fs.mkdirSync(outDir, { recursive: true })

const SELECTORS = [
  '.ProseMirror', '.ProseMirror h1', '.ProseMirror h2', '.ProseMirror h3', '.ProseMirror p',
  '.ProseMirror strong', '.ProseMirror code', '.ProseMirror mark', '.ProseMirror a',
  '.ProseMirror ul', '.ProseMirror ol', '.ProseMirror li', 'ul[data-type="taskList"]',
  'ul[data-type="taskList"] li', '.ProseMirror blockquote', '.ProseMirror pre', '.ProseMirror pre code',
  '.ProseMirror hr', '.ProseMirror table', '.ProseMirror th', '.ProseMirror td',
]
const PROPS = [
  'display', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor',
  'marginTop', 'marginBottom', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'borderTopWidth', 'borderLeftWidth', 'borderLeftColor', 'borderRadius', 'listStyleType',
  'textDecorationLine', 'maxWidth', 'width', 'boxShadow', 'caretColor',
]

// 1. Exports through both entry points ("require" and "import" conditions),
//    resolved by package name exactly like a consumer would
const exportsReport = {}
try {
  exportsReport.require = Object.keys(createRequire(import.meta.url)('tiptop-editor')).sort()
} catch (e) { exportsReport.require = `ERROR: ${e.message.slice(0, 200)}` }
try {
  exportsReport.import = Object.keys(await import('tiptop-editor')).sort()
} catch (e) { exportsReport.import = `ERROR: ${e.message.slice(0, 200)}` }
fs.writeFileSync(`${outDir}/exports.json`, JSON.stringify(exportsReport, null, 1))

// 2. Visual capture
let browser
try { browser = await chromium.launch({ channel: 'chrome' }) } catch { browser = await chromium.launch() }
const errors = []
const styles = {}
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1700 } })
  page.on('pageerror', (e) => errors.push(`${theme}: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${theme} console: ${m.text()}`) })
  await page.goto(`${baseUrl}/${theme === 'dark' ? '?dark' : ''}`)
  await page.waitForSelector('.ProseMirror h1')
  await page.waitForTimeout(400)

  styles[theme] = await page.evaluate(([sels, props]) => Object.fromEntries(sels.map((s) => {
    const el = document.querySelector(s)
    if (!el) return [s, null]
    const cs = getComputedStyle(el)
    return [s, Object.fromEntries(props.map((p) => [p, cs[p]]))]
  })), [SELECTORS, PROPS])
  await page.screenshot({ path: `${outDir}/${theme}-page.png`, fullPage: true })

  // Slash menu: wait until it is really open (timing flakes otherwise)
  await page.locator('.ProseMirror > p').last().click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(200)
  const menuItem = page.getByText('Heading 1', { exact: true })
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.type('/')
    try { await menuItem.waitFor({ state: 'visible', timeout: 2000 }); break } catch { await page.keyboard.press('Backspace') }
  }
  try {
    await menuItem.waitFor({ state: 'visible', timeout: 1000 })
    // The blinking caret would make otherwise identical screenshots differ
    await page.addStyleTag({ content: '* { caret-color: transparent !important; }' })
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${outDir}/${theme}-slash.png`, fullPage: true })
  } catch {
    errors.push(`${theme}: slash menu did not open`)
  }
  await page.close()
}
fs.writeFileSync(`${outDir}/styles.json`, JSON.stringify(styles, null, 1))
fs.writeFileSync(`${outDir}/errors.json`, JSON.stringify(errors, null, 1))
await browser.close()
