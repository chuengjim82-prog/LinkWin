import { test, expect } from '@playwright/test'

test('订单附件仅选择建单清单，上传后可下载和补传', async ({ page }) => {
  const reply = (r, data) => r.fulfill({ json: { code: 0, data } })
  await page.route('**/base/api/auth/**', (r) =>
    reply(
      r,
      r.request().url().includes('menus')
        ? []
        : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
    )
  )
  const order = { Id: 6, OrderId: 6, OrderNo: 'HYATTN', Statusi: 30, Status1: 10, RowVer: 'v1' }
  const template = {
    Id: 77,
    ServItemAttnId: 11,
    AttnName: '测试单据',
    IsNeedful: true,
    NeAudit: true,
    NeExtract: false
  }
  const hidden = { Id: 80, ServItemAttnId: 12, AttnName: '免审资料', NeAudit: false }
  const files = [
    { ...template, IsUpload: false, FormFileId: 0 },
    { ...hidden, IsUpload: true, FormFileId: 200, FileNameO: 'hidden.pdf' }
  ]
  const commands = []
  await page.route('**/bzss/api/sea-orders/**', (r) => {
    const path = r.request().url().split('/').at(-1)
    if (path === 'options')
      return reply(r, {
        canApprove: true,
        customers: [],
        ports: [],
        types: [],
        products: [],
        fees: [],
        consignees: [],
        suppliers: [],
        statuses: []
      })
    if (path === 'search')
      return reply(r, { primary: [], counts: [], stages: [], items: [order], total: 1 })
    if (path === 'attachment') {
      const body = r.request().postDataJSON()
      commands.push(body)
      order.RowVer = 'v2'
      files[0] = { ...template, IsUpload: true, FormFileId: body.formFileId, FileNameO: 'new.pdf' }
      return reply(r, { file: files[0], rowVer: order.RowVer })
    }
    if (path === 'command') {
      const cmd = r.request().postDataJSON()
      if (cmd.action === 'auditFile') {
        const selected = files.find((row) => row.Id === cmd.itemId)
        expect(cmd.values.FormFileId).toBe(selected.FormFileId)
        Object.assign(selected, { IsAudit: true, ...cmd.values })
        return reply(r, 6)
      }
      commands.push(cmd)
      const uploaded = {
        ...template,
        IsUpload: true,
        FormFileId: cmd.values.FormFileId,
        FileNameO: 'proof.txt'
      }
      if (files[0].IsUpload) files.push({ ...uploaded, Id: 78 })
      else files[0] = uploaded
      return reply(r, 6)
    }
    return reply(r, {
      header: order,
      bill: null,
      invoice: null,
      documents: [template, hidden],
      files,
      events: [],
      costs: [],
      fees: [],
      boxes: [],
      goods: [],
      parts: []
    })
  })
  await page.route('**/file/api/file/buckets**', (r) =>
    reply(r, { items: [{ bucketName: 'mock' }] })
  )
  await page.route('**/file/api/file/files/upload', (r) => reply(r, { id: 101 + commands.length }))
  await page.route('**/file/api/file/files/101/content', (r) =>
    r.fulfill({ body: 'test', contentType: 'text/plain' })
  )
  await page.goto('/sea-orders')
  await page.getByText('HYATTN', { exact: true }).click()
  await expect(page.getByRole('button', { name: '上传资料', exact: true })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: '资料 0/1' })).toBeVisible()
  await expect(page.getByText(/免审资料|hidden\.pdf/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: '下载' })).toHaveCount(0)
  const audit = page.getByRole('button', { name: '审核', exact: true })
  await expect(audit).toBeDisabled()
  await expect(page.getByText('必传', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '资料审核通过' }).click()
  const passDialog = page.locator('.ant-modal')
  await expect(passDialog).toContainText('请补齐必需资料：测试单据')
  await expect(passDialog.locator('.ant-btn-primary')).toBeDisabled()
  await passDialog.locator('.ant-modal-close').click()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: i ? '补传' : '上传', exact: true }).click()
    const modal = page.locator('.ant-modal')
    await expect(modal).toContainText('测试单据')
    await modal
      .locator('input[type=file]')
      .setInputFiles({ name: 'proof.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
    await modal.getByRole('button', { name: '开始上传' }).click()
    await expect(modal).toBeHidden()
    await expect(page.getByRole('button', { name: 'proof.txt', exact: true })).toHaveCount(i + 1)
    await expect(page.getByRole('tab', { name: '资料 ' + (i + 1) + '/' + (i + 1) })).toBeVisible()
    expect(commands[i]).toMatchObject({
      action: 'file',
      orderId: 6,
      values: { AttachmentId: 77, FormFileId: 101 + i }
    })
    if (i === 0) {
      const event = page.waitForEvent('download')
      await page.getByRole('button', { name: 'proof.txt' }).click()
      expect((await event).suggestedFilename()).toBe('proof.txt')
    }
  }

  order.Statusi = 20
  order.Status1 = 0
  await page.reload()
  await page.getByText('HYATTN', { exact: true }).click()
  const reviewTab = page.getByRole('tab', { name: '资料 2/2' })
  await reviewTab.focus()
  await reviewTab.click()
  await expect(audit).toHaveCount(2)
  await audit.first().click()
  const review = page.getByRole('dialog', { name: '审核附件 · 测试单据' })
  await review.getByRole('radio', { name: '退回' }).check()
  await review.getByRole('button', { name: '确认审核' }).click()
  await expect(review.getByText('请填写退回原因')).toBeVisible()
  await review.getByLabel('审核说明').fill('附件不清晰')
  await review.getByRole('button', { name: '确认审核' }).click()
  await expect(page.getByText('已退回', { exact: true })).toBeVisible()
  await expect(audit).toHaveCount(1)
  await audit.click()
  await review.getByRole('radio', { name: '通过' }).check()
  await review.getByRole('button', { name: '确认审核' }).click()
  await expect(page.getByText('审核通过', { exact: true }).filter({ visible: true })).toHaveCount(2)
  await expect(audit).toHaveCount(0)

  // 待确认时从详情原位替换，附件数量不增加。
  order.Statusi = 10
  order.Status1 = 0
  await page.reload()
  await page.getByText('HYATTN', { exact: true }).click()
  const tab = page.getByRole('tab', { name: '资料 2/2' })
  // 窄屏页签会横向滚动，先让目标进入可视区域。
  await tab.focus()
  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: '重新上传', exact: true }).first().click()
  const popup = page.getByRole('dialog', { name: '重新上传 · 测试单据' })
  await popup.locator('input[type=file]').setInputFiles({
    name: 'new.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('test')
  })
  await popup.getByRole('button', { name: '开始上传' }).click()
  await expect(page.getByRole('button', { name: 'new.pdf' })).toBeVisible()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  expect(commands[2]).toMatchObject({ orderId: 6, attachmentId: 77, formFileId: 103 })
})
