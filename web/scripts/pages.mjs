import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const legacy = {
  LinkWinBase: {
    dirs: 'Crud Home Languages Login Logs Services Showcase',
    resources:
      'user appsInfo crudInfo crudItem appsMenu crudRole company country city currency',
    reserved:
      'login home languages lang-texts logs/login logs/access logs/operation logs/exception logs/data-change dev/components dev/component-guide'
  },
  LinkWinBzss: {
    // 已有的显式路由包含登录、首页、复合表单和共用列表。新业务页统一通过清单注册。
    explicit:
      'LoginPage HomePage SeaOrderPage FeesPage AttnPage CostPage ServicesPage ConsigneePage BjQuotePage BjTemplatePage CgBjQuotePage CgBjTemplatePage',
    resources:
      'currencies companies countries cities serv4-item-attns fee-items serv4-item-costs customer-receivers consignees',
    reserved:
      'login home bj-templates cg-bj-templates cg-bj-quotes bj-quotes sea-orders sea-orders/new serv-kinds'
  }
}
const required = ['index.tsx', 'DesktopTable.tsx', 'MobileCards.tsx', 'index.module.css']
const read = (file) => readFileSync(file, 'utf8')
const validName = /^[A-Z][a-zA-Z0-9]*Page$/
const validPath = /^\/[a-z0-9]+(?:[-/][a-z0-9]+)*$/
function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

function project(root) {
  const app = basename(root)
  const rules = legacy[app]
  ensure(rules, '请在 LinkWinBase 或 LinkWinBzss 项目目录执行')
  const src = join(root, 'src')
  const dir = join(src, 'pages')
  const manifest = join(src, 'businessPages.json')
  const routes = JSON.parse(read(manifest))
  const base = app === 'LinkWinBase'
  const resources = read(join(src, 'resources.ts'))
  const matches = base
    ? resources.matchAll(/bindResource\(\s*definitions\.(\w+)Resource\s*\)/g)
    : resources.matchAll(/\bkey:\s*['"]([^'"]+)['"]/g)
  const keys = [...matches].map((m) => m[1])
  for (const key of keys)
    ensure(
      rules.resources.split(' ').includes(key),
      '请为新增资源 ' + key + ' 建立独立页面，不要扩展旧页面注册表'
    )
  const reserved = new Set(rules.reserved.split(' ').map((key) => '/' + key))
  if (base) {
    const defs = read(join(src, 'resources/definitions.ts'))
    for (const [, key, path] of defs.matchAll(
      /export const (\w+)Resource\s*=\s*\{\s*path:\s*['"]([^'"]+)/g
    ))
      if (keys.includes(key)) reserved.add(path)
  } else for (const key of keys) reserved.add('/' + key)
  return {
    app,
    rules,
    dir,
    manifest,
    routes,
    reserved,
    require: createRequire(new URL('../' + app + '/package.json', import.meta.url))
  }
}

function validateRoutes({ routes, reserved, app }) {
  const names = new Set()
  const paths = new Set(reserved)
  for (const { name, path, title } of routes) {
    ensure(
      validName.test(name) && validPath.test(path) && typeof title === 'string' && title.trim(),
      '页面名称、路径或标题不合法：' + name
    )
    ensure(!names.has(name.toLowerCase()), '页面名重复：' + name)
    ensure(
      !paths.has(path) &&
        !(app === 'LinkWinBzss' && /^\/(?:cg-)?bj-(quotes|templates)\//.test(path)),
      '路由已存在：' + path
    )
    names.add(name.toLowerCase())
    paths.add(path)
  }
}

function inspect(ts, file) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true)
  const imports = new Map()
  const identifiers = new Set()
  let hasExport = false
  let hasDefault = false
  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause
      if (!clause || clause.isTypeOnly) return
      const names = []
      if (clause.name) names.push(clause.name.text)
      const bindings = clause.namedBindings
      if (bindings)
        names.push(
          ...(ts.isNamedImports(bindings)
            ? bindings.elements.filter((e) => !e.isTypeOnly).map((e) => e.name.text)
            : [bindings.name.text])
        )
      if (names.length) imports.set(node.moduleSpecifier.text, names)
      return
    }
    if (ts.isIdentifier(node)) identifiers.add(node.text)
    if (
      ts.isExportAssignment(node) ||
      node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword) ||
      (ts.isExportDeclaration(node) &&
        node.exportClause &&
        ts.isNamedExports(node.exportClause) &&
        node.exportClause.elements.some((e) => e.name.text === 'default'))
    )
      hasDefault = true
    if (
      ts.isExportAssignment(node) ||
      (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) &&
        !ts.isInterfaceDeclaration(node) &&
        !ts.isTypeAliasDeclaration(node))
    )
      hasExport = true
    if (ts.isCallExpression(node)) {
      const expr = node.expression
      if (expr.kind === ts.SyntaxKind.ImportKeyword || expr.getText(source) === 'require') {
        const arg = node.arguments[0]
        if (arg && ts.isStringLiteral(arg)) imports.set(arg.text, [])
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { imports, identifiers, hasExport, hasDefault }
}

export function check(root) {
  const p = project(root)
  validateRoutes(p)
  const ts = p.require('typescript')
  const explicit = new Set(p.rules.explicit?.split(' '))
  const owners = new Map()
  let count = p.routes.length
  for (const entry of readdirSync(p.dir, { withFileTypes: true })) {
    const n = entry.name
    if (!entry.isDirectory()) {
      const loose = /\.[jt]sx?$/.test(n) || (p.app === 'LinkWinBzss' && n.endsWith('.css'))
      ensure(!loose, '禁止新增单文件页面：' + n)
      continue
    }
    if (p.rules.dirs?.split(' ').includes(n) || !readdirSync(join(p.dir, n)).length) continue
    ensure(validName.test(n), '新增业务页面目录必须使用 XxxPage：' + n)
    if (explicit.has(n)) {
      const file = join(p.dir, n, 'index.tsx')
      ensure(existsSync(file) && inspect(ts, file).hasDefault, n + ' 需要默认导出的 index.tsx')
      const login = n === 'LoginPage'
      const owner = join(root, 'src', login ? 'App.tsx' : 'layouts/Shell.tsx')
      const specifier = (login ? './pages/' : '@/pages/') + n
      if (!owners.has(owner)) owners.set(owner, inspect(ts, owner).imports)
      ensure(owners.get(owner).has(specifier), '找不到页面入口引用：' + n)
      count++
      continue
    }
    ensure(
      p.routes.some((r) => r.name === n),
      '页面未注册：' + n
    )
  }
  for (const { name } of p.routes) {
    const folder = join(p.dir, name)
    for (const f of required)
      ensure(
        existsSync(join(folder, f)) && read(join(folder, f)).trim(),
        name + ' 缺少有效文件 ' + f
      )
    const main = inspect(ts, join(folder, 'index.tsx'))
    ensure(main.hasDefault, name + ' 入口必须默认导出页面组件')
    for (const layout of ['DesktopTable', 'MobileCards']) {
      const bindings = main.imports.get('./' + layout)
      ensure(
        bindings?.some((b) => main.identifiers.has(b)),
        name + ' 入口必须导入并使用 ' + layout
      )
      const component = inspect(ts, join(folder, layout + '.tsx'))
      ensure(component.hasExport, name + '/' + layout + ' 必须导出布局或列定义')
      const api = [...component.imports.keys()].find((x) =>
        /(^|\/)(api|apis|services|request|axios|ky)(\/|\.|$)/i.test(x)
      )
      const call = [
        'fetch',
        'axios',
        'XMLHttpRequest',
        'apiGet',
        'apiPost',
        'apiPut',
        'apiDelete'
      ].find((k) => component.identifiers.has(k))
      ensure(
        !api && !call,
        name + '/' + layout + ' 不可直接请求 API：' + (api || call) + '，请移到 index.tsx'
      )
    }
    ensure(main.imports.has('./index.module.css'), name + ' 入口需引用 index.module.css')
  }
  return count
}

export async function generate(root, input, path, title) {
  const p = project(root)
  ensure(
    input && /^[A-Z][A-Za-z0-9]*$/.test(input),
    '示例：npm run generate:page -- Supplier /supplier 供应商'
  )
  const stem = input.replace(/Page$/, '')
  const name = stem + 'Page'
  path ??=
    '/' +
    stem
      .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase()
  title ??= stem
  const folder = join(p.dir, name)
  ensure(!existsSync(folder) && !existsSync(folder + '.tsx'), '页面已存在：' + name)
  p.routes.push({ name, path, title })
  validateRoutes(p)
  const prettier = p.require('prettier')
  const config = await prettier.resolveConfig(p.manifest)
  const files = {}
  for (const f of required) {
    const template = read(new URL('./page-template/' + f + '.tpl', import.meta.url))
    const code = template
      .replaceAll('__PAGE__', () => name)
      .replaceAll('__TITLE__', () => JSON.stringify(title))
    files[f] = await prettier.format(code, { ...config, filepath: f })
  }
  const manifest = await prettier.format(JSON.stringify(p.routes), {
    ...config,
    filepath: p.manifest
  })
  mkdirSync(folder)
  for (const [f, src] of Object.entries(files)) writeFileSync(join(folder, f), src, { flag: 'wx' })
  writeFileSync(p.manifest, manifest)
  return { name, path }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [cmd, ...args] = process.argv.slice(2)
    if (cmd === 'generate') {
      ensure(args.length <= 3, '参数过多，请使用 页面名 路径 标题')
      const page = await generate(process.cwd(), ...args)
      console.log(
        '已创建 src/pages/' +
          page.name +
          '，已注册 ' +
          page.path +
          '。请接入业务 API 并按需配置菜单。'
      )
    } else if (cmd === 'check')
      console.log('页面结构检查通过，独立页面 ' + check(process.cwd()) + ' 个')
    else throw new Error('请选择 generate 或 check')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
