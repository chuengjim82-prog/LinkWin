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
    const page = await generate(root, 'Order/OrderInfo')
    assert.deepEqual(page, { name: 'Order/OrderInfoPage', path: '/order/order-info' })
    assert.equal(check(root), 1)
    await assert.rejects(generate(root, 'Order/OrderInfo'), /页面已存在/)
    await assert.rejects(generate(root, 'Order/Other', page.path), /路由已存在/)
    await assert.rejects(generate(root, 'Order/Other', '/home'), /路由已存在/)
    await assert.rejects(generate(root, 'Order/Other', '/other--page'), /不合法/)
    assert.equal((await generate(root, 'Test/APIKey')).path, '/test/api-key')
    assert.equal(check(root), 2)

    await assert.rejects(generate(root, 'Flat'), /Module/)
    await assert.rejects(generate(root, '../Bad'), /Module/)
    await assert.rejects(generate(root, 'Order/Other', '/base/other'), /目录和路由/)
    const nested = await generate(root, 'FinsXs/BjTplInfo')
    assert.equal(nested.path, '/finsxs/bj-tpl-info')
    assert.equal((await generate(root, 'FinsCg/BjTplInfo')).path, '/finscg/bj-tpl-info')
    assert.equal((await generate(root, 'Base/Serv4ItemAttn')).path, '/base/serv4-item-attn')
    assert.equal(check(root), 5)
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
    for (const spec of [
      '../../FinsCg/BjTplInfoPage/model',
      '@/pages/FinsXs/BjTplInfoPage/index.module.css'
    ]) {
      writeFileSync(mobile, original + "\nimport '" + spec + "'")
      assert.throws(() => check(root), /跨页面/)
    }
    writeFileSync(mobile, original + "\nconst path='/bzss/api/base/customer'")
    assert.throws(() => check(root), /硬编码 API/)
    writeFileSync(mobile, original)
    const component = join(src, 'components', 'Picker.tsx')
    mkdirSync(join(src, 'components'), { recursive: true })
    writeFileSync(component, "const path='/base/api/basc/city'")
    assert.throws(() => check(root), /硬编码 API/)
    rmSync(component)
    for (const layer of ['types', 'api']) {
      mkdirSync(join(src, layer))
      const wrong = join(src, layer, 'city.ts')
      writeFileSync(wrong, '')
      assert.throws(() => check(root), /分层/)
      rmSync(wrong)
      const module = join(src, layer, 'Basc')
      mkdirSync(module)
      const contract = join(module, 'City.ts')
      writeFileSync(contract, "import type { CityForm } from '@/resources/forms/Basc/City'")
      assert.throws(() => check(root), /不可依赖页面/)
      rmSync(contract)
    }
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
      const folder = join(pages, 'HomePage')
      mkdirSync(folder)
      const entry = join(folder, 'index.tsx')
      writeFileSync(entry, 'export function HomePage() {}')
      assert.throws(() => check(root), /需要默认导出/)
      writeFileSync(entry, 'export default function HomePage() {}')
      mkdirSync(join(src, 'layouts'))
      const shell = join(src, 'layouts/Shell.tsx')
      writeFileSync(shell, '')
      assert.throws(() => check(root), /找不到页面入口引用/)
      writeFileSync(shell, "const HomePage = lazy(() => import('@/pages/HomePage'))")
      assert.equal(check(root), 5)
    }
    rmSync(mobile)
    assert.throws(() => check(root), /缺少有效文件 MobileCards/)
  })
}
