import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow, success } from './helpers/workspace.mjs'
const pages = [
  ['ai-provider', 'AI 服务商'],
  ['ai-model', 'AI 模型管理'],
  ['ai-model-price', 'AI模型价格'],
  ['profile', '识别方案管理'],
  ['recognition', 'AI识别记录'],
  ['ai-usage', 'AI 费用统计']
]
async function installAiWorkspace(context) {
  const { menus } = await installWorkspace(context)
  menus.push({
    id: 3000,
    parentId: 0,
    menuName: 'AI 管理',
    menuUrl: '',
    menuIcon: 'RobotOutlined',
    children: pages.map(([key, menuName], i) => ({
      id: 3010 + i,
      parentId: 3000,
      menuName,
      menuUrl: '/ocrai/' + key,
      menuIcon: 'RobotOutlined',
      children: []
    }))
  })
}

test('登录回到 AI 模型页时 Docs 认证异常不会退出有效的管理后台会话', async ({ page, context }) => {
  await installAiWorkspace(context)
  await context.route('**/docs/api/ocrai/**', (route) => route.fulfill({ status: 401 }))
  await page.goto('/#/ocrai/ai-model')
  await page.getByLabel('用户名', { exact: true }).fill('ui-review')
  await page.getByLabel('密码', { exact: true }).fill('Mock-ui-password!')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByText(/文档服务认证失败/)).toBeVisible()
  await expect(page).toHaveURL(/#\/ocrai\/ai-model$/)
  await expect(page.getByRole('region', { name: 'AI 模型管理' })).toBeVisible()
  await page.goto('/#/home')
  await expect(page.getByRole('heading', { name: /^欢迎，/ })).toBeVisible()
})

test('AI识别记录按应用页签筛选，保留状态和关键字并回到第一页', async ({
  page,
  context
}, testInfo) => {
  await installAiWorkspace(context)
  const queries = []
  await context.route('**/docs/api/ocrai/recognition*', (route) => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams)
    queries.push(query)
    return route.fulfill({
      json: success({
        items: [{ id: 11, appId: Number(query.appId ?? 1), statusi: 2, modelName: 'Vision' }],
        total: 62
      })
    })
  })
  await loginWorkspace(page)
  await page.goto('/#/ocrai/recognition')
  const all = page.getByRole('tab', { name: '全部应用' })
  const business = page.getByRole('tab', { name: '业务系统' })
  const keyword = page.getByPlaceholder('任务、业务 ID、单据类型或创建人')
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(business).toBeVisible()
  await expect(page.getByRole('spinbutton', { name: '应用 ID' })).toHaveCount(0)
  await page.getByRole('combobox', { name: '状态' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '识别成功' }).click()
  await keyword.fill('Vision')
  await expect.poll(() => queries.at(-1)).toMatchObject({ keyword: 'Vision', status: '2' })
  await page.locator('.ant-pagination-next').click()
  await expect.poll(() => queries.at(-1)?.page).toBe('2')
  await business.click()
  await expect
    .poll(() => queries.at(-1))
    .toMatchObject({
      appId: '7',
      page: '1',
      status: '2',
      keyword: 'Vision'
    })
  await expect(business).toHaveAttribute('aria-selected', 'true')
  await noPageOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('recognition-tabs.png') })
  await all.click()
  await expect.poll(() => queries.at(-1)?.appId).toBeUndefined()
  await business.click()
  await expect.poll(() => queries.at(-1)?.appId).toBe('7')
  await page.getByRole('button', { name: '重置' }).click()
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(keyword).toHaveValue('')
  await expect.poll(() => queries.at(-1)?.status).toBeUndefined()
  expect(queries.at(-1)?.appId).toBeUndefined()
})

test('AI费用统计切换应用时汇总和明细使用相同的月份与关键字', async ({
  page,
  context
}, testInfo) => {
  await installAiWorkspace(context)
  const queries = {}
  await context.route('**/docs/api/ocrai/ai-usage*', handleUsage)
  await context.route('**/docs/api/ocrai/ai-usage/summary*', handleUsage)
  function handleUsage(route) {
    const url = new URL(route.request().url())
    const query = Object.fromEntries(url.searchParams)
    const summary = url.pathname.endsWith('/summary')
    queries[summary ? 'summary' : 'list'] = query
    const business = query.appId === '7'
    const row = {
      id: 1,
      appId: business ? 7 : 1,
      modelName: business ? 'Vision-BZSS' : 'Vision-BASE'
    }
    return route.fulfill({
      json: success(
        summary
          ? [
              {
                currency: 'CNY',
                amount: business ? 3.25 : 8.5,
                calls: 2,
                successes: 2,
                unpriced: 0,
                tokens: 90
              }
            ]
          : { items: [row], total: 1 }
      )
    })
  }
  await loginWorkspace(page)
  await page.goto('/#/ocrai/ai-usage')
  const all = page.getByRole('tab', { name: '全部应用' })
  const business = page.getByRole('tab', { name: '业务系统' })
  const keyword = page.getByPlaceholder('任务 ID、模型、服务商或单据类型')
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('spinbutton', { name: '应用 ID' })).toHaveCount(0)
  await expect(page.getByText('8.50 CNY')).toBeVisible()
  await expect(page.getByText('Vision-BASE', { exact: true }).first()).toBeVisible()
  const { month, timeZone } = queries.list
  await keyword.fill('Vision')
  await expect.poll(() => queries.summary.keyword).toBe('Vision')
  await business.click()
  await expect(page.getByText('3.25 CNY')).toBeVisible()
  await expect(page.getByText('Vision-BZSS', { exact: true }).first()).toBeVisible()
  const filter = { appId: '7', page: '1', keyword: 'Vision', month, timeZone }
  expect(queries).toMatchObject({ list: filter, summary: filter })
  await noPageOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('usage-tabs.png') })
  await page.getByRole('button', { name: '重置' }).click()
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(keyword).toHaveValue('')
  await expect(page.getByText('8.50 CNY')).toBeVisible()
  await expect(page.getByText('Vision-BASE', { exact: true }).first()).toBeVisible()
  expect(queries.list.appId).toBeUndefined()
  expect(queries.summary.appId).toBeUndefined()
})

test('AI 管理六页、编辑抽屉、校验信息和费用汇总', async ({ page, context }, testInfo) => {
  test.setTimeout(90000)
  await installAiWorkspace(context)
  const row = {
    id: 1,
    profileCode: 'BL_MSC',
    zh: 'MSC 提单',
    version: 1,
    isActive: true,
    ocrAction: 'BL',
    actionCode: 'BL',
    modelCode: 'BillVision',
    priority: 100,
    matchRule: '{"CarrierCode":["MSC"]}',
    ocrPrompt: '识别提单',
    ocrCheckRule: '{}',
    code: 'BillVision',
    modelName: 'qwen3-vl-plus',
    provider: 'Bailian',
    providerId: 1,
    baseUrl: 'https://example.com/v1/',
    hasKey: true,
    timeoutSeconds: 120,
    protocol: 'OpenAICompatible',
    temperature: 0,
    maxTokens: 8192,
    disableThinking: true,
    currency: 'CNY',
    isEnabled: true,
    createTime: '2026-12-01T11:12:00',
    modelId: 1,
    maxInputTokens: 32768,
    inputPrice: 1,
    outputPrice: 10,
    statusi: 2,
    businessId: 321,
    appId: 2,
    attnType: 'BL',
    recognitionId: 1,
    attemptCount: 1,
    attemptNo: 1,
    sourceType: 'Order',
    creatorNic: '测试',
    resultJson: '{"Bill":"SAMPLE-123"}',
    validationJson: '{"Warnings":[]}',
    isSuccess: true,
    totalAmount: 0.0135,
    inputTokens: 3500,
    outputTokens: 1000,
    totalTokens: 4500,
    durationMs: 4000
  }
  await context.route('**/docs/api/ocrai/**', async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').pop()
    const result =
      path === 'models'
        ? [row]
        : path === 'providers'
          ? [{ id: 1, code: 'Bailian', zh: '阿里云百炼', isEnabled: true }]
          : path === 'summary'
            ? [
                {
                  calls: 1,
                  successes: 1,
                  tokens: 4500,
                  amount: 0.0135,
                  unpriced: 0,
                  currency: 'CNY'
                }
              ]
            : path === '1'
              ? row
              : { items: [row], total: 1 }
    await route.fulfill({ json: success(result) })
  })
  await loginWorkspace(page)
  for (const [key, label] of pages) {
    await page.goto('/#/ocrai/' + key)
    const region = page.getByRole('region', { name: label, exact: true })
    await expect(
      region
        .getByText(
          key === 'ai-provider' ? 'BillVision' : key === 'profile' ? 'MSC 提单' : 'qwen3-vl-plus',
          { exact: true }
        )
        .first()
    ).toBeVisible({
      timeout: 15000
    })
    await noPageOverflow(page)
    await page.screenshot({ path: testInfo.outputPath(key + '.png') })
    if (key === 'ai-usage') {
      await expect(region.getByText('0.0135 CNY').first()).toBeVisible()
    } else if (key === 'recognition') {
      await region.getByText('查看详情').first().click()
      await expect(page.getByText(/SAMPLE-123/)).toBeVisible()
    } else {
      await region.getByRole('button', { name: '编辑' }).first().click()
      await expect(page.locator('form[id$="-editor"]')).toBeVisible()
      if (key === 'ai-provider') await expect(page.locator('input[type=password]')).toHaveValue('')
    }
    if (key !== 'ai-usage') {
      await page.keyboard.press('Escape')
      await expect(page.locator('form[id$="-editor"]')).toHaveCount(0)
    }
  }
})
