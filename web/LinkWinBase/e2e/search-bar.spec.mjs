import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace } from './helpers/workspace.mjs'

test('文件夹查询框铺满单行，输入法选词完成后自动查询，清空恢复列表', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus[0].children.push({
    id: 921,
    parentId: 1000,
    menuName: '文件夹',
    menuUrl: '/file/areas',
    menuIcon: '',
    children: []
  })
  const queries = []
  let release
  const slow = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/api/file/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/areas')) queries.push(url.searchParams.get('keyword') || '')
    if (url.searchParams.get('keyword') === '文件') await slow
    return route.fulfill({
      json: { code: 0, data: url.pathname.endsWith('/list') ? [] : { items: [], total: 0 } }
    })
  })
  await loginWorkspace(page)
  await page.goto('/#/file/areas')
  const input = page.getByRole('textbox', { name: '关键字' })
  const bar = page.locator('main form').filter({ has: input })
  await expect(input).toBeVisible()
  await expect.poll(() => queries.length).toBeGreaterThan(0)
  const wrapper = bar.locator('.ant-input-affix-wrapper')
  const height = page.viewportSize().width < 768 ? 44 : 40
  await expect(wrapper).toHaveCSS('border-radius', '10px')
  const field = await wrapper.boundingBox()
  expect(field.height).toBe(height)
  const buttons = await bar.getByRole('button').all()
  expect(buttons).toHaveLength(3)
  for (const button of buttons) {
    await expect(button).toHaveCSS('border-radius', '10px')
    const rect = await button.boundingBox()
    expect(rect.height).toBe(height)
    expect(Math.abs(rect.y + rect.height / 2 - field.y - field.height / 2)).toBeLessThan(3)
  }
  const first = await buttons[0].boundingBox()
  expect(first.x - field.x - field.width).toBeLessThanOrEqual(9)
  expect(field.width).toBeGreaterThan(80)
  expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await input.dispatchEvent('compositionstart')
  await input.fill('wen')
  await page.waitForTimeout(400)
  expect(queries).not.toContain('wen')
  await input.fill('文件')
  await input.dispatchEvent('compositionend')
  await expect.poll(() => queries.at(-1)).toBe('文件')
  try {
    await input.fill('文件夹')
    await bar.dispatchEvent('submit')
    await expect.poll(() => queries.at(-1)).toBe('文件夹')
  } finally {
    release()
  }
  await input.fill('')
  await expect.poll(() => queries.at(-1)).toBe('')
})
