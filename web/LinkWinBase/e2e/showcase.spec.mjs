import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

test('组件展示要求开发菜单权限', async ({ context, page }) => {
  await installWorkspace(context)
  await loginWorkspace(page)
  await page.goto('/#/dev/components')
  await expect(page.getByText('无权查看组件展示')).toBeVisible()
  await expect(page.getByLabel('搜索组件')).toHaveCount(0)
})
test('组件展示可搜索、交互、查看参数和源码', async ({ context, page }) => {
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
  menus.push({
    id: 9000000000,
    parentId: 0,
    menuName: '开发管理',
    menuUrl: '',
    menuIcon: 'CodeOutlined',
    children: [
      {
        id: 9000000001,
        parentId: 9000000000,
        menuName: '组件展示',
        menuUrl: '/dev/components',
        menuIcon: 'AppstoreOutlined',
        children: []
      }
    ]
  })
  await loginWorkspace(page)
  if (page.viewportSize().width >= 768)
    await page.getByRole('menuitem', { name: '组件展示' }).click()
  else await page.goto('/#/dev/components')
  const main = page.getByRole('main')
  const search = main.getByLabel('搜索组件')
  await expect(search).toBeVisible()
  await main.getByRole('button', { name: /更多设置/ }).click()
  await main.getByPlaceholder('请输入备注').fill('test')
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
    'DataListLayout',
    'ListActions',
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
    await main.getByRole('tab', { name: '源码' }).click()
    await expect(main.getByRole('tabpanel').locator('pre')).toContainText(
      (name === 'PageErrorBoundary' ? 'class ' : 'function ') + name
    )
    await noPageOverflow(page)
  }
  await search.fill('MissingExample')
  await expect(main.getByText('没有匹配的组件')).toBeVisible()
})
