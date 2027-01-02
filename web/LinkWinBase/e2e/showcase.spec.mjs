import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

function developerGroup() {
  return {
    id: 304,
    parentId: 0,
    menuName: '开发管理',
    menuUrl: '',
    menuIcon: 'CodeOutlined',
    children: [
      { id: 305, menuName: '组件展示', menuUrl: '/dev/components' },
      { id: 317, menuName: '组件手册', menuUrl: '/dev/component-guide' }
    ].map((item) => ({
      ...item,
      parentId: 304,
      menuIcon: '',
      children: []
    }))
  }
}

test('组件展示与手册使用普通数据库菜单，无需管理员或日志入口', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus.push(developerGroup())
  await loginWorkspace(page)
  await page.goto('/#/dev/components')
  await page.reload()
  await expect(page.getByLabel('搜索组件')).toBeVisible({ timeout: 20000 })
  if (page.viewportSize().width >= 768) {
    await expect(page.getByRole('menuitem', { name: '组件展示' })).toHaveCount(1)
    await page.getByRole('menuitem', { name: '组件手册' }).click()
  } else await page.getByRole('link', { name: /查看组件手册/ }).click()
  await expect(page.getByRole('heading', { name: '组件手册' })).toBeVisible()
  await page.getByLabel('搜索组件').fill('ContinueAdding')
  await expect(page.getByText('web/shared/components/ContinueAdding.tsx')).toBeVisible()
  await expect(page.getByText('checked', { exact: true })).toBeVisible()
  await noPageOverflow(page)
  await page.getByRole('link', { name: /查看交互预览/ }).click()
  await expect(page.getByRole('checkbox', { name: '保存后继续新增' })).toBeVisible()
})

test('系统切换预览在新标签页打开组件手册', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus.push(developerGroup())
  await loginWorkspace(page)
  await page.goto('/#/dev/components?component=SystemSwitch')
  await page.getByRole('main').getByRole('button', { name: '切换系统' }).click()
  const opened = context.waitForEvent('page')
  await page.getByRole('menuitem', { name: '组件手册（模拟）' }).click()
  const tab = await opened
  await expect(tab).toHaveURL('/#/dev/component-guide?component=SystemSwitch')
  await expect(tab.getByRole('heading', { name: '组件手册' })).toBeVisible({ timeout: 20000 })
  await expect(page).toHaveURL('/#/dev/components?component=SystemSwitch')
})

test('已登录时可直接访问组件手册且不会生成虚拟菜单', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  // 仅授权手册本身，验证直达页面时不会额外生成“开发管理”分组。
  menus.push({ ...developerGroup().children[1], parentId: 0 })
  await loginWorkspace(page)
  await page.goto('/#/dev/component-guide')
  await expect(page.getByRole('heading', { name: '组件手册' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: '开发管理' })).toHaveCount(0)
})
test('组件展示可搜索、交互、查看参数和源码', async ({ context, page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value) => {
          globalThis.exampleCode = value
        }
      }
    })
  })
  const { menus } = await installWorkspace(context)
  menus.push(developerGroup())
  await loginWorkspace(page)
  if (page.viewportSize().width >= 768)
    await page.getByRole('menuitem', { name: '组件展示' }).click()
  else await page.goto('/#/dev/components')
  const main = page.getByRole('main')
  const search = main.getByLabel('搜索组件')
  await expect(search).toBeVisible()
  if (page.viewportSize().width >= 768) {
    const showcase = main.getByRole('region', { name: '组件展示' })
    await expect(main).toHaveCSS('padding', '0px')
    await expect(showcase).toHaveCSS('gap', '0px')
    await expect(showcase.locator('aside')).toHaveCSS('border-radius', '0px')
    await expect(showcase.locator('article')).toHaveCSS('border-radius', '0px')
    const viewport = page.viewportSize()
    await page.setViewportSize({ width: 981, height: 1221 })
    await expect(showcase.locator('aside')).toHaveCSS('border-inline-end-width', '1px')
    await page.screenshot({ path: testInfo.outputPath('showcase-light.png') })
    await page.setViewportSize({ width: 768, height: 900 })
    await expect(showcase.locator('aside')).toHaveCSS('border-bottom-width', '1px')
    await expect(main).toHaveCSS('padding', '0px')
    await noPageOverflow(page)
    await page.setViewportSize({ width: 767, height: 900 })
    await expect(main).toHaveCSS('padding', '0px')
    await noPageOverflow(page)
    await page.setViewportSize(viewport)
  }
  await main.getByRole('button', { name: /更多设置/ }).click()
  await main.getByPlaceholder('请输入备注').fill('test')
  await search.fill('PageTabs')
  const tabs = main.getByRole('group', { name: '示例状态' })
  await tabs.getByRole('tab', { name: '待确认' }).click()
  await expect(tabs.getByRole('tabpanel')).toContainText('待确认订单共 1 笔')
  await expect(tabs.getByRole('tablist')).toHaveCSS('padding-inline-start', '12px')
  await expect(tabs.getByRole('tablist')).toHaveCSS('margin-bottom', '0px')
  await noPageOverflow(page)
  await search.fill('SearchBar')
  const query = main.getByRole('textbox', { name: '关键字' })
  await query.fill('清关')
  await query.press('Enter')
  await expect(main.getByRole('status')).toHaveText('清关')
  await query.fill('派送')
  await expect(main.getByRole('status')).toHaveText('派送')
  await query.fill('清关')
  await main.getByRole('button', { name: '查询', exact: true }).click()
  await expect(main.getByRole('status')).toHaveText('清关')
  const reset = main.locator('form').getByRole('button', { name: '重置', exact: true })
  await expect(reset.locator('.anticon-reload')).toBeVisible()
  await expect(reset).toHaveAttribute('type', 'button')
  await reset.click()
  await expect(query).toHaveValue('')
  await expect(main.getByRole('status')).toHaveText('清关、派送')
  await noPageOverflow(page)
  await search.fill('ResetButton')
  const example = main.getByRole('textbox', { name: '示例关键字' })
  await example.fill('清关')
  await main.locator('[data-action="reset"]').last().click()
  await expect(example).toHaveValue('')
  await noPageOverflow(page)
  await search.fill('continueadding')
  const check = main.getByRole('checkbox')
  await check.check()
  await main.getByRole('button', { name: /重\s*置/ }).click()
  await expect(check).not.toBeChecked()
  await main.getByRole('button', { name: '复制代码' }).click()
  expect(await page.evaluate(() => globalThis.exampleCode)).toContain(
    "import ContinueAdding from '@shared/components/ContinueAdding'"
  )
  await main.getByRole('tab', { name: '常用参数' }).click()
  await expect(main.getByText('checked', { exact: true })).toBeVisible()
  await search.fill('MenuDirectory')
  const menuFilter = main.getByRole('textbox', { name: '筛选功能' })
  await menuFilter.fill('资料 国家')
  await menuFilter.press('Enter')
  await expect(main.locator('span[role=status]')).toHaveText('/basc/country')
  await search.fill('CurrencyInput')
  const currency = main.getByRole('combobox', { name: '币种编码' })
  await currency.fill('us')
  await expect(currency).toHaveValue('US')
  await page.getByText('USD - 美元', { exact: true }).click()
  await expect(currency).toHaveValue('USD')
  await expect(main.getByRole('status')).toHaveText('USD')
  await currency.fill('沙币')
  await page.getByText('SAR - 沙币', { exact: true }).click()
  await expect(currency).toHaveValue('SAR')
  await search.fill('DataList')
  const heading = main.getByRole('columnheader', { name: /操作/ })
  if (page.viewportSize().width >= 768) {
    const row = main.locator('tr[data-row-key]').first()
    await row.locator('td').first().click()
    await expect(row).toHaveAttribute('aria-selected', 'true')
    await expect(heading.getByRole('button', { name: '列设置' })).toBeVisible()
    await heading.getByRole('button', { name: '统计' }).click()
    await expect(page.getByText('匹配服务数 2')).toBeVisible()
  } else {
    await expect(main.getByRole('button', { name: '统计' })).toHaveCount(0)
  }
  await search.fill('ColumnSettings')
  const toggleColumns = main.getByRole('button', { name: '列设置', exact: true })
  await toggleColumns.click()
  await page.getByRole('checkbox', { name: '编码' }).uncheck()
  await expect(page.getByRole('checkbox', { name: '名称' })).toBeDisabled()
  await expect(main.getByRole('status')).toHaveText('清关')
  await page.getByRole('button', { name: '显示全部' }).click()
  await expect(main.getByRole('status')).toHaveText('清关 · HYCG')
  if (page.viewportSize().width < 768)
    await page.getByRole('dialog').getByRole('button', { name: '关闭' }).last().click()
  else await toggleColumns.click()
  await search.fill('MenuTools')
  await main.getByRole('button', { name: /菜单布局/ }).click()
  await page.getByRole('menuitem', { name: '宽松布局' }).click()
  await main.getByRole('button', { name: '搜索菜单' }).click()
  const menuSearch = page.getByRole('combobox', { name: '搜索菜单' })
  await menuSearch.fill('权限')
  const popup = page.getByRole('dialog', { name: '搜索菜单' })
  await popup.getByRole('button', { name: '收藏 · 用户', exact: true }).click()
  await expect(popup.getByRole('button', { name: '取消收藏 · 用户' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(menuSearch).toHaveValue('权限')
  await menuSearch.press('Enter')
  await expect(main.getByRole('status')).toHaveText('宽松布局 · /auth/user')
  await expect(page).toHaveURL(/#\/dev\/components/)
  await noPageOverflow(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await search.fill('UploadConfirmDialog')
  const picker = page.waitForEvent('filechooser')
  await main.getByRole('button', { name: '上传示例文件' }).click()
  await (
    await picker
  ).setFiles({ name: 'example.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') })
  const confirmation = page.getByRole('dialog', { name: '文件上传确认' })
  await expect(confirmation).toContainText('example.pdf')
  await confirmation.getByRole('button', { name: '模拟确认' }).click()
  await expect(confirmation).toBeHidden()
  for (const name of [
    'ContinueAdding',
    'FormSection',
    'EditorDrawer',
    'MultiLangInput',
    'MultiLangText',
    'DataList',
    'ResetButton',
    'SearchBar',
    'DataListLayout',
    'ListActions',
    'ColumnSettings',
    'Workspace',
    'HeaderBar',
    'LoginLayout',
    'MenuDirectory',
    'MenuTools',
    'ThemeBoundary',
    'ThemeSwitch',
    'LanguageSwitcher',
    'SystemSwitch',
    'RemoteEntitySelect',
    'DepartmentSelect',
    'UserSelect',
    'IconPicker',
    'IconGlyph',
    'PageErrorBoundary',
    'CurrencyInput',
    'BjResults',
    'CountrySelect',
    'CitySelect',
    'UploadConfirmDialog'
  ]) {
    await search.fill(name)
    if (name === 'CurrencyInput' || name === 'BjResults') {
      await main.getByRole('tab', { name: '使用示例' }).click()
      await expect(main.getByRole('tabpanel').locator('pre')).toContainText(
        '@/components/Quote/' + name
      )
    }
    if (process.env.SHOWCASE_PRODUCTION === '1') {
      await expect(main.getByRole('tab', { name: '源码' })).toHaveCount(0)
      await main.getByRole('tab', { name: '使用示例' }).click()
      await expect(main.getByRole('tabpanel').locator('pre')).toContainText(name)
      await noPageOverflow(page)
      continue
    }
    await main.getByRole('tab', { name: '源码' }).click()
    await expect(main.getByRole('tabpanel').locator('pre')).toContainText(
      (name === 'PageErrorBoundary' ? 'class ' : 'function ') + name
    )
    if (name === 'UploadConfirmDialog') {
      await expect(main.getByRole('tabpanel').locator('pre')).toContainText(
        'function useFilePicker'
      )
      await expect(main.getByRole('tabpanel').locator('pre')).toContainText(
        'function useUploadSelection'
      )
    }
    await noPageOverflow(page)
  }
  await search.fill('MissingExample')
  await expect(main.getByText('没有匹配的组件')).toBeVisible()
})

test('布局接入示意和手册指向同一份共享源码，不触发真实业务操作', async ({ page, context }) => {
  const { calls, menus } = await installWorkspace(context)
  menus.push(developerGroup())
  await loginWorkspace(page)
  await page.goto('/#/dev/components?component=Workspace')
  const main = page.getByRole('main')
  const search = main.getByLabel('搜索组件')
  const regions = main.getByRole('group', { name: '布局区域' })
  const params = main.getByLabel('区域参数')
  await expect(regions).toBeVisible()
  if (page.viewportSize().width > 900) {
    const active = main
      .getByRole('navigation', { name: '组件目录' })
      .locator('[aria-current="true"]')
    await expect(active).toHaveText('工作区布局')
    await expect(active).toBeInViewport({ ratio: 1 })
  }
  const count = calls.length
  for (const [layout, area, parameter] of [
    ['Workspace', '侧栏导航', 'menus[].isExpand'],
    ['Workspace', '业务内容', 'children'],
    ['Workspace', '品牌和账号', 'onChangePassword'],
    ['HeaderBar', '当前位置', 'trail'],
    ['HeaderBar', '账号', 'onChangePassword'],
    ['LoginLayout', '场景配图', 'image']
  ]) {
    await search.fill(layout)
    const button = regions.getByRole('button', { name: area })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(params.getByText(parameter, { exact: true })).toBeVisible()
    await expect(main.locator('input[type="password"]')).toHaveCount(0)
    await noPageOverflow(page)
    await main.getByRole('link', { name: /查看组件手册/ }).click()
    await expect(main.getByText('web/shared/layouts/' + layout + '.tsx')).toBeVisible()
    await expect(main.locator('pre')).toContainText('@shared/layouts/' + layout)
    await main.getByRole('link', { name: /查看交互预览/ }).click()
    await expect(regions).toBeVisible()
  }
  expect(calls.slice(count).filter(({ method }) => method !== 'GET')).toEqual([])
})
