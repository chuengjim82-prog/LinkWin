import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace } from './helpers/workspace.mjs'

for (const [profile, deniedActions] of [
  ['只读', ['create', 'edit', 'delete']],
  ['可编辑', ['create', 'delete']],
  ['完整操作', []]
]) {
  test('公司权限 · ' + profile, async ({ page, context }) => {
    const { menus } = await installWorkspace(context)
    const company = menus[0].children.find((item) => item.menuUrl === '/basc/companies')
    company.deniedActions = deniedActions
    await loginWorkspace(page)
    await page.goto('/#' + company.menuUrl)
    await expect(page.getByText('演示公司', { exact: true }).first()).toBeVisible()
    for (const [action, name] of [
      ['create', '新增'],
      ['edit', '编辑'],
      ['delete', '删除']
    ]) {
      const button = page.getByRole('button', { name, exact: true })
      if (deniedActions.includes(action)) await expect(button).toHaveCount(0)
      else await expect(button.first()).toBeEnabled()
    }
  })
}
