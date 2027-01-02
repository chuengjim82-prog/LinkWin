import { test, expect } from '@playwright/test'
test('异常跟进保留异常并展示处理记录', async ({ page }) => {
  test.setTimeout(90000)
  const reply = (route, data) => route.fulfill({ json: { code: 0, data } })
  const menus = [
    {
      id: 1,
      menuCode: 'fmis.fins',
      menuName: '工作台',
      menuUrl: '',
      children: [
        {
          id: 2,
          menuCode: 'fmis.fins-desk',
          menuName: '异常跟进',
          menuUrl: '/fins/desk',
          children: []
        }
      ]
    }
  ]
  await page.route('**/base/api/auth/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').at(-1)
    return reply(
      route,
      { menus, languages: [], 'language-resources': {} }[key] ?? {
        userName: 'test',
        nickName: 'demo',
        token: 'mock',
        expiresIn: 3600,
        langCode: 'zh',
        language: 1
      }
    )
  })
  await page.route('**/base/api/msg/**', (route) => reply(route, 0))
  let saved
  await page.route('**/fmis/api/fins/desk**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      saved = req.postDataJSON()
      return reply(route, 1)
    }
    const history = new URL(req.url()).searchParams.get('history') === 'true'
    return reply(route, {
      total: 1,
      items: [
        {
          id: history ? 1 : 8,
          orderNo: 'SEA-108',
          status: 'Unbound',
          note: saved?.note,
          handledBy: saved ? 'demo' : null
        }
      ]
    })
  })
  await page.goto('/fins/desk')
  await expect(page.getByText('订单未绑定结算公司').first()).toBeVisible({ timeout: 40000 })
  const bar = await page.locator('.ant-tabs-nav').boundingBox()
  const tabs = await page.locator('.ant-tabs-nav-wrap').boundingBox()
  const search = await page.locator('form:has([data-action="query"])').boundingBox()
  expect(search.y - bar.y - bar.height).toBeCloseTo(12, 0)
  expect(tabs.x).toBeCloseTo(search.x, 0)
  expect(tabs.x + tabs.width).toBeCloseTo(search.x + search.width, 0)
  await page.getByRole('button', { name: '跟进', exact: true }).click()
  const drawer = page.getByRole('dialog')
  await drawer.locator('textarea').first().fill('已联系业务员')
  await drawer.locator('button[type="submit"]').click()
  await expect(drawer).toBeHidden()
  expect(saved).toMatchObject({ orderId: 8, reason: 'Unbound', note: '已联系业务员' })
  await expect(page.getByText('已联系业务员').first()).toBeVisible()
  await page.getByRole('tab', { name: '跟进记录' }).click()
  await expect(page.getByText('已联系业务员').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '跟进', exact: true })).toHaveCount(0)
})
