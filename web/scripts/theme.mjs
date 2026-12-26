import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, extname, join, relative, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SCRIPTS_DIR = fileURLToPath(new URL('./', import.meta.url))
const SHARED_DIR = resolve(SCRIPTS_DIR, '../shared')
const DEFAULT_BASELINE_PATH = join(SCRIPTS_DIR, 'theme-baseline.json')

// 标准 CSS 具名颜色（不含 transparent / currentcolor 与系统关键词），用于拦截硬编码色名。
const NAMED_COLORS = new Set([
  'aliceblue',
  'antiquewhite',
  'aqua',
  'aquamarine',
  'azure',
  'beige',
  'bisque',
  'black',
  'blanchedalmond',
  'blue',
  'blueviolet',
  'brown',
  'burlywood',
  'cadetblue',
  'chartreuse',
  'chocolate',
  'coral',
  'cornflowerblue',
  'cornsilk',
  'crimson',
  'cyan',
  'darkblue',
  'darkcyan',
  'darkgoldenrod',
  'darkgray',
  'darkgreen',
  'darkgrey',
  'darkkhaki',
  'darkmagenta',
  'darkolivegreen',
  'darkorange',
  'darkorchid',
  'darkred',
  'darksalmon',
  'darkseagreen',
  'darkslateblue',
  'darkslategray',
  'darkslategrey',
  'darkturquoise',
  'darkviolet',
  'deeppink',
  'deepskyblue',
  'dimgray',
  'dimgrey',
  'dodgerblue',
  'firebrick',
  'floralwhite',
  'forestgreen',
  'fuchsia',
  'gainsboro',
  'ghostwhite',
  'gold',
  'goldenrod',
  'gray',
  'green',
  'greenyellow',
  'grey',
  'honeydew',
  'hotpink',
  'indianred',
  'indigo',
  'ivory',
  'khaki',
  'lavender',
  'lavenderblush',
  'lawngreen',
  'lemonchiffon',
  'lightblue',
  'lightcoral',
  'lightcyan',
  'lightgoldenrodyellow',
  'lightgray',
  'lightgreen',
  'lightgrey',
  'lightpink',
  'lightsalmon',
  'lightseagreen',
  'lightskyblue',
  'lightslategray',
  'lightslategrey',
  'lightsteelblue',
  'lightyellow',
  'lime',
  'limegreen',
  'linen',
  'magenta',
  'maroon',
  'mediumaquamarine',
  'mediumblue',
  'mediumorchid',
  'mediumpurple',
  'mediumseagreen',
  'mediumslateblue',
  'mediumspringgreen',
  'mediumturquoise',
  'mediumvioletred',
  'midnightblue',
  'mintcream',
  'mistyrose',
  'moccasin',
  'navajowhite',
  'navy',
  'oldlace',
  'olive',
  'olivedrab',
  'orange',
  'orangered',
  'orchid',
  'palegoldenrod',
  'palegreen',
  'paleturquoise',
  'palevioletred',
  'papayawhip',
  'peachpuff',
  'peru',
  'pink',
  'plum',
  'powderblue',
  'purple',
  'rebeccapurple',
  'red',
  'rosybrown',
  'royalblue',
  'saddlebrown',
  'salmon',
  'sandybrown',
  'seagreen',
  'seashell',
  'sienna',
  'silver',
  'skyblue',
  'slateblue',
  'slategray',
  'slategrey',
  'snow',
  'springgreen',
  'steelblue',
  'tan',
  'teal',
  'thistle',
  'tomato',
  'turquoise',
  'violet',
  'wheat',
  'white',
  'whitesmoke',
  'yellow',
  'yellowgreen'
])

const HEX_COLOR_EXACT = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const HEX_COLOR_GLOBAL =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-fA-F_-])/g
const COLOR_FUNC_GLOBAL = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/gi
const COLOR_PROP_CSS =
  /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration-color|column-rule-color|scrollbar-color|stop-color|flood-color|lighting-color)$/i
const COLOR_PROP_JS =
  /^(?:color|background|backgroundColor|backgroundImage|border|borderColor|border(?:Top|Right|Bottom|Left|Block|Inline)(?:Start|End)?(?:Color)?|outline|outlineColor|boxShadow|textShadow|fill|stroke|caretColor|accentColor|textDecorationColor|columnRuleColor|scrollbarColor|stopColor|floodColor|lightingColor|shadowColor|cssText)$/
const SVG_COLOR_ATTR = /^(?:fill|stroke|stopColor|floodColor|lightingColor)$/
const GLOBAL_THEME_VAR_OVERRIDE = /^--(?:app|ant|login)-/i
const SHARED_THEME_ALLOWLIST = new Set([
  'theme/palette.ts',
  'theme/config.ts',
  'store/theme.ts',
  'index.css',
  'layouts/loginTheme.ts',
  'layouts/LoginLayout.module.css'
])
const FIX_HINT =
  '请改用 web/shared/theme/palette.ts 提供的 --app-* CSS 变量或 Ant Design 的 theme.useToken()，禁止在业务代码中硬编码颜色。'

function toPosix(filePath) {
  return filePath.replaceAll('\\', '/')
}

function loadTypeScript(root) {
  const candidates = [
    join(root, 'package.json'),
    resolve(SCRIPTS_DIR, '../LinkWinBase/package.json'),
    resolve(SCRIPTS_DIR, '../LinkWinBzss/package.json')
  ]
  for (const pkg of candidates) {
    if (!existsSync(pkg)) continue
    try {
      return createRequire(pkg)('typescript')
    } catch {
      // 继续尝试下一个已安装 TypeScript 的前端目录。
    }
  }
  throw new Error('未能加载 typescript 模块，请先在前端目录执行 npm ci。')
}

function propNameText(ts, name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text
  }
  return ''
}

function stringLiteralValue(ts, node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  return null
}

/** 从 web/shared/theme/palette.ts 与 web/shared/store/theme.ts 读取唯一主题事实源。 */
export function readSharedThemeSpec(ts, sharedDir = SHARED_DIR) {
  const paletteFile = join(sharedDir, 'theme/palette.ts')
  const storeFile = join(sharedDir, 'store/theme.ts')
  if (!existsSync(paletteFile) || !existsSync(storeFile)) {
    throw new Error('缺少共享主题源文件 web/shared/theme/palette.ts 或 web/shared/store/theme.ts')
  }

  let lightBackground = null
  let darkBackground = null
  const paletteSource = ts.createSourceFile(
    paletteFile,
    readFileSync(paletteFile, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  function visitPalette(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'palettes' &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const modeProp of node.initializer.properties) {
        if (!ts.isPropertyAssignment(modeProp)) continue
        const mode = propNameText(ts, modeProp.name)
        if (
          (mode !== 'light' && mode !== 'dark') ||
          !ts.isObjectLiteralExpression(modeProp.initializer)
        )
          continue
        for (const tokenProp of modeProp.initializer.properties) {
          if (!ts.isPropertyAssignment(tokenProp)) continue
          if (propNameText(ts, tokenProp.name) !== 'background') continue
          const value = stringLiteralValue(ts, tokenProp.initializer)
          if (mode === 'light') lightBackground = value
          if (mode === 'dark') darkBackground = value
        }
      }
    }
    ts.forEachChild(node, visitPalette)
  }
  visitPalette(paletteSource)

  let themeKey = null
  const storeSource = ts.createSourceFile(
    storeFile,
    readFileSync(storeFile, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  function visitStore(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'THEME_KEY' &&
      node.initializer
    ) {
      themeKey = stringLiteralValue(ts, node.initializer)
    }
    ts.forEachChild(node, visitStore)
  }
  visitStore(storeSource)

  if (!lightBackground || !darkBackground || !themeKey) {
    throw new Error('无法从 web/shared 解析共享主题底色或 THEME_KEY，请核对共享主题定义。')
  }
  return { lightBackground, darkBackground, themeKey }
}

function collectFiles(dir, result = []) {
  if (!existsSync(dir)) return result
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) collectFiles(full, result)
    else result.push(full)
  }
  return result
}

function findColorLiteralsInCssValue(value, checkNamedColors) {
  const hits = []
  // 移除 url(...) 内容与 var(--name 中的自定义属性名，但保留 var(--name, fallback) 的回退值。
  const sanitized = value
    .replace(/url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\)/gi, 'url()')
    .replace(/var\(\s*--[a-zA-Z0-9_-]+/g, 'var(')

  for (const match of sanitized.matchAll(HEX_COLOR_GLOBAL)) {
    hits.push(match[0])
  }
  for (const match of sanitized.matchAll(COLOR_FUNC_GLOBAL)) {
    hits.push(match[0].trim())
  }
  const shouldCheckNamed =
    checkNamedColors ||
    /\b(?:color-mix|linear-gradient|radial-gradient|conic-gradient)\s*\(/i.test(sanitized)
  if (shouldCheckNamed) {
    const withoutStrings = sanitized.replace(/"[^"]*"|'[^']*'/g, '')
    for (const match of withoutStrings.matchAll(/(?<![a-zA-Z0-9_-])[a-zA-Z]+(?![a-zA-Z0-9_-])/g)) {
      if (NAMED_COLORS.has(match[0].toLowerCase())) {
        hits.push(match[0])
      }
    }
  }
  return hits
}

/** 扫描 CSS 声明块，跳过注释与选择器，拦截硬编码颜色及覆写全局主题变量。 */
function inspectCssFile(content, relFile) {
  const colorViolations = []
  const structuralErrors = []

  let i = 0
  let line = 1
  let braceDepth = 0
  let parenDepth = 0
  let quote = ''
  let segment = ''
  let segmentLine = 1

  const flushDeclaration = () => {
    const trimmed = segment.trim()
    segment = ''
    if (!trimmed || braceDepth === 0 || trimmed.startsWith('@')) return
    const colonIndex = trimmed.indexOf(':')
    if (colonIndex <= 0) return
    const prop = trimmed.slice(0, colonIndex).trim()
    const value = trimmed.slice(colonIndex + 1).trim()
    if (!/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(prop) || !value) return
    if (prop.toLowerCase() === 'content') return

    if (GLOBAL_THEME_VAR_OVERRIDE.test(prop)) {
      structuralErrors.push(
        `${relFile}:${segmentLine} 禁止覆写全局主题变量 ${prop}；全局配色由 web/shared/theme/palette.ts 统一注入。`
      )
      return
    }
    const hits = findColorLiteralsInCssValue(value, COLOR_PROP_CSS.test(prop))
    if (prop.startsWith('--') && hits.length === 0 && NAMED_COLORS.has(value.toLowerCase())) {
      hits.push(value)
    }
    for (const hit of hits) {
      colorViolations.push({
        file: relFile,
        line: segmentLine,
        detail: `${prop} 中包含硬编码颜色 "${hit}"`
      })
    }
  }

  while (i < content.length) {
    const ch = content[i]
    const next = content[i + 1]

    if (!quote && ch === '/' && next === '*') {
      i += 2
      while (i < content.length && !(content[i] === '*' && content[i + 1] === '/')) {
        if (content[i] === '\n') line++
        i++
      }
      i += 2
      continue
    }

    if (ch === '\n') line++

    if (quote) {
      if (ch === '\\' && i + 1 < content.length) {
        segment += ch + next
        if (next === '\n') line++
        i += 2
        continue
      }
      if (ch === quote) quote = ''
      segment += ch
      i++
      continue
    }

    if (ch === '"' || ch === "'") {
      if (!segment.trim()) segmentLine = line
      quote = ch
      segment += ch
      i++
      continue
    }

    if (ch === '(') parenDepth++
    else if (ch === ')' && parenDepth > 0) parenDepth--

    if (parenDepth === 0 && ch === '{') {
      // 以 `{` 结尾的是选择器或 @rule 头部，不是属性声明，直接清空缓冲。
      segment = ''
      braceDepth++
      i++
      continue
    }

    if (parenDepth === 0 && ch === ';') {
      flushDeclaration()
      i++
      continue
    }

    if (parenDepth === 0 && ch === '}') {
      flushDeclaration()
      if (braceDepth > 0) braceDepth--
      i++
      continue
    }

    if (!segment.trim() && ch.trim()) segmentLine = line
    segment += ch
    i++
  }

  return { colorViolations, structuralErrors }
}

function isColorStyleContext(ts, node) {
  let current = node
  while (current.parent) {
    const parent = current.parent
    if (ts.isPropertyAssignment(parent) && parent.initializer === current) {
      return COLOR_PROP_JS.test(propNameText(ts, parent.name))
    }
    if (ts.isBinaryExpression(parent) && parent.right === current) {
      if (ts.isPropertyAccessExpression(parent.left) && COLOR_PROP_JS.test(parent.left.name.text)) {
        return true
      }
    }
    if (ts.isJsxAttribute(parent) && SVG_COLOR_ATTR.test(parent.name.text)) {
      return true
    }
    if (
      ts.isConditionalExpression(parent) ||
      ts.isParenthesizedExpression(parent) ||
      ts.isTemplateExpression(parent) ||
      ts.isTemplateSpan(parent) ||
      ts.isBinaryExpression(parent) ||
      ts.isJsxExpression(parent)
    ) {
      current = parent
      continue
    }
    break
  }
  return false
}

/** 扫描 TS/TSX 字符串字面量与 setProperty 调用，精准捕获硬编码色值及覆写全局主题变量。 */
function inspectTsFile(ts, content, filePath, relFile) {
  const colorViolations = []
  const structuralErrors = []
  const source = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true)

  const record = (node, hit) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
    colorViolations.push({
      file: relFile,
      line: line + 1,
      detail: `包含硬编码颜色 "${hit}"`
    })
  }

  function checkText(node, text) {
    const trimmed = text.trim()
    if (!trimmed) return

    if (HEX_COLOR_EXACT.test(trimmed)) {
      record(node, trimmed)
      return
    }

    const inStyle = isColorStyleContext(ts, node)
    const looksLikeInlineCss = /(?:^|;)\s*[a-z-]+\s*:/i.test(text)
    if (inStyle || looksLikeInlineCss) {
      const hits = findColorLiteralsInCssValue(text, inStyle)
      for (const hit of hits) record(node, hit)
      return
    }

    for (const match of text.matchAll(COLOR_FUNC_GLOBAL)) {
      record(node, match[0].trim())
    }
  }

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'setProperty' &&
      node.arguments.length >= 1
    ) {
      const varName = stringLiteralValue(ts, node.arguments[0])
      if (varName && GLOBAL_THEME_VAR_OVERRIDE.test(varName)) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
        structuralErrors.push(
          `${relFile}:${line + 1} 禁止在业务代码中动态覆写全局主题变量 ${varName}；全局配色由 web/shared/store/theme.ts 统一管理。`
        )
      }
    }
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      // 跳过 import / export 模块路径字符串。
      if (
        !ts.isImportDeclaration(node.parent) &&
        !ts.isExportDeclaration(node.parent) &&
        !ts.isExternalModuleReference(node.parent)
      ) {
        checkText(node, node.text)
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(source)
  return { colorViolations, structuralErrors }
}

function checkLocalThemeModules(root, errors) {
  const forbidden = [
    'src/theme',
    'src/theme.ts',
    'src/theme.tsx',
    'src/theme.js',
    'src/theme.mjs',
    'src/theme.css',
    'src/store/theme.ts',
    'src/store/theme.tsx',
    'src/store/theme.js',
    'src/store/theme.mjs',
    'src/components/ThemeBoundary.tsx',
    'src/components/ThemeBoundary.ts'
  ]
  for (const rel of forbidden) {
    if (existsSync(join(root, rel))) {
      errors.push(
        `禁止在业务前端维护本地主题模块 ${rel}；请统一复用 @shared/theme/、@shared/store/theme 与 @shared/components/ThemeBoundary。`
      )
    }
  }
}

function checkEntryWiring(ts, root, errors) {
  const entryCandidates = ['src/main.tsx', 'src/main.ts', 'src/App.tsx', 'src/App.ts']
  const existing = entryCandidates.map((rel) => join(root, rel)).filter((file) => existsSync(file))
  if (existing.length === 0) {
    errors.push('未找到前端入口文件（src/main.tsx 或 src/App.tsx），无法校验共享主题接入。')
    return
  }

  let hasSharedCss = false
  let hasThemeBoundaryImport = false
  let hasThemeBoundaryJsx = false
  let hasHolderRender = false
  let hasHolderRenderThemeBoundary = false

  function containsIdentifier(node, name) {
    let found = false
    function walk(current) {
      if (found) return
      if (ts.isIdentifier(current) && current.text === name) {
        found = true
        return
      }
      ts.forEachChild(current, walk)
    }
    walk(node)
    return found
  }

  for (const file of existing) {
    const content = readFileSync(file, 'utf8')
    const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true)
    let boundaryName = 'ThemeBoundary'
    function visit(node) {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const spec = node.moduleSpecifier.text
        if (spec === '@shared/index.css') hasSharedCss = true
        if (spec === '@shared/components/ThemeBoundary') {
          hasThemeBoundaryImport = true
          if (node.importClause?.name) boundaryName = node.importClause.name.text
        }
      }
      if (
        (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
        ts.isIdentifier(node.tagName) &&
        node.tagName.text === boundaryName
      ) {
        hasThemeBoundaryJsx = true
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'config' &&
        ts.isIdentifier(node.expression.expression) &&
        node.expression.expression.text === 'ConfigProvider'
      ) {
        for (const arg of node.arguments) {
          if (!ts.isObjectLiteralExpression(arg)) continue
          for (const prop of arg.properties) {
            if (
              (ts.isPropertyAssignment(prop) || ts.isMethodDeclaration(prop)) &&
              propNameText(ts, prop.name) === 'holderRender'
            ) {
              hasHolderRender = true
              const body = ts.isPropertyAssignment(prop) ? prop.initializer : prop.body
              if (body && containsIdentifier(body, boundaryName)) {
                hasHolderRenderThemeBoundary = true
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }

  if (!hasSharedCss) {
    errors.push('入口文件未导入 @shared/index.css，请在 src/main.tsx 中引入共享全局样式。')
  }
  if (!hasThemeBoundaryImport || !hasThemeBoundaryJsx) {
    errors.push(
      '入口文件未从 @shared/components/ThemeBoundary 导入并渲染 <ThemeBoundary>，请使用共享主题容器包裹应用。'
    )
  }
  if (!hasHolderRender || !hasHolderRenderThemeBoundary) {
    errors.push(
      '入口文件未在 ConfigProvider.config({ holderRender }) 中使用 ThemeBoundary 包裹静态弹层，静态消息与确认框可能无法继承统一主题。'
    )
  }
}

function checkIndexHtml(root, spec, errors) {
  const htmlFile = join(root, 'index.html')
  if (!existsSync(htmlFile)) return
  const html = readFileSync(htmlFile, 'utf8')
  const lower = html.toLowerCase()

  if (!/<body\b[^>]*\bdata-app=(["'])([a-z][a-z0-9-]*)\1/i.test(html)) {
    errors.push(
      'index.html 的 <body> 缺少有效的 data-app 标识（如 <body data-app="base">），用于隔离各前端系统的最近访问与列表偏好存储。'
    )
  }
  if (!html.includes(spec.themeKey)) {
    errors.push(
      `index.html 首屏脚本缺少与 web/shared/store/theme.ts 一致的主题存储键 "${spec.themeKey}"。`
    )
  }
  if (!lower.includes(spec.lightBackground.toLowerCase())) {
    errors.push(
      `index.html 首屏浅色底色与 web/shared/theme/palette.ts 不一致，应使用 ${spec.lightBackground}。`
    )
  }
  if (!lower.includes(spec.darkBackground.toLowerCase())) {
    errors.push(
      `index.html 首屏深色底色与 web/shared/theme/palette.ts 不一致，应使用 ${spec.darkBackground}。`
    )
  }

  const allowed = new Set([spec.lightBackground.toLowerCase(), spec.darkBackground.toLowerCase()])
  for (const styleMatch of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = styleMatch[1] ?? ''
    const { colorViolations, structuralErrors } = inspectCssFile(css, 'index.html')
    errors.push(...structuralErrors)
    for (const violation of colorViolations) {
      const literal = violation.detail.match(/"([^"]+)"/)?.[1]?.toLowerCase()
      if (!literal || !allowed.has(literal)) {
        errors.push(
          `index.html <style> 包含未对齐共享色板的颜色：${violation.detail}（仅允许共享底色 ${spec.lightBackground} / ${spec.darkBackground}）。`
        )
      }
    }
  }
}

function checkSharedTheme(ts, sharedDir, errors) {
  const files = collectFiles(sharedDir).filter((file) => {
    const ext = extname(file)
    if (ext !== '.css' && ext !== '.ts' && ext !== '.tsx') return false
    const rel = toPosix(relative(sharedDir, file))
    return !SHARED_THEME_ALLOWLIST.has(rel)
  })
  for (const file of files) {
    const rel = `shared/${toPosix(relative(sharedDir, file))}`
    const content = readFileSync(file, 'utf8')
    const { colorViolations, structuralErrors } = file.endsWith('.css')
      ? inspectCssFile(content, rel)
      : inspectTsFile(ts, content, file, rel)
    errors.push(...structuralErrors)
    if (colorViolations.length > 0) {
      const sample = colorViolations
        .slice(0, 5)
        .map((item) => `  - ${item.file}:${item.line} ${item.detail}`)
        .join('\n')
      const extra =
        colorViolations.length > 5 ? `\n  - ... 其余 ${colorViolations.length - 5} 处` : ''
      errors.push(
        `${rel} 检测到 ${colorViolations.length} 处硬编码颜色（公共组件目录禁止硬编码颜色）：\n${sample}${extra}\n  ${FIX_HINT}`
      )
    }
  }
}

function readBaseline(baselinePath, app) {
  if (!baselinePath || !existsSync(baselinePath)) return {}
  const parsed = JSON.parse(readFileSync(baselinePath, 'utf8'))
  const appBaseline = parsed[app]
  return appBaseline && typeof appBaseline === 'object' ? appBaseline : {}
}

/** 校验指定前端项目的主题一致性，返回扫描的文件数和违规汇总。 */
export function checkTheme(
  root = process.cwd(),
  { baselinePath = DEFAULT_BASELINE_PATH, sharedDir = SHARED_DIR } = {}
) {
  const ts = loadTypeScript(root)
  const spec = readSharedThemeSpec(ts, sharedDir)
  const app = basename(root)
  const srcDir = join(root, 'src')
  const errors = []

  checkLocalThemeModules(root, errors)
  checkEntryWiring(ts, root, errors)
  checkIndexHtml(root, spec, errors)
  checkSharedTheme(ts, sharedDir, errors)

  const files = collectFiles(srcDir).filter((file) => {
    const ext = extname(file)
    return ext === '.css' || ext === '.ts' || ext === '.tsx'
  })

  const colorViolationsByFile = new Map()
  for (const file of files) {
    const relFile = toPosix(relative(root, file))
    const content = readFileSync(file, 'utf8')
    if (file.endsWith('.css')) {
      const { colorViolations, structuralErrors } = inspectCssFile(content, relFile)
      errors.push(...structuralErrors)
      if (colorViolations.length > 0) colorViolationsByFile.set(relFile, colorViolations)
    } else {
      const { colorViolations, structuralErrors } = inspectTsFile(ts, content, file, relFile)
      errors.push(...structuralErrors)
      if (colorViolations.length > 0) colorViolationsByFile.set(relFile, colorViolations)
    }
  }

  const baseline = readBaseline(baselinePath, app)
  const checkedBaselineFiles = new Set()

  for (const [relFile, list] of [...colorViolationsByFile.entries()].sort(([a], [b]) =>
    a.localeCompare(b)
  )) {
    const quota = baseline[relFile] ?? 0
    if (relFile in baseline) checkedBaselineFiles.add(relFile)
    if (list.length > quota) {
      const sample = list
        .slice(0, 5)
        .map((item) => `  - ${item.file}:${item.line} ${item.detail}`)
        .join('\n')
      const extra = list.length > 5 ? `\n  - ... 其余 ${list.length - 5} 处` : ''
      errors.push(
        `${relFile} 检测到 ${list.length} 处硬编码颜色（允许存量配额 ${quota}）：\n${sample}${extra}\n  ${FIX_HINT}`
      )
    } else if (list.length < quota) {
      errors.push(
        `${relFile} 硬编码颜色已降至 ${list.length} 处（基线配额为 ${quota}），请同步收紧 web/scripts/theme-baseline.json。`
      )
    }
  }

  for (const [relFile, quota] of Object.entries(baseline)) {
    if (checkedBaselineFiles.has(relFile)) continue
    if (quota > 0) {
      errors.push(
        `${relFile} 已无硬编码颜色（基线配额为 ${quota}），请从 web/scripts/theme-baseline.json 中移除该记录。`
      )
    }
  }

  if (errors.length > 0) {
    throw new Error(`主题一致性检查未通过（${app}）：\n` + errors.join('\n\n'))
  }

  return {
    app,
    checkedFiles: files.length,
    baselineFiles: checkedBaselineFiles.size
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command = 'check'] = process.argv.slice(2)
  if (command !== 'check') {
    console.error('用法：node ../scripts/theme.mjs check')
    process.exit(1)
  }
  try {
    const result = checkTheme(process.cwd())
    console.log(`主题一致性检查通过（${result.app}，共扫描 ${result.checkedFiles} 个源码文件）`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
