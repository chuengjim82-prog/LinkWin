import { test, expect } from '@playwright/test'

test('模块分组、类型继承、切换类型清空上级和数据文本保护', async ({ page }, testInfo) => {
  const areas = ['通用操作', '认证消息', '费用项目'].map((areaName, index) => ({
    id: index + 1,
    appsId: 0,
    parentId: 0,
    areaType: index + 1,
    areaName,
    areaCode: ['Buttons', 'Auth', 'Fees'][index],
    sortIndex: 1,
    hasTexts: index !== 1
  }))
  let saved
  await page.route(
    (url) => /^\/(base\/)?api\//.test(url.pathname),
    async (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      let data = []
      if (path.endsWith('/auth/refresh'))
        data = { token: 'fixture', userName: 'demo', nickName: '测试', expiresIn: 900 }
      if (path.endsWith('/language'))
        data = { apps: [{ id: 0, name: '公共模块' }], languages: [], areas }
      if (path.endsWith('/lang-item'))
        data = {
          total: 1,
          items: [
            {
              id: 9,
              areaId: 3,
              textName: '费用名称',
              textCode: 'Fee1',
              defaultVal: '运费',
              translations: {},
              sortIndex: 0
            }
          ]
        }
      if (path.endsWith('/lang-area')) {
        saved = req.postDataJSON()
        areas.push({ ...saved, id: 4 })
        data = 4
      }
      await route.fulfill({ json: { code: 0, data } })
    }
  )
  await page.goto('/#/basc/lang-item')
  const mobile = page.viewportSize().width < 768
  if (mobile)
    await page.getByRole('button', { name: '模块', exact: true }).click({ timeout: 30000 })
  const search = page.getByRole('textbox', { name: '搜索模块' })
  const expand = page.getByRole('button', { name: '全部展开', exact: true })
  const collapse = page.getByRole('button', { name: '全部收起', exact: true })
  const edit = page.getByLabel('编辑模块通用操作')
  await expect(expand).toBeEnabled({ timeout: 30000 })
  await expect(edit).toBeHidden()
  await page.screenshot({ path: testInfo.outputPath('modules-collapsed.png') })
  await search.fill('Buttons')
  await expect(edit).toBeVisible()
  await collapse.click()
  await expect(edit).toBeHidden()
  await expand.click()
  await expect(edit).toBeVisible()
  await search.clear()
  await expect(edit).toBeHidden()
  await expand.click()
  await expect(edit).toBeVisible()
  await expect(page.getByLabel('编辑模块费用项目')).toBeVisible()
  await collapse.click()
  await expect(edit).toBeHidden()
  await search.fill('不存在的模块')
  await expect(expand).toBeDisabled()
  await search.clear()
  await expand.click()
  await edit.click()
  await expect(page.getByRole('combobox', { name: '模块类型', exact: true })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByLabel('在认证消息下新增模块').click()
  const form = page.locator('#language-editor')
  await expect(form).toContainText('后台')
  await expect(form).toContainText('认证消息')
  await form.getByLabel('模块类型').click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: '前端' }).click()
  await expect(form).toContainText('顶级模块')
  await form.getByLabel('模块编码').fill('Test')
  await form.getByLabel('模块名称').fill('测试模块')
  await page.locator('button[form="language-editor"]').click()
  await expect.poll(() => saved).toMatchObject({ areaType: 1, appsId: 0, parentId: 0 })
  await expect(page.getByRole('region', { name: '语言维护' })).toContainText('测试模块')
  await page.getByRole('tab', { name: '数据', exact: true }).click()
  if (mobile) await page.getByRole('button', { name: '模块', exact: true }).click()
  await expect(page.getByLabel('编辑模块认证消息')).toHaveCount(0)
  await page.getByTitle('费用项目', { exact: true }).first().click()
  const panel = page.getByRole('region', { name: '语言维护' })
  await expect(panel.getByText('编辑译文')).toBeVisible()
  await panel.getByText('编辑译文').click()
  await expect(form.getByLabel('中文原文')).toHaveAttribute('readonly', '')
  await expect(form.getByLabel('中文原文')).toHaveValue('运费')
  await page.keyboard.press('Escape')
  await expect(panel.getByRole('button', { name: /删除|新增文本/ })).toHaveCount(0)
})
