import { mockCostOptions } from './seaCostOptions.mjs'
import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => mockCostOptions(page))

test('订单附件仅选择建单清单，上传后可下载和补传', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  const reply = (r, data) => r.fulfill({ json: { code: 0, data } })
  await page.route('**/base/api/auth/**', (r) =>
    reply(
      r,
      r.request().url().includes('menus')
        ? []
        : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
    )
  )
  const order = { Id: 6, OrderId: 6, OrderNo: 'HYATTN', Status1i: 30, Status2i: 10, RowVer: 'v1' }
  const template = {
    Id: 77,
    ServItemAttnId: 11,
    AttnType: 'TestDocument',
    AttnName: '测试单据',
    IsNeedful: true,
    NeAudit: true,
    NeExtract: false
  }
  const hidden = { Id: 80, ServItemAttnId: 12, AttnType: '免审资料', NeAudit: false }
  const files = [
    { ...template, IsUpload: false, FormFileId: 0 },
    { ...hidden, IsUpload: true, FormFileId: 200, FileNameO: 'hidden.pdf' }
  ]
  const commands = []
  await page.route('**/bzss/api/order/sea-order/**', (r) => {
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
  await page.route('**/file/api/file/bucket**', (r) =>
    reply(r, { items: [{ bucketName: 'mock' }] })
  )
  await page.route('**/file/api/file/file/upload', async (r) => {
    const request = r.request()
    const form = await new Response(request.postDataBuffer(), {
      headers: { 'Content-Type': request.headers()['content-type'] }
    }).formData()
    expect(Object.fromEntries(form)).toMatchObject({
      BucketName: 'mock',
      AppName: 'BZSS',
      AreaName: 'Order',
      OwnerKey: 'OdrHy',
      OwnerId: '6'
    })
    return reply(r, { id: 101 + commands.length })
  })
  await page.route('**/file/api/file/file/101/content', (r) =>
    r.fulfill({ body: 'test', contentType: 'text/plain' })
  )
  await page.goto('/order/sea-order')
  await page.getByText('HYATTN', { exact: true }).click()
  await expect(page).toHaveURL(/\/order\/sea-order\?review=6$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '上传资料', exact: true })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: '订单附件 0/1' })).toBeVisible()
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
    const picker = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: i ? '补传 · 测试单据' : '上传', exact: true }).click()
    await (
      await picker
    ).setFiles({ name: 'proof.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
    const modal = page.locator('.ant-modal')
    await expect(modal).toContainText('测试单据')
    await expect(modal).toContainText('proof.txt')
    await modal.getByRole('button', { name: '开始上传' }).click()
    await expect(modal).toBeHidden()
    await expect(page.getByRole('button', { name: 'proof.txt', exact: true })).toHaveCount(i + 1)
    await expect(page.getByRole('button', { name: '补传', exact: true })).toHaveCount(0)
    await expect(
      page.getByRole('tab', { name: '订单附件 ' + (i + 1) + '/' + (i + 1) })
    ).toBeVisible()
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

  order.Status1i = 20
  order.Status2i = 0
  const pdfName = '进口提单_20261226_HY261226001_00001234567890123456789.pdf'
  files[0].AuditResult = 0
  files[2].FileNameO = pdfName
  await page.route('**/file/api/file/file/102/content', (r) =>
    r.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4\n%%EOF' })
  )
  await page.reload()
  const reviewTab = page.getByRole('tab', { name: '订单附件 2/2' })
  await expect(reviewTab).toHaveAttribute('aria-selected', 'true', { timeout: 20000 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(audit).toHaveCount(2)
  await audit.first().click()
  const review = page.getByRole('dialog', { name: '审核附件 · 测试单据' })
  const confirm = review.getByRole('button', { name: '确认审核' })
  const memo = review.getByLabel('审核说明')
  const capture = async (state) => {
    if (process.env.LW_AUDIT_SCREENSHOTS) {
      await page.locator('.ant-message-notice').first().waitFor({ state: 'hidden' })
      await page.screenshot({
        path: process.env.LW_AUDIT_SCREENSHOTS + '/' + testInfo.project.name + '-' + state + '.png',
        animations: 'disabled'
      })
    }
  }
  await confirm.click()
  await expect(review.getByText('请选择审核结果')).toBeVisible()
  await review.getByRole('radio', { name: '退回' }).check()
  await expect(memo).toHaveAttribute('aria-required', 'true')
  await memo.fill('  ')
  await confirm.click()
  await expect(review.getByText('请填写退回原因')).toBeVisible()
  await review.getByRole('radio', { name: '通过' }).check()
  await expect(review.getByText('请填写退回原因')).toBeHidden()
  await review.getByRole('radio', { name: '退回' }).check()
  await memo.fill('附件不清晰')
  const download = page.waitForEvent('download')
  await review.getByRole('button', { name: /下载/ }).click()
  expect((await download).suggestedFilename()).toBe('proof.txt')
  await capture('return')
  await confirm.click()
  await expect(page.getByText('已退回', { exact: true })).toBeVisible()
  await expect(audit).toHaveCount(1)
  const reviewAgain = page.getByRole('button', { name: '重新审核', exact: true })
  await expect(review).toBeHidden()
  for (const button of [audit, reviewAgain]) {
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(button).toHaveText('')
    await expect(button.locator('svg')).toBeVisible()
    if (testInfo.project.use.hasTouch) {
      const box = await button.boundingBox()
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
    }
  }
  await capture('actions')
  if (!testInfo.project.use.hasTouch) {
    await reviewAgain.hover()
    await expect(page.getByRole('tooltip')).toHaveText('重新审核 · 测试单据')
    await reviewTab.hover()
    await expect(page.getByRole('tooltip')).toBeHidden()
    await page.getByRole('button', { name: pdfName, exact: true }).press('Tab')
    await expect(audit).toBeFocused()
    await expect(page.getByRole('tooltip')).toHaveText('审核 · 测试单据')
  }
  await audit.click()
  await expect(review.getByText(pdfName)).toBeVisible()
  await expect(confirm).toBeInViewport({ ratio: 0.99 })
  expect(await review.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await capture('open')
  await review.getByRole('radio', { name: '通过' }).check()
  await review.getByRole('button', { name: /预览/ }).click()
  const preview = page.getByRole('dialog', { name: pdfName })
  await expect(preview.locator('iframe')).toBeVisible()
  await preview.locator('.ant-modal-close').click()
  await expect(review.getByRole('radio', { name: '通过' })).toBeChecked()
  await capture('pass')
  await confirm.click()
  await expect(page.getByText('审核通过', { exact: true }).filter({ visible: true })).toHaveCount(2)
  await expect(audit).toHaveCount(0)

  await expect(reviewAgain).toHaveCount(2)
  await reviewAgain.first().click()
  await expect(review.getByRole('radio', { name: '退回' })).toBeChecked()
  await expect(memo).toHaveValue('附件不清晰')
  await review.getByRole('radio', { name: '通过' }).check()
  await expect(memo).toHaveValue('')
  await confirm.click()
  await expect(review).toBeHidden()
  await expect(page.getByText('已退回', { exact: true })).toHaveCount(0)
  expect(files[0]).toMatchObject({ AuditResult: 1, FormFileId: 101, AuditMemo: '' })

  await reviewAgain.last().click()
  await expect(review.getByText(pdfName)).toBeVisible()
  await expect(review.getByRole('radio', { name: '通过' })).toBeChecked()
  await review.getByRole('radio', { name: '退回' }).check()
  await confirm.click()
  await expect(review.getByText('请填写退回原因')).toBeVisible()
  await memo.fill('请补充签章')
  await confirm.click()
  await expect(page.getByText('已退回', { exact: true })).toBeVisible()
  await expect(page.locator('footer')).toContainText('已退回 1')
  await expect(page.locator('footer')).toContainText('已通过 1')
  expect(files[2]).toMatchObject({ AuditResult: 2, FormFileId: 102, AuditMemo: '请补充签章' })
  expect(files[0].AuditResult).toBe(1)

  // 待确认时从详情原位替换，附件数量不增加。
  order.Status1i = 10
  order.Status2i = 0
  await page.reload()
  await expect(page.getByText('该订单当前不在审核阶段')).toBeVisible()
  await page.getByRole('button', { name: '返回列表' }).click()
  await page.getByText('HYATTN', { exact: true }).click()
  await expect(page.getByRole('dialog', { name: /HYATTN/ })).toBeVisible()
  const tab = page.getByRole('tab', { name: '资料 2/2' })
  // 窄屏页签会横向滚动，先让目标进入可视区域。
  await tab.focus()
  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await expect(reviewAgain).toHaveCount(0)
  const picker = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '重新上传', exact: true }).first().click()
  const popup = page.getByRole('dialog', { name: '重新上传 · 测试单据' })
  await (
    await picker
  ).setFiles({
    name: 'new.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('test')
  })
  await popup.getByRole('button', { name: '开始上传' }).click()
  await expect(page.getByRole('button', { name: 'new.pdf' })).toBeVisible()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  expect(commands[2]).toMatchObject({ orderId: 6, attachmentId: 77, formFileId: 103 })
})

test('报关单及货柜凭证先选文件，再确认资料类型和货柜', async ({ page }) => {
  const reply = (route, data) => route.fulfill({ json: { code: 0, data } })
  await page.route('**/base/api/auth/**', (route) =>
    reply(
      route,
      route.request().url().includes('menus')
        ? []
        : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
    )
  )
  const order = { Id: 6, OrderId: 6, OrderNo: 'HYPROOF', Status1i: 30, Status2i: 20, RowVer: 'v1' }
  const documents = ['报关单', '签收凭证', '还柜凭证'].map((AttnType, index) => ({
    Id: index + 1,
    AttnType,
    AttnName: AttnType + '译名'
  }))
  const sent = []
  await page.route('**/file/api/file/**', (route) => {
    sent.push(route.request().method())
    return reply(route, {})
  })
  await page.route('**/bzss/api/order/sea-order/**', (route) => {
    const path = route.request().url().split('/').at(-1)
    if (path === 'options')
      return reply(route, {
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
      return reply(route, { primary: [], counts: [], stages: [], items: [order], total: 1 })
    return reply(route, {
      header: order,
      documents,
      files: [],
      events: [],
      costs: [],
      fees: [],
      goods: [],
      parts: [],
      boxes: [
        { Id: 1, ContainerNo: 'TEST01', Status2i: 60 },
        { Id: 2, ContainerNo: 'TEST02', Status2i: 80 }
      ]
    })
  })
  for (const [type, box] of [
    ['报关单', ''],
    ['签收凭证', 'TEST01'],
    ['还柜凭证', 'TEST02']
  ]) {
    if (type !== '还柜凭证') {
      order.Status2i = box ? 30 : 20
      await page.goto('/order/sea-order')
      await page.getByText('HYPROOF', { exact: true }).click()
    }
    const picker = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: '上传' + type, exact: true }).click()
    const chooser = await picker
    const modal = page.locator('.ant-modal')
    await expect(modal).toHaveCount(0)
    await chooser.setFiles({
      name: 'proof.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('test')
    })
    await expect(modal).toContainText('proof.pdf')
    await expect(modal).toContainText(type + '译名')
    if (box) await expect(modal).toContainText(box)
    await modal.locator('.ant-modal-close').click()
    await expect(modal).toBeHidden()
  }
  expect(sent).toEqual([])
})

test('分柜上传仅匹配各柜当前阶段，历史资料保留且不可补传', async ({ page }) => {
  const reply = (r, data) => r.fulfill({ json: { code: 0, data } })
  await page.route('**/base/api/auth/**', (r) =>
    reply(
      r,
      r.request().url().includes('menus')
        ? []
        : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
    )
  )
  const order = {
    Id: 6,
    OrderId: 6,
    OrderNo: 'HYBOX',
    Status1i: 4,
    Status2i: 40,
    Status2Id: 140,
    RowVer: 'ord'
  }
  const boxes = [
    { Id: 1, ContainerNo: 'TEST01', Status2i: 41, Status2Id: 141, RowVer: 'box1' },
    { Id: 2, ContainerNo: 'TEST02', Status2i: 40, Status2Id: 140, RowVer: 'box2' }
  ]
  const entry = {
    Id: 7,
    ServItemAttnId: 17,
    ServAttnId: 5,
    AttnType: 'Proof',
    AttnName: '清关资料',
    IsApplicable: true,
    ServStatusId: 140,
    AttachmentObject: 2,
    IsNeedful: true,
    NeAudit: false
  }
  const files = [
    { ...entry, IsUpload: true, ContainerId: 1, FormFileId: 41, FileNameO: 'before.pdf' },
    {
      ...entry,
      Id: 8,
      ServItemAttnId: 18,
      ServStatusId: 143,
      AttnName: '暂存资料',
      IsUpload: false
    }
  ]
  const sent = []
  await page.route('**/bzss/api/order/sea-order/**', (route) => {
    const path = route.request().url().split('/').at(-1)
    if (path === 'options')
      return reply(route, {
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
      return reply(route, { primary: [], counts: [], stages: [], items: [order], total: 1 })
    if (path === 'command') {
      sent.push(route.request().postDataJSON())
      files.push({
        ...entry,
        Id: 9,
        IsUpload: true,
        ContainerId: 2,
        FormFileId: 42,
        FileNameO: 'second.pdf'
      })
      return reply(route, 6)
    }
    return reply(route, {
      header: order,
      bill: null,
      invoice: null,
      boxes,
      files,
      events: [],
      goods: [],
      documents: [entry],
      parts: [],
      costs: [],
      fees: []
    })
  })
  await page.route('**/file/api/file/bucket**', (r) =>
    reply(r, { items: [{ bucketName: 'mock' }] })
  )
  await page.route('**/file/api/file/file/upload', (r) => reply(r, { id: 42 }))
  await page.goto('/order/sea-order')
  await page.getByText('HYBOX', { exact: true }).click()
  const tab = page.getByRole('tab', { name: '资料 1/2' })
  await tab.focus()
  await tab.click()
  await expect(page.getByText('历史资料', { exact: true })).toBeVisible()
  await expect(page.getByText('暂存资料', { exact: true })).toHaveCount(0)
  const picker = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '上传', exact: true }).click()
  await (
    await picker
  ).setFiles({ name: 'second.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') })
  await page.getByRole('button', { name: '开始上传' }).click()
  await expect(page.getByRole('tab', { name: '资料 2/2' })).toBeVisible()
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({
    action: 'file',
    containerId: 2,
    containerVersion: 'box2',
    values: { AttachmentId: 7, FormFileId: 42 }
  })
})
