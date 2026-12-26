import { test, expect } from '@playwright/test'
test('通用列表打开编辑表单并提交多行备注', async ({ page }) => {
  let saved
  await page.route(
    (url) => /^\/(base\/|bzss\/)?api\//.test(url.pathname),
    (route) => {
      const req = route.request()
      const url = new URL(req.url())
      let data = { items: [], total: 0 }
      if (url.pathname.endsWith('/refresh'))
        data = { token: 'mock', userName: 'test', nickName: '测试', expiresIn: 3600 }
      if (url.pathname.endsWith('/menus')) data = []
      if (url.pathname.endsWith('/basc/currencies'))
        data = {
          items: [{ id: 1, code: 'USD', names: { zh: '美元' }, symbol: '$', remark: '初始' }],
          total: 1
        }
      if (req.method() === 'PUT') {
        saved = req.postDataJSON()
        data = null
      }
      return route.fulfill({ json: { code: 0, data } })
    }
  )
  await page.goto('/#/basc/currencies')
  await page.getByRole('button', { name: '编辑', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('input[lang=zh]')).toHaveValue('美元')
  await dialog.locator('textarea').fill('第一行\n第二行')
  await dialog.locator('.ant-drawer-footer .ant-btn-primary').click()
  await expect.poll(() => saved?.names?.zh).toBe('美元')
  await expect.poll(() => saved?.remark).toBe('第一行\n第二行')
})
