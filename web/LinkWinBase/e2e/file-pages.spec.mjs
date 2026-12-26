import { test, expect } from '@playwright/test'

test('文件服务列表适配、抽屉编辑、按桶筛选与上传', async ({ page }) => {
  test.setTimeout(90000)
  const bucket = {
    id: 1,
    bucketName: 'docs',
    bucketKind: 'Local',
    bindDomain: 'files.example.com',
    isActived: true
  }
  const area = {
    id: 1,
    bucketId: 1,
    bucketName: 'docs',
    appName: 'Base',
    areaName: '合同',
    ownerKey: 'customer'
  }
  const file = { id: 1, bucketName: 'docs', fileNameO: '合同.pdf', fileSize: 4096 }
  const rows = { buckets: bucket, areas: area, 'form-file-vw': file }
  let filter,
    uploaded = false
  await page.route('**/api/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname
    if (!/^\/(base\/|file\/)?api\//.test(path)) return route.continue()
    let data = {}
    if (path.endsWith('/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/menus')) data = []
    if (path.endsWith('/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/api/file/buckets/list')) data = [bucket]
    for (const [name, row] of Object.entries(rows)) {
      if (path.endsWith('/api/file/' + name)) {
        data = { items: [row], total: 1 }
        if (row === file) filter = url.searchParams.get('bucketId')
      }
      if (path.endsWith('/api/file/' + name + '/1') && req.method() === 'PUT')
        Object.assign(row, req.postDataJSON())
    }
    if (path.endsWith('/api/file/files/upload'))
      uploaded = req.postDataBuffer().includes('note.txt') && req.postDataBuffer().includes('docs')
    await route.fulfill({ json: { code: 0, data } })
  })
  const mobile = page.viewportSize().width < 768
  for (const [name, row] of [
    ['buckets', bucket],
    ['areas', area],
    ['files', file]
  ]) {
    await page.goto('/#/file/' + name)
    const list = page.locator('section[aria-label$="管理"]').last()
    const entry = list.locator(mobile ? 'article' : 'tr.ant-table-row')
    await expect(entry).toHaveCount(1, { timeout: 15000 })
    await expect(entry).toContainText(row.fileNameO || row.areaName || row.bucketName)
    if (mobile)
      await expect
        .poll(() => entry.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThanOrEqual(1)
    const bar = list.locator('form')
    await expect
      .poll(() =>
        bar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.clientHeight <= 46)
      )
      .toBe(true)
    const drawer = page.locator('.ant-drawer').getByRole('dialog')
    if (row !== file) {
      await entry.getByRole('button', { name: '编辑', exact: true }).click()
      await drawer.locator('textarea').fill(name + '备注')
      await drawer.getByRole('button', { name: /保\s*存/ }).click()
      await expect(drawer).toHaveCount(0)
      await expect.poll(() => row.remark).toBe(name + '备注')
      await bar.locator('[data-action="create"]').click()
      await expect(drawer.getByRole('checkbox')).toHaveCount(1)
      await expect(drawer.locator('textarea')).toHaveValue('')
      await drawer.getByRole('button', { name: /取\s*消/ }).click()
    } else {
      await expect(entry.getByRole('button', { name: '复制地址' })).toBeDisabled()
      await bar.locator('.ant-select').click()
      await page.locator('.ant-select-item-option').filter({ hasText: 'docs' }).click()
      await expect.poll(() => filter).toBe('1')
      const picker = page.waitForEvent('filechooser')
      await bar.locator('[data-action="create"]').click()
      await (
        await picker
      ).setFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
      await expect(drawer).toContainText('note.txt')
      expect(uploaded).toBe(false)
      await drawer.locator('button[type=submit]').click()
      await expect.poll(() => uploaded).toBe(true)
    }
    await expect(drawer).toHaveCount(0)
  }
})
