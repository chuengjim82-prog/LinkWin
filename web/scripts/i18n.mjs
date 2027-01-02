import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const web = fileURLToPath(new URL('../', import.meta.url))
const apps = ['LinkWinBase', 'LinkWinBzss', 'shared']
const read = (file) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
const han = /\p{Script=Han}/u
const excluded =
  /(^|\/)(tests?|__tests__|e2e|fixtures?|__fixtures__|mocks?|__mocks__|Showcase|node_modules)(\/|$)|\.(test|spec|mock|fixture|d)\.[cm]?[jt]sx?$/i
const literal = (n) => ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateExpression(n)
const compact = (value) => value.replace(/\s+/g, ' ').trim()
const prop = (n) => n.name?.getText().replace(/['"]/g, '') ?? ''
const last = (name) => name.split('.').at(-1)
const ui =
  /^(title|label|placeholder|tooltip|description|hint|help|extra|message|subTitle|content|children|okText|cancelText|emptyText|confirmTitle|checkedChildren|unCheckedChildren|aria-label|alt|buttonText|text|prefix|suffix|addonBefore|addonAfter)$/
const wrappers = /^(tr|t|ui|text|translate|i18n|localize|fieldText|pageText|menuText)$/
const requireTs = () => {
  for (const app of apps.slice(0, 2)) {
    try {
      return createRequire(resolve(web, app, 'package.json'))('typescript')
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') throw e
    }
  }
  throw new Error('请先在任一前端安装项目依赖')
}
const ts = requireTs()

function classify(n, path) {
  const parents = []
  for (let p = n.parent; p && !ts.isSourceFile(p); p = p.parent) {
    if (ts.isTypeNode(p) || ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return
    if (ts.isFunctionLike(p)) break
    parents.push(p)
  }
  const first = n.parent
  const owner = parents.at(-1)?.parent
  const renderer =
    owner &&
    ts.isFunctionLike(owner) &&
    ts.isPropertyAssignment(owner.parent) &&
    prop(owner.parent) === 'render'
  if (first.name === n || ts.isElementAccessExpression(first) || ts.isCaseClause(first)) return
  if (ts.isBinaryExpression(first) && /^(===?|!==?)$/.test(first.operatorToken.getText())) return
  const call = parents.find((p) => ts.isCallExpression(p) || ts.isNewExpression(p))
  const fn = call?.expression.getText() ?? ''
  if (
    fn.startsWith('console.') ||
    (/^(includes|startsWith|endsWith|indexOf|lastIndexOf|match|replaceAll?)$/.test(last(fn)) &&
      call.arguments[0] === n)
  )
    return
  if (wrappers.test(last(fn)) || /\.field$/.test(fn)) return
  if (
    parents.some(
      (p) =>
        ts.isConditionalExpression(p) &&
        /(?:base|langCode|locale|language)\s*={2,3}\s*['"]zh/i.test(p.condition.getText()) &&
        n.pos >= p.whenTrue.pos &&
        n.end <= p.whenTrue.end
    )
  )
    return
  // 页面内也有 [中文、英文、阿语] 三语词典。
  const arr = parents.find(ts.isArrayLiteralExpression)
  if (
    arr?.elements.length === 3 &&
    arr.elements.every(ts.isStringLiteralLike) &&
    (/\p{Script=Arabic}/u.test(arr.elements[2].text) ||
      (path.startsWith('i18n/') && arr.elements[1].text === arr.elements[2].text)) &&
    !han.test(arr.elements[1].text)
  )
    return
  const attr = parents.find(ts.isJsxAttribute)
  const obj = parents.find(ts.isPropertyAssignment)
  const key = prop(obj ?? attr ?? {})
  const variable = parents.find(ts.isVariableDeclaration)
  const binding = prop(variable ?? {})
  if (path === 'components/icons/catalog.ts' && binding === 'keywordRules') return
  if (path === 'i18n/settlement.ts' && ['statuses', 'bases', 'operations'].includes(binding)) return
  if (path === 'components/ThemeSwitch.tsx' && binding === 'themes' && key === 'label') return
  if (n.text === '中文' && /(?:GuestLanguageSwitch|languageStore|MultiLangInput)\.tsx?$/.test(path))
    return
  if (path === 'resources/definitions.ts' && /\.(form|column|display|readOnly)$/.test(fn))
    return ['配置待核', '字段配置', fn]
  if (binding === 'desktopColumns' && key === 'title' && !path.includes('/CodexPage/'))
    return ['配置待核', '列配置', key]
  if (
    parents.some(
      (p) =>
        ts.isBinaryExpression(p) &&
        p.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken &&
        /pageText|reference\.|\.(title|manage)\b/.test(p.left.getText())
    )
  )
    return ['配置待核', '显示回退', key]
  const config =
    /(^|\/)resources(\.ts|\/definitions.ts|\/file.ts)$/.test(path) ||
    /(?:ResourceDef|ResourceConfig|ResourceSchema)/.test(variable?.type?.getText() ?? '') ||
    /(?:Definition|Resource)$/.test(prop(variable ?? {})) ||
    (parents.some((p) => ts.isPropertyAssignment(p) && /^(columns|fields)$/.test(prop(p))) && !attr)
  if (config && /^(label|title|placeholder|help)$/.test(key)) return ['配置待核', '资源配置', key]
  if (
    /^(message|notification|Modal|modal|toast)\./.test(fn) ||
    /^(setError|setWarning|setNotice|usePageTitle|alert|confirm)$/.test(fn)
  )
    return ['直接文案', '消息与确认', fn]
  if (
    /^(requiredNumber|nullableNumber|optionalNumber|FormValueError)$/.test(last(fn)) ||
    key === 'message' ||
    (path === 'resources/formValues.ts' && parents.some(ts.isReturnStatement))
  )
    return ['直接文案', '校验提示', fn || key]
  if (ts.isJsxText(n) || (!attr && !obj && parents.some(ts.isJsxExpression) && !call)) {
    const tag = parents.find(ts.isJsxElement)?.openingElement.tagName.getText() ?? ''
    return ['直接文案', /Button|button|^a$/.test(tag) ? '按钮与链接' : '页面正文', tag]
  }
  if (ui.test(key) && (!call || parents.indexOf(call) > parents.indexOf(attr ?? obj))) {
    return [
      '直接文案',
      /placeholder|help|hint/.test(key)
        ? '输入提示'
        : /aria-label|alt/.test(key)
          ? '辅助说明'
          : /title|label|Title/.test(key)
            ? '标题与标签'
            : '界面属性',
      key
    ]
  }
  if (renderer && !call && !obj) return ['直接文案', '表格内容', 'render']
  if (/Error$/.test(fn) || parents.some(ts.isThrowStatement)) return ['逻辑待核', '异常信息', fn]
  return ['逻辑待核', '常量与逻辑', compact(fn || key || prop(variable ?? {})).slice(0, 70)]
}

export function scanSource(path, code) {
  if (excluded.test(path)) return []
  const out = []
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true)
  if (source.parseDiagnostics.length) throw new Error(path + ' 语法解析失败')
  function visit(n) {
    if (literal(n)) {
      const template = ts.isTemplateExpression(n)
      const text = template
        ? n.head.text + n.templateSpans.map((s) => '{…}' + s.literal.text).join('')
        : n.text
      if (han.test(text)) {
        const kind = classify(n, path)
        if (kind) {
          const pos = source.getLineAndCharacterOfPosition(n.getStart(source))
          out.push({
            line: pos.line + 1,
            column: pos.character + 1,
            text: compact(text),
            kind: kind[0],
            type: kind[1],
            context: kind[2]
          })
        }
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(source)
  return out
}

function* files(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name, 'en')
  )) {
    const path = resolve(dir, f.name)
    if (f.isDirectory()) yield* files(path)
    else if (f.isFile()) yield path
  }
}

const kinds = ['直接文案', '配置待核', '逻辑待核']
function summary(rows) {
  return [...kinds.map((kind) => rows.filter((r) => r.kind === kind).length), rows.length]
}
function audit() {
  const rows = [],
    units = [],
    stats = []
  for (const app of apps) {
    const shared = app === 'shared'
    const root = resolve(web, app, shared ? '.' : 'src')
    const pages = shared ? [] : JSON.parse(read(resolve(root, 'businessPages.json')))
    const byName = new Map()
    function unit(name, title = '', route = '') {
      if (!byName.has(name)) {
        const item = { app, name, title, route, rows: [] }
        units.push(item)
        byName.set(name, item)
      }
      return byName.get(name)
    }
    for (const p of pages) unit('pages/' + p.name, p.title, p.path)
    let count = 0
    for (const file of files(root)) {
      const path = relative(root, file).replaceAll('\\', '/')
      if (excluded.test(path) || !/\.[cm]?[jt]sx?$|\.css$/.test(path)) continue
      count++
      const code = read(file)
      const parts = path.split('/')
      const page = pages.find((p) => path.startsWith('pages/' + p.name + '/'))
      const name = page
        ? 'pages/' + page.name
        : parts[0] === 'pages'
          ? parts.slice(0, 2).join('/')
          : parts.length > 2 && parts[0] === 'components'
            ? parts.slice(0, 2).join('/')
            : path === 'resources.ts'
              ? path
              : parts.length === 1
                ? '应用入口'
                : parts[0]
      const group = unit(name)
      const found = path.endsWith('.css')
        ? [
            ...code
              .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
              .matchAll(/\bcontent\s*:\s*(['"])(.*?)\1/g)
          ]
            .filter((m) => han.test(m[2]))
            .map((m) => ({
              line: code.slice(0, m.index).split('\n').length,
              column: m.index - code.lastIndexOf('\n', m.index),
              text: m[2],
              kind: kinds[0],
              type: '样式内容',
              context: 'content'
            }))
        : scanSource(path, code)
      for (const hit of found) {
        const row = {
          app,
          name,
          title: group.title,
          route: group.route,
          file: 'web/' + relative(web, file).replaceAll('\\', '/'),
          ...hit
        }
        group.rows.push(row)
        rows.push(row)
      }
    }
    if (!shared) {
      const code = read(resolve(root, '../index.html'))
      count++
      const title = /<title>([^<]+)<\/title>/i.exec(code)
      if (title && han.test(title[1])) {
        const name = '应用入口'
        const row = {
          app,
          name,
          file: 'web/' + app + '/index.html',
          kind: '配置待核',
          type: '启动标题',
          context: 'title',
          line: code.slice(0, title.index).split('\n').length,
          column: title.index - code.lastIndexOf('\n', title.index),
          text: title[1]
        }
        unit(name).rows.push(row)
        rows.push(row)
      }
    }
    stats.push({ app, count, pages: pages.length })
  }
  return { rows, units, stats }
}

function csvCell(value) {
  const raw = String(value)
  const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
  return '"' + safe.replaceAll('"', '""') + '"'
}

function report({ rows, units, stats }) {
  const dir = resolve(web, '../doc/md')
  const names = { LinkWinBase: '管理端', LinkWinBzss: '业务端', shared: '共享代码' }
  const details = [
    ['应用', '归属目录', '页面', '路由', '分级', '类别', '文件', '行', '列', '中文片段', '上下文']
  ]
  const md = [
    '# 前端中文文案扫描',
    '',
    '从任一前端目录运行 `npm run check:i18n -- --report` 可重新生成本页及 [逐项明细 CSV](FrontendI18n.csv)。默认命令仅统计，不修改源码或阻断构建。',
    '',
    '## 结果概览',
    '',
    '| 范围 | 文件 | 注册页 | 直接文案涉及注册页 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
  ]
  const line = (cells) => md.push('| ' + cells.join(' | ') + ' |')
  const direct = (rs) => rs.filter((r) => r.kind === kinds[0])
  const pageCount = (us) => us.filter((u) => u.route && direct(u.rows).length).length
  for (const { app, pages, count } of stats) {
    line([
      names[app],
      count,
      pages,
      pageCount(units.filter((u) => u.app === app)),
      ...summary(rows.filter((r) => r.app === app))
    ])
  }
  line([
    '总计',
    stats.reduce((n, s) => n + s.count, 0),
    units.filter((u) => u.route).length,
    pageCount(units),
    ...summary(rows)
  ])
  md.push(
    '',
    '每个命中的字符串、模板或 JSX 文本节点计一次。同一文案出现多次会重复计数，拼接的片段也可能属于同一条消息。共有 **' +
      new Set(direct(rows).map((r) => r.text)).size +
      '** 种不同的直接文案片段。数量不能直接换算为要新增的翻译键。',
    '',
    '- **直接文案**包括按钮、正文、标签、提示、校验参数等优先复核项。实际可见性与权限、数据和触发条件有关。',
    '- **配置待核**包括资源定义、表单与列配置等。通用组件可能根据路由和字段键覆盖中文默认值，先核对映射再决定是否修改。',
    '- **逻辑待核**包括状态映射、异常、常量等，需跟踪到使用位置。部分只用于业务判断或日志。',
    '',
    '## 建议优先复核的页面',
    '',
    '| 应用 | 页面 | 直接文案 | 涉及最多的文件 | 示例 |',
    '| --- | --- | ---: | --- | --- |'
  )
  const order = (a, b) =>
    direct(b.rows).length - direct(a.rows).length ||
    b.rows.length - a.rows.length ||
    a.name.localeCompare(b.name, 'en')
  const ref = (hit) =>
    '[' +
    hit.file.split('/').at(-1) +
    ' L' +
    hit.line +
    '](../../' +
    hit.file +
    '#L' +
    hit.line +
    ')'
  for (const u of units.filter((u) => u.route && direct(u.rows).length).sort(order)) {
    const hits = direct(u.rows)
    const top = Object.values(Object.groupBy(hits, (r) => r.file)).sort(
      (a, b) => b.length - a.length
    )[0]
    const hit =
      top.find(
        (r) => r.text.length >= 4 && r.text.length <= 24 && /标签|按钮|输入提示/.test(r.type)
      ) ?? top[0]
    line([
      names[u.app],
      u.title,
      hits.length,
      ref(hit),
      hit.text.slice(0, 50).replaceAll('|', '\\|')
    ])
  }
  md.push(
    '',
    '## 注册页面以外的重点文件',
    '',
    '| 应用 | 文件 | 直接文案 | 主要类别 |',
    '| --- | --- | ---: | --- |'
  )
  const outside = direct(rows).filter((r) => !r.route)
  for (const set of Object.values(Object.groupBy(outside, (r) => r.file))
    .sort((a, b) => b.length - a.length)
    .slice(0, 10)) {
    const hit = set[0]
    line([
      names[hit.app],
      '[' + hit.file.split('/src/').at(-1) + '](../../' + hit.file + '#L' + hit.line + ')',
      set.length,
      Object.values(Object.groupBy(set, (r) => r.type)).sort((a, b) => b.length - a.length)[0][0]
        .type
    ])
  }
  md.push(
    '',
    '## 注册页按模块汇总',
    '',
    '| 应用 | 模块 | 页面数 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |'
  )
  for (const app of apps.slice(0, 2)) {
    for (const [module, pages] of Object.entries(
      Object.groupBy(
        units.filter((u) => u.app === app && u.route),
        (u) => u.name.split('/')[1]
      )
    )) {
      line([names[app], module, pages.length, ...summary(pages.flatMap((p) => p.rows))])
    }
  }
  md.push(
    '',
    '## 按代码位置统计',
    '',
    '每个位置只计一次。注册页按页面目录归属，跨页组件、接口与资源定义单列，不重复分摊给引用页。零命中不代表该页所有交互均已翻译。'
  )
  for (const app of apps) {
    md.push(
      '',
      '### ' + names[app] + ' · ' + app,
      '',
      '| 页面或目录 | 路由 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |',
      '| --- | --- | ---: | ---: | ---: | ---: |'
    )
    const groups = units.filter((u) => u.app === app && (u.route || u.rows.length))
    for (const u of groups.sort(
      (a, b) => Number(Boolean(b.route)) - Number(Boolean(a.route)) || order(a, b)
    )) {
      line([u.title || u.name, u.route || '—', ...summary(u.rows)])
      for (const r of u.rows.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind))) {
        details.push([
          app,
          r.name,
          u.title,
          u.route,
          r.kind,
          r.type,
          r.file,
          r.line,
          r.column,
          r.text,
          r.context
        ])
      }
    }
  }
  md.push(
    '',
    '## 统计边界',
    '',
    '扫描两个应用的 src、各自入口 HTML 的静态标题以及 web/shared 中的脚本和 CSS content。按 TypeScript 语法树提取含汉字的文本，忽略注释、类型、测试、模拟数据目录、组件展示示例、常见翻译调用和三语字典。businessPages.json 只提供页面名称和路由。',
    '',
    'CSV 的行、列从 1 开始，模板表达式以 {…} 表示。静态检查无法确认所有动态拼接、间接翻译、接口返回文本或实际页面展示。复核时建议切换英语、阿语，覆盖桌面与手机、空状态、校验和错误分支。',
    ''
  )
  writeFileSync(
    resolve(dir, 'FrontendI18n.csv'),
    '\uFEFF' + details.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
  )
  writeFileSync(resolve(dir, 'FrontendI18n.md'), md.join('\n'))
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const data = audit()
  for (const { app, count, pages } of data.stats)
    console.log(
      app,
      count,
      'files',
      pages,
      'routes',
      kinds.join('/'),
      summary(data.rows.filter((r) => r.app === app))
    )
  if (process.argv.includes('--report')) report(data)
  else if (process.argv.includes('--list')) console.log(JSON.stringify(data.rows))
  else console.log('使用 npm run check:i18n -- --report 更新 doc/md 下的报告与明细。')
}
