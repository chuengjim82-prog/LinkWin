import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const legacy = {
  LinkWinFmis: { explicit: 'LoginPage HomePage', reserved: 'login home' },
  LinkWinBase: {
    dirs: 'Crud Home Login Showcase',
    reserved: 'login home auth/crud-item dev/components dev/component-guide'
  },
  LinkWinBzss: {
    // 登录和首页保留专用入口，业务页面统一通过清单注册。
    explicit: 'LoginPage HomePage',
    resources:
      'currency company country city serv4-item-attns fee-items serv4-item-costs customer-receivers consignees',
    reserved: 'login home order/sea-order/new'
  }
}
const required = ['index.tsx', 'DesktopTable.tsx', 'MobileCards.tsx', 'index.module.css']
const read = (file) => readFileSync(file, 'utf8')
const validModule = /^[A-Z][a-zA-Z0-9]*$/
const validName = /^[A-Z][a-zA-Z0-9]*\/[A-Z][a-zA-Z0-9]*Page$/
const validPath = /^\/[a-z0-9]+(?:[-/][a-z0-9]+)*$/
function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

function project(root) {
  const app = basename(root)
  const rules = legacy[app]
  ensure(rules, '请在 LinkWinBase、LinkWinBzss 或 LinkWinFmis 项目目录执行')
  const src = join(root, 'src')
  const dir = join(src, 'pages')
  const manifest = join(src, 'businessPages.json')
  const routes = JSON.parse(read(manifest))
  const reserved = new Set(rules.reserved.split(' ').map((key) => '/' + key))
  const resourceFile = join(src, 'resources.ts')
  if (app === 'LinkWinBzss') {
    for (const [, key] of read(resourceFile).matchAll(/\bkey:\s*['"]([^'"]+)['"]/g))
      ensure(
        rules.resources.split(' ').includes(key),
        '请为新增资源 ' + key + ' 建立独立页面，不要扩展旧页面注册表'
      )
  } else {
    ensure(
      !existsSync(resourceFile) || !read(resourceFile).trim(),
      '业务页面统一在 businessPages.json 登记，请勿恢复旧的资源注册表'
    )
  }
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

function routeFor(name) {
  const [module, page] = name.split('/')
  const slug = page
    .slice(0, -4)
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
  return '/' + module.toLowerCase() + '/' + slug
}

function validateRoutes({ routes, reserved }) {
  const names = new Set()
  const paths = new Set(reserved)
  for (const { name, path, title } of routes) {
    ensure(
      typeof name === 'string' &&
        validName.test(name) &&
        typeof path === 'string' &&
        validPath.test(path) &&
        typeof title === 'string' &&
        title.trim(),
      '页面名称、路径或标题不合法：' + name
    )
    ensure(!names.has(name.toLowerCase()), '页面名重复：' + name)
    ensure(!paths.has(path), '路由已存在：' + path)
    ensure(path === routeFor(name), '目录和路由不一致：' + name + ' 应使用 ' + routeFor(name))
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

function checkLayers(ts, root, registered) {
  const src = join(root, 'src')
  function visitFolder(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = join(folder, entry.name)
      if (entry.isDirectory()) {
        visitFolder(file)
        continue
      }
      if (!/\.tsx?$/.test(file)) continue
      const name = relative(src, file).replaceAll('\\', '/')
      const contract = /^(api|types)\//.test(name)
      if (contract && !['types/index.ts', 'types/router.d.ts'].includes(name))
        ensure(
          /^(api|types)\/[A-Z]\w*\/[A-Z]\w*\.ts$/.test(name),
          '接口和类型必须按 Module/Entity.ts 分层：' + name
        )
      const page = name.match(/^pages\/(\w+\/\w+Page)\//)?.[1]
      if (!contract && !page && !name.startsWith('components/')) continue
      const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true)
      function inspectNode(node) {
        const ref =
          ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
            ? node.moduleSpecifier
            : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
              ? node.arguments[0]
              : ts.isImportTypeNode(node)
                ? node.argument.literal
                : undefined
        if (ref && ts.isStringLiteralLike(ref)) {
          const spec = ref.text
          const target = spec.startsWith('@/')
            ? resolve(src, spec.slice(2))
            : spec.startsWith('.')
              ? resolve(dirname(file), spec)
              : null
          const targetName = target ? relative(src, target).replaceAll('\\', '/') : ''
          if (contract)
            ensure(
              !/^(?:pages|components|resources\/forms)\//.test(targetName),
              name + ' 不可依赖页面、展示组件或表单，请将传输类型放到 src/types'
            )
          const owner = targetName.match(/^pages\/(\w+\/\w+Page)(?:\/|$)/)?.[1]
          ensure(
            !owner || !registered.has(owner) || owner === page,
            name + ' 不可跨页面引用 ' + spec + '，请提取共用组件'
          )
        }
        if (!contract && (ts.isStringLiteralLike(node) || ts.isTemplateHead(node)))
          ensure(
            !/^\/(?:\w+\/)?api(?:\/|$)/i.test(node.text),
            name + ' 不可硬编码 API 地址，请移到 src/api'
          )
        ts.forEachChild(node, inspectNode)
      }
      inspectNode(source)
    }
  }
  visitFolder(src)
}

export function check(root) {
  const p = project(root)
  validateRoutes(p)
  const ts = p.require('typescript')
  const explicit = new Set(p.rules.explicit?.split(' '))
  const registered = new Set(p.routes.map((route) => route.name))
  checkLayers(ts, root, registered)
  for (const entry of readdirSync(p.dir, { withFileTypes: true })) {
    const n = entry.name
    if (!entry.isDirectory()) {
      ensure(
        !/\.[jt]sx?$/.test(n) && (p.app !== 'LinkWinBzss' || !n.endsWith('.css')),
        '禁止新增单文件页面：' + n
      )
      continue
    }
    if (p.rules.dirs?.split(' ').includes(n)) continue
    if (explicit.has(n)) {
      const file = join(p.dir, n, 'index.tsx')
      ensure(existsSync(file) && inspect(ts, file).hasDefault, n + ' 需要默认导出的 index.tsx')
      const login = n === 'LoginPage'
      const owner = join(root, 'src', login ? 'App.tsx' : 'layouts/Shell.tsx')
      const specifier = (login ? './pages/' : '@/pages/') + n
      ensure(inspect(ts, owner).imports.has(specifier), '找不到页面入口引用：' + n)
      continue
    }
    const children = readdirSync(join(p.dir, n), { withFileTypes: true })
    if (!children.length) continue
    ensure(validModule.test(n) && !n.endsWith('Page'), '请按模块创建业务页面：' + n)
    for (const child of children) {
      const name = n + '/' + child.name
      ensure(
        child.isDirectory() && validName.test(name),
        '业务页面目录必须使用 Module/XxxPage：' + name
      )
      ensure(registered.has(name), '页面未注册：' + name)
    }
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
    // 主从表、页签或单据列表可以由入口直接引用的子面板负责组装布局。
    const owners = [main]
    for (const [specifier, bindings] of main.imports) {
      if (!/^\.\/[A-Z]\w+$/.test(specifier) || !bindings.some((b) => main.identifiers.has(b)))
        continue
      const file = join(folder, specifier + '.tsx')
      if (existsSync(file) && !['./DesktopTable', './MobileCards'].includes(specifier))
        owners.push(inspect(ts, file))
    }
    let hasStyles = owners.some((owner) => owner.imports.has('./index.module.css'))
    for (const layout of ['DesktopTable', 'MobileCards']) {
      ensure(
        owners.some((owner) =>
          owner.imports.get('./' + layout)?.some((b) => owner.identifiers.has(b))
        ),
        name + ' 入口必须导入并使用 ' + layout
      )
      const component = inspect(ts, join(folder, layout + '.tsx'))
      hasStyles ||= component.imports.has('./index.module.css')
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
    ensure(hasStyles, name + ' 页面或布局需引用 index.module.css')
  }
  return registered.size
}

export async function generate(root, input, path, title) {
  const p = project(root)
  ensure(typeof input === 'string', '示例：npm run generate:page -- Basc/City /basc/city 城市信息')
  const name = input.replace(/Page$/, '') + 'Page'
  ensure(
    validName.test(name) && !name.split('/')[0].endsWith('Page'),
    '必须使用 Module/Entity，例如 Basc/City'
  )
  const [module, component] = name.split('/')
  ensure(!p.rules.dirs?.split(' ').includes(module), '保留目录：' + module)
  const existing = readdirSync(p.dir).find((dir) => dir.toLowerCase() === module.toLowerCase())
  ensure(!existing || existing === module, '模块大小写不一致：' + existing)
  path ??= routeFor(name)
  title ??= component.slice(0, -4)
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
      .replaceAll('__PAGE__', () => component)
      .replaceAll('__TITLE__', () => JSON.stringify(title))
    files[f] = await prettier.format(code, { ...config, filepath: f })
  }
  const manifest = await prettier.format(JSON.stringify(p.routes), {
    ...config,
    filepath: p.manifest
  })
  mkdirSync(join(p.dir, module), { recursive: true })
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
