import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { check, generate } from './pages.mjs'

for (const app of ['LinkWinBase', 'LinkWinBzss']) {
  test(app + ' 生成、编译和校验独立页面', async (t) => {
    const project = fileURLToPath(new URL('../' + app + '/', import.meta.url))
    const temp = mkdtempSync(join(project, '.page-test-'))
    t.after(() => rmSync(temp, { recursive: true, force: true, maxRetries: 5 }))
    const root = join(temp, app)
    const src = join(root, 'src')
    const pages = join(src, 'pages')
    mkdirSync(pages, { recursive: true })
    mkdirSync(join(src, 'resources'))
    writeFileSync(join(src, 'resources.ts'), '')
    writeFileSync(join(src, 'resources/definitions.ts'), '')
    writeFileSync(join(src, 'businessPages.json'), '[]')
    const page = await generate(root, 'OrderInfo')
    assert.deepEqual(page, { name: 'OrderInfoPage', path: '/order-info' })
    assert.equal(check(root), 1)
    await assert.rejects(generate(root, 'OrderInfo'), /页面已存在/)
    await assert.rejects(generate(root, 'Other', page.path), /路由已存在/)
    await assert.rejects(generate(root, 'Other', '/home'), /路由已存在/)
    await assert.rejects(generate(root, 'Other', '/other--page'), /不合法/)
    assert.equal((await generate(root, 'APIKey')).path, '/api-key')
    assert.equal(check(root), 2)

    const config = join(temp, 'tsconfig.json')
    writeFileSync(
      config,
      JSON.stringify({
        extends: app === 'LinkWinBase' ? '../tsconfig.app.json' : '../tsconfig.json',
        include: [app + '/src'],
        compilerOptions: { types: ['vite/client'] }
      })
    )
    execFileSync(
      process.execPath,
      [join(project, 'node_modules/typescript/bin/tsc'), '-p', config],
      { stdio: 'inherit' }
    )

    const mobile = join(pages, page.name, 'MobileCards.tsx')
    const original = readFileSync(mobile, 'utf8')
    writeFileSync(mobile, original + "\nfetch('/data')")
    assert.throws(() => check(root), /不可直接请求/)
    writeFileSync(mobile, original)
    const flat = join(pages, 'FlatPage.tsx')
    writeFileSync(flat, 'export default () => null')
    assert.throws(() => check(root), /禁止新增单文件/)
    rmSync(flat)
    if (app === 'LinkWinBzss') {
      for (const name of ['AttnPage.tsx', 'serviceList.ts', 'FeesPage.module.css']) {
        const loose = join(pages, name)
        writeFileSync(loose, '')
        assert.throws(() => check(root), /禁止新增单文件/)
        rmSync(loose)
      }
      const folder = join(pages, 'AttnPage')
      mkdirSync(folder)
      const entry = join(folder, 'index.tsx')
      writeFileSync(entry, 'export function AttnPage() {}')
      assert.throws(() => check(root), /需要默认导出/)
      writeFileSync(entry, 'export default function AttnPage() {}')
      mkdirSync(join(src, 'layouts'))
      const shell = join(src, 'layouts/Shell.tsx')
      writeFileSync(shell, '')
      assert.throws(() => check(root), /找不到页面入口引用/)
      writeFileSync(shell, "const AttnPage = lazy(() => import('@/pages/AttnPage'))")
      assert.equal(check(root), 3)
    }
    rmSync(mobile)
    assert.throws(() => check(root), /缺少有效文件 MobileCards/)
  })
}
