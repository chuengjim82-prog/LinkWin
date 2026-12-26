import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkTheme } from './theme.mjs'

const VALID_MAIN = `import { ConfigProvider } from 'antd'
import ThemeBoundary from '@shared/components/ThemeBoundary'
import '@shared/index.css'

ConfigProvider.config({
  holderRender: (children) => <ThemeBoundary>{children}</ThemeBoundary>
})

export const app = <ThemeBoundary><div /></ThemeBoundary>
`

const VALID_INDEX_HTML = `<!doctype html>
<html lang="zh-CN">
  <head>
    <script>
      localStorage.getItem('linkwin-theme')
    </script>
    <style>
      html { background: #f4f6fa; }
      html[data-theme='dark'] { background: #151f1b; }
    </style>
  </head>
  <body data-app="demo"><div id="root"></div></body>
</html>
`

function createFixtureApp(t, name = 'DemoApp') {
  const baseProject = fileURLToPath(new URL('../LinkWinBase/', import.meta.url))
  const temp = mkdtempSync(join(baseProject, '.theme-test-'))
  t.after(() => rmSync(temp, { recursive: true, force: true, maxRetries: 5 }))
  const root = join(temp, name)
  mkdirSync(join(root, 'src'), { recursive: true })
  writeFileSync(join(root, 'index.html'), VALID_INDEX_HTML)
  writeFileSync(join(root, 'src/main.tsx'), VALID_MAIN)
  return { root, temp }
}

for (const app of ['LinkWinBase', 'LinkWinBzss']) {
  test(`${app} 通过主题一致性检查`, () => {
    const root = fileURLToPath(new URL(`../${app}/`, import.meta.url))
    const result = checkTheme(root)
    assert.equal(result.app, app)
    assert.ok(result.checkedFiles > 0)
    assert.equal(result.baselineFiles, 0)
  })
}

test('放行主题变量、color-mix、ID 选择器、注释与 AntD 预设 Tag 色名', (t) => {
  const { root } = createFixtureApp(t)
  writeFileSync(
    join(root, 'src/page.module.css'),
    `/* 注释中的 #123456 与 rgb(0, 0, 0) 不应触发拦截 */
#root,
.box {
  color: var(--app-text);
  background: color-mix(in srgb, var(--app-accent) 16%, transparent);
  border: 1px solid var(--app-divider);
  outline-color: currentColor;
  --local-gap: 12px;
}
.box::before {
  content: '#fff';
}
`
  )
  writeFileSync(
    join(root, 'src/View.tsx'),
    `import { Tag } from 'antd'
// 注释里的 #ff0000 不应误报
export function View() {
  const hashRoute = '#/login'
  return (
    <div style={{ color: 'var(--app-text)', background: 'transparent' }} data-route={hashRoute}>
      <Tag color="blue">预设蓝</Tag>
      <Tag color="success">成功</Tag>
    </div>
  )
}
`
  )
  const result = checkTheme(root, { baselinePath: null })
  assert.equal(result.app, 'DemoApp')
})

test('拦截本地主题模块、缺失入口接入与首屏底色不一致', (t) => {
  const { root } = createFixtureApp(t)

  mkdirSync(join(root, 'src/theme'), { recursive: true })
  writeFileSync(join(root, 'src/theme/palette.ts'), 'export const x = 1\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /禁止在业务前端维护本地主题模块/)
  rmSync(join(root, 'src/theme'), { recursive: true, force: true })

  mkdirSync(join(root, 'src/store'), { recursive: true })
  writeFileSync(join(root, 'src/store/theme.ts'), 'export {}\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /src\/store\/theme\.ts/)
  rmSync(join(root, 'src/store'), { recursive: true, force: true })

  writeFileSync(join(root, 'index.html'), VALID_INDEX_HTML.replace('#151f1b', '#000000'))
  assert.throws(() => checkTheme(root, { baselinePath: null }), /首屏深色底色与/)
  writeFileSync(
    join(root, 'index.html'),
    VALID_INDEX_HTML.replace('</style>', '  :root { --app-bg: #f4f6fa; }\n    </style>')
  )
  assert.throws(() => checkTheme(root, { baselinePath: null }), /禁止覆写全局主题变量 --app-bg/)
  writeFileSync(join(root, 'index.html'), VALID_INDEX_HTML.replace(' data-app="demo"', ''))
  assert.throws(() => checkTheme(root, { baselinePath: null }), /data-app/)
  writeFileSync(join(root, 'index.html'), VALID_INDEX_HTML)

  writeFileSync(
    join(root, 'src/main.tsx'),
    VALID_MAIN.replace('<ThemeBoundary>{children}</ThemeBoundary>', 'children')
  )
  assert.throws(() => checkTheme(root, { baselinePath: null }), /holderRender.*ThemeBoundary/)
  writeFileSync(join(root, 'src/main.tsx'), 'export const app = null\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /未导入 @shared\/index\.css/)
})

test('拦截 CSS/TSX 硬编码颜色、覆写全局主题变量及基线超配额或过期', (t) => {
  const { root, temp } = createFixtureApp(t)
  const cssFile = join(root, 'src/bad.module.css')
  const tsxFile = join(root, 'src/Bad.tsx')

  writeFileSync(cssFile, '.a { color: #1677ff; }\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /#1677ff/)

  writeFileSync(cssFile, '.a { background: rgb(10 20 30 / 20%); }\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /rgb\(/)

  writeFileSync(cssFile, '.a { color: red; }\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /"red"/)

  writeFileSync(cssFile, '.a { --local-bg: red; }\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /"red"/)

  writeFileSync(cssFile, ':root { --app-accent: var(--app-text); }\n')
  assert.throws(() => checkTheme(root, { baselinePath: null }), /禁止覆写全局主题变量 --app-accent/)
  rmSync(cssFile)

  writeFileSync(tsxFile, `export const a = <div style={{ backgroundColor: 'white' }} />\n`)
  assert.throws(() => checkTheme(root, { baselinePath: null }), /"white"/)

  writeFileSync(tsxFile, `export const a = <Tag color="#1677ff" />\n`)
  assert.throws(() => checkTheme(root, { baselinePath: null }), /#1677ff/)

  writeFileSync(
    tsxFile,
    `export function hack() { document.documentElement.style.setProperty('--app-bg', 'var(--x)') }\n`
  )
  assert.throws(() => checkTheme(root, { baselinePath: null }), /动态覆写全局主题变量 --app-bg/)

  // 校验基线只减不增：匹配时通过，超额和过期都报错。
  writeFileSync(tsxFile, `export const a = '#1677ff'\n`)
  const baselineFile = join(temp, 'baseline.json')
  writeFileSync(baselineFile, JSON.stringify({ DemoApp: { 'src/Bad.tsx': 1 } }))
  assert.equal(checkTheme(root, { baselinePath: baselineFile }).baselineFiles, 1)

  writeFileSync(tsxFile, `export const a = ['#1677ff', '#00b96b']\n`)
  assert.throws(() => checkTheme(root, { baselinePath: baselineFile }), /允许存量配额 1/)

  writeFileSync(tsxFile, `export const a = 'ok'\n`)
  assert.throws(
    () => checkTheme(root, { baselinePath: baselineFile }),
    /请从 web\/scripts\/theme-baseline\.json/
  )
})

test('拦截 web/shared 非主题白名单文件中的硬编码颜色', (t) => {
  const { root, temp } = createFixtureApp(t)
  const sharedCopy = join(temp, 'shared')
  const realShared = fileURLToPath(new URL('../shared/', import.meta.url))
  mkdirSync(join(sharedCopy, 'theme'), { recursive: true })
  mkdirSync(join(sharedCopy, 'store'), { recursive: true })
  mkdirSync(join(sharedCopy, 'components'), { recursive: true })
  cpSync(join(realShared, 'theme/palette.ts'), join(sharedCopy, 'theme/palette.ts'))
  cpSync(join(realShared, 'store/theme.ts'), join(sharedCopy, 'store/theme.ts'))
  writeFileSync(join(sharedCopy, 'components/Bad.module.css'), '.box { color: #1677ff; }\n')

  assert.throws(
    () => checkTheme(root, { baselinePath: null, sharedDir: sharedCopy }),
    /shared\/components\/Bad\.module\.css.*#1677ff/
  )
})

test('ESLint 拦截业务覆写 ConfigProvider theme 并放行 componentDisabled', async () => {
  const baseProject = fileURLToPath(new URL('../LinkWinBase/', import.meta.url))
  const { ESLint } = createRequire(join(baseProject, 'package.json'))('eslint')
  const eslint = new ESLint({ cwd: baseProject })
  const filePath = join(baseProject, 'src/App.tsx')

  const lint = async (source) => {
    const [result] = await eslint.lintText(source, { filePath })
    return result.messages
  }

  const okMessages = await lint(
    `import { ConfigProvider } from 'antd'\nexport function Ok() {\n  return <ConfigProvider componentDisabled>{null}</ConfigProvider>\n}\n`
  )
  assert.deepEqual(okMessages, [])

  const jsxThemeMessages = await lint(
    `import { ConfigProvider } from 'antd'\nexport function Bad() {\n  return <ConfigProvider theme={{ token: { colorPrimary: '#000' } }}>{null}</ConfigProvider>\n}\n`
  )
  assert.ok(
    jsxThemeMessages.some(
      (msg) =>
        msg.ruleId === 'no-restricted-syntax' &&
        /禁止在业务前端覆写 ConfigProvider 的 theme/.test(msg.message)
    )
  )

  const configThemeMessages = await lint(
    `import { ConfigProvider } from 'antd'\nConfigProvider.config({ theme: {} })\n`
  )
  assert.ok(
    configThemeMessages.some(
      (msg) =>
        msg.ruleId === 'no-restricted-syntax' &&
        /禁止在 ConfigProvider\.config 中覆写全局 theme/.test(msg.message)
    )
  )

  const localImportMessages = await lint(
    `import { useTheme } from '@/store/theme'\nexport const value = useTheme\n`
  )
  assert.ok(
    localImportMessages.some(
      (msg) =>
        msg.ruleId === 'no-restricted-syntax' && /禁止在业务前端维护本地主题模块/.test(msg.message)
    )
  )
})
