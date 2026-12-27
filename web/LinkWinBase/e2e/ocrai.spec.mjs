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
