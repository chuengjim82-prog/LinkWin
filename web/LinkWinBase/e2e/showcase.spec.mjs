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

test('已登录时可直接访问组件手册且不会生成虚拟菜单', async ({ context, page }) => {
  await installWorkspace(context)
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
    await expect(main).toHaveCSS('padding', '12px')
    await noPageOverflow(page)
    await page.setViewportSize(viewport)
  }
  await main.getByRole('button', { name: /更多设置/ }).click()
  await main.getByPlaceholder('请输入备注').fill('test')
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
  await main
    .locator('form')
    .getByRole('button', { name: /重\s*置/ })
    .click()
  await expect(query).toHaveValue('')
  await expect(main.getByRole('status')).toHaveText('清关、派送')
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
  await search.fill('MenuTools')
  await main.getByRole('button', { name: /菜单布局/ }).click()
  await page.getByRole('menuitem', { name: '宽松布局' }).click()
  await main.getByRole('button', { name: '搜索菜单' }).click()
  const menuSearch = page.getByRole('combobox', { name: '搜索菜单' })
  await menuSearch.fill('权限')
  await menuSearch.press('Enter')
  await expect(main.getByRole('status')).toHaveText('宽松布局 · /auth/users')
  await expect(page).toHaveURL(/#\/dev\/components/)
  await noPageOverflow(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  for (const name of [
    'ContinueAdding',
    'FormSection',
    'EditorDrawer',
    'MultiLangInput',
    'MultiLangText',
    'DataList',
    'SearchBar',
    'DataListLayout',
    'ListActions',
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
    'CountrySelect',
    'CitySelect',
    'UploadConfirmDialog'
  ]) {
    await search.fill(name)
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
    await noPageOverflow(page)
  }
  await search.fill('MissingExample')
  await expect(main.getByText('没有匹配的组件')).toBeVisible()
})
