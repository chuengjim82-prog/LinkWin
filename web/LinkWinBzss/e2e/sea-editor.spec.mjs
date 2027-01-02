import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/base/api/auth/**', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: r.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
})

test('订单附件按需预览图片和 PDF，其他文件直接下载并保留编辑内容', async ({ page }) => {
  await page.route('**/base/api/basc/currency**', (route) =>
    route.fulfill({
      json: { code: 0, data: { items: [{ code: 'SAR', displayName: '沙币' }], total: 1 } }
    })
  )
  const names = ['u=123&fmt=webp.WEBP', 'Invoice.PDF', '表格.xlsx', 'missing.png']
  const files = names.map((FileNameO, i) => ({
    Id: 50 + i,
    AttnType: 'Doc' + i,
    IsQuoted: i === 1,
    ContainerId: i === 2 ? 99 : null,
    IsUpload: true,
    NeAudit: true,
    FormFileId: i + 1,
    FileNameO
  }))
  const reads = []
  await page.route('**/bzss/api/order/sea-order/**', (route) => {
    const path = route.request().url().split('/').at(-1)
    const data =
      path === 'options'
        ? {
            customers: [],
            types: [],
            custAgents: [],
            carriers: [],
            products: [],
            statuses: [],
            ports: [{ Id: 1, Num: 30, Code: 'DAMMAM', NameCn: '达曼港' }],
            consignees: [],
            fees: [],
            suppliers: []
          }
        : path === 'search'
          ? { items: [], total: 0, primary: [], counts: [], stages: [] }
          : {
              header: { Id: 6, Status1i: 10, OrderNo: 'HY001', ServTypeId: 0 },
              boxes: [],
              goods: [],
              files,
              events: [],
              costs: [],
              documents: [],
              fees: [],
              parts: []
            }
    return route.fulfill({ json: { code: 0, data } })
  })
  const webp = await page.evaluate(
    () => globalThis.document.createElement('canvas').toDataURL('image/webp').split(',')[1]
  )
  await page.route('**/file/api/file/file/*/content', (route) => {
    const id = route.request().url().split('/').at(-2)
    reads.push(id)
    if (id === '1')
      return route.fulfill({ contentType: 'image/webp', body: Buffer.from(webp, 'base64') })
    if (id === '2')
      return route.fulfill({ contentType: 'application/octet-stream', body: '%PDF-1.4\n%%EOF' })
    if (id === '3')
      return route.fulfill({ contentType: 'application/octet-stream', body: 'sample spreadsheet' })
    return route.fulfill({ status: 404, json: { code: 404, message: '文件已失效' } })
  })
  await page.goto('/order/sea-order?edit=6')
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const tabs = page.getByRole('group', { name: '订单资料' })
  await tabs.waitFor({ state: 'visible', timeout: 20_000 })
  const buttons = tabs.getByRole('button')
  await expect(buttons).toHaveCount(7)
  const mobile = page.viewportSize().width < 768
  await expect(tabs.locator('.anticon:visible')).toHaveCount(mobile ? 0 : 7)
  const bounds = await buttons.evaluateAll((items) =>
    items.map((button) => {
      const { y, height, width } = button.getBoundingClientRect()
      return { y, height, width }
    })
  )
  for (const item of bounds) {
    expect(item.y).toBe(bounds[0].y)
    expect(item.height).toBe(44)
    expect(item.width).toBeCloseTo(bounds[0].width, 0)
  }
  if (!mobile) expect(await tabs.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await expect(buttons.last()).toHaveText('订单费用')
  const subtypeInput = page.getByRole('combobox', { name: '业务子类' })
  await expect(page.locator('.ant-select').filter({ has: subtypeInput })).not.toHaveText('0')
  await page.getByLabel('备注', { exact: true }).fill('保留我')
  const footer = page.locator('main footer')
  for (const name of ['提单信息', '发票信息', '货柜明细', '商品明细', '订单信息', '订单附件']) {
    await click(name)
    const gap = await footer.evaluate((el) => {
      const main = el.closest('main')
      const padding = globalThis.getComputedStyle(main).paddingBottom
      return (
        main.getBoundingClientRect().bottom -
        parseFloat(padding) -
        el.getBoundingClientRect().bottom
      )
    })
    expect(Math.abs(gap), name).toBeLessThan(1)
  }
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(names[2])).toBeVisible()
  await expect(page.getByRole('button', { name: /重新上传 · Doc[12]/ })).toHaveCount(0)
  await expect(page.getByText('已引用', { exact: true })).toBeVisible()
  await expect(page.getByText('请在货柜中操作')).toBeVisible()
  expect(reads).toEqual([])
  const popup = page.getByRole('dialog')
  const downloading = page.waitForEvent('download')
  await click(names[2])
  const download = await downloading
  expect(download.suggestedFilename()).toBe(names[2])
  expect(await download.failure()).toBeNull()
  await expect(popup).toHaveCount(0)
  await click(names[0])
  await expect
    .poll(() => popup.locator('img').evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(popup).toHaveCount(0)
  await click(names[1])
  await expect(popup.locator('iframe')).toHaveAttribute('src', /^blob:/)
  await popup.locator('.ant-modal-close').click()
  await click(names[3])
  await expect(popup.getByText('文件已失效')).toBeVisible()
  await page.keyboard.press('Escape')
  await click('订单信息')
  await expect(page.getByLabel('备注', { exact: true })).toHaveValue('保留我')
  expect(reads).toEqual(['3', '1', '2', '4'])
})

test('整单编辑保留输入、新柜分配、失败重试和二级待确认权限', async ({ page }) => {
  test.setTimeout(120000)
  await page.route('**/base/api/basc/option/**', (r) =>
    r.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  const viewport = test.info().project.name
  if (viewport === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  const currencies = [
    { code: 'SAR', displayName: '沙币' },
    { code: 'CNY', displayName: '人民币' },
    { code: 'USD', displayName: '美元' },
    { code: 'EUR', displayName: '欧元', isDeleted: true }
  ]
  await page.route('**/base/api/basc/currency**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: currencies, total: currencies.length } } })
  )
  const file = {
    Id: 71,
    AttnType: 'Invoice',
    NeAudit: true,
    IsNeedful: true,
    IsUpload: false,
    FormFileId: 0
  }
  const changes = []
  let uploadId = 0
  const deletions = []
  await page.route('**/file/api/file/file/*/delete', (route) => {
    deletions.push([
      route.request().method(),
      route.request().url().split('/').at(-2),
      changes.length
    ])
    if (deletions.length === 1)
      return route.fulfill({ json: { code: 500, message: '删除文件失败' } })
    return route.fulfill({ json: { code: 0, data: null } })
  })
  let rejectBinding = true
  let chunks = 0
  await page.route('**/file/api/file/upload/*', (r) => {
    const action = r.request().url().split('/').at(-1)
    if (action === 'initiate') {
      expect(r.request().postDataJSON()).toMatchObject({
        bucketName: 'test',
        appName: 'BZSS',
        areaName: 'Order',
        ownerKey: 'OdrHy',
        ownerId: 6
      })
    }
    if (action === 'chunk') chunks++
    const data =
      action === 'initiate'
        ? { sessionKey: 'sea-test', totalChunks: 5 }
        : action === 'complete'
          ? { id: ++uploadId }
          : null
    return r.fulfill({ json: { code: 0, data } })
  })
  await page.route('**/file/api/file/bucket**', (r) =>
    r.fulfill({ json: { code: 0, data: { items: [{ bucketName: 'test' }] } } })
  )
  await page.route('**/file/api/file/file/upload', (r) =>
    r.fulfill({ json: { code: 0, data: { id: ++uploadId } } })
  )
  const requests = []
  const reviews = []
  let status = 10
  let failNextRead = false
  await page.route('**/bzss/api/order/sea-order/**', (r) => {
    const route = r.request().url().split('/').at(-1)
    let data
    if (route.startsWith('broker-codes?'))
      return r.fulfill({
        json: {
          code: 0,
          data: {
            brokerAuthCodes: route === 'broker-codes?consigneeId=8&custPortId=1' ? ['0012'] : []
          }
        }
      })
    if (route === 'options')
      data = {
        customers: [{ Id: 1, NameCn: '示例客户' }],
        types: [{ Id: 2, NameCn: '集装箱', Code: 'JZX' }],
        custAgents: [{ Id: 9, Code: 'AG', NameCn: '测试代理' }],
        customs: [{ Id: 23, Code: 'C1', NameCn: '测试海关' }],
        carriers: [{ Id: 12, Code: 'S1', NameCn: '测试船公司' }],
        products: [{ Id: 3, NameCn: '清关', Parts: 'HYCG', IsSale: true, IsActived: true }],
        statuses: [
          {
            StatusLevel: 1,
            ObjectType: 1,
            Statusi: 10,
            DisplayName: '待确认',
            IsActived: true,
            IsVisibled: true
          },
          {
            StatusLevel: 2,
            ObjectType: 1,
            Statusi: 0,
            DisplayName: '待确认',
            Parts: 'HYCG',
            IsActived: true,
            IsVisibled: true
          }
        ],
        ports: [{ Id: 1, Num: 30, Code: 'DAMMAM', NameCn: '达曼港' }],
        consignees: [
          { Id: 8, Code: 'C8', NameEn: 'Consignee', Address: 'Riyadh', CustVatNo: '00123' },
          { Id: '9', Code: 'C9', NameEn: 'Second', Address: 'Jeddah', CustVATNo: ' 456 ' },
          { Id: 10, Code: 'C10', NameEn: 'Third', CustVatNo: null }
        ],
        fees: [],
        suppliers: [{ Id: 9, Code: 'AG', NameCn: '测试代理' }]
      }
    else if (route === 'search')
      data = {
        items: [{ OrderId: 6, OrderNo: 'HY001', OrderStatus: status, OrderStage: 0 }],
        total: 1,
        primary: [],
        counts: [],
        stages: []
      }
    else if (route === 'attachment') {
      const body = r.request().postDataJSON()
      if (body.formFileId === 2 && rejectBinding) {
        rejectBinding = false
        return r.fulfill({ json: { code: 500, message: '附件更新失败' } })
      }
      changes.push(body)
      Object.assign(file, {
        FormFileId: body.formFileId ?? 0,
        IsUpload: !!body.formFileId,
        FileNameO: body.formFileId ? body.formFileId + '.pdf' : null
      })
      data = {
        file: body.formFileId === 2 ? { ...file, AttnName: '发票Invoice' } : file,
        rowVer: 'attachment' + changes.length
      }
    } else if (route === 'save') {
      const body = r.request().postDataJSON()
      if (body.bill && !body.bill.CustomsPortId)
        return r.fulfill({ json: { code: 500, message: '已收到未选口岸的草稿' } })
      requests.push(body)
      if (requests.length === 1)
        return r.fulfill({ json: { code: 500, message: '保存失败，请重试' } })
      data = 6
    } else if (route === 'submit-review') {
      reviews.push(r.request().postDataJSON())
      if (reviews.length === 1)
        return r.fulfill({ json: { code: 500, message: '提交失败，请重试' } })
      status = 20
      data = 6
    } else {
      if (failNextRead) {
        failNextRead = false
        return r.fulfill({ json: { code: 500, message: '读取失败' } })
      }
      const saved = requests.length >= 2 ? requests[1] : undefined
      data = {
        header: {
          Id: 6,
          OrderNo: 'HY001',
          Status1i: status,
          Status2i: 0,
          RowVer:
            changes.length && !requests.length
              ? 'attachment' + changes.length
              : 'v' + Math.max(1, requests.length),
          OrderDate: '2026-12-19',
          CustomerId: 1,
          ServTypeId: 2,
          ServNameId: 3,
          CustAgentId: 9,
          ...(saved && requests.at(-1).values)
        },
        bill: saved
          ? {
              ...requests.findLast((request) => request.bill)?.bill
            }
          : null,
        invoice: saved?.invoice ?? null,
        boxes: saved ? [{ ...saved.boxes[0].values, Id: 11, RowVer: 'box-v1' }] : [],
        goods: saved ? [{ ...saved.goods[0].values, Id: 21, ContainerId: 11 }] : [],
        parts: [],
        events: [],
        files: [
          { ...file, AttnName: '发票Invoice' },
          { Id: 72, AttnType: 'HiddenFile', NeAudit: false }
        ],
        costs: [],
        documents: [],
        fees: []
      }
    }
    return r.fulfill({ json: { code: 0, data } })
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await page.goto('/order/sea-order')
  await click('编辑')
  const input = page.getByRole('combobox', { name: '业务子类' })
  const subtype = page.locator('.ant-select').filter({ has: input })
  await expect(subtype).toContainText('集装箱')
  await click('提交前检查')
  await expect(page.getByText('提交审核前请上传必传附件：发票Invoice')).toBeVisible()
  await click('订单信息')
  await subtype.hover()
  await subtype.locator('.ant-select-clear').click()
  await expect(subtype).not.toContainText('集装箱')
  await click('提交前检查')
  // 子类变更后，先检查新的子类选择，不沿用旧子类的附件清单。
  await expect(page.getByText('请选择业务子类', { exact: true })).toBeVisible()
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(subtype).toContainText('集装箱')
  await page.getByLabel('备注', { exact: true }).fill('订单备注测试')
  await click('提交审核')
  await expect(page.getByText('提交审核前请上传必传附件：发票Invoice')).toBeVisible()
  expect(reviews).toHaveLength(0)
  await expect(page.getByText('发票Invoice', { exact: true })).toBeVisible()
  await expect(page.getByText('HiddenFile')).toHaveCount(0)
  const reupload = page.getByRole('button', { name: '重新上传', exact: true })
  await expect(reupload.locator('.anticon-reload')).toBeVisible()
  await expect(reupload).toBeDisabled()
  const cancelled = page.waitForEvent('filechooser')
  await click('上传 · 发票Invoice')
  await (await cancelled).setFiles([])
  await expect(page.getByRole('dialog')).toHaveCount(0)
  async function upload(name, { byName = true, large = false } = {}) {
    const title = name + ' · 发票Invoice'
    const chooser = page.waitForEvent('filechooser')
    await click(byName ? title : name)
    const popup = page.getByRole('dialog', { name: title })
    const picker = await chooser
    await expect(popup).toHaveCount(0)
    await picker.setFiles({
      name: 'sample.pdf',
      mimeType: 'application/pdf',
      buffer: large ? Buffer.alloc(2 * 1024 * 1024 + 1) : Buffer.from('test')
    })
    await expect(popup.getByText('sample.pdf', { exact: true })).toBeVisible()
    if (uploadId === 0) {
      const replace = page.waitForEvent('filechooser')
      await popup.getByText('sample.pdf', { exact: true }).click()
      await (
        await replace
      ).setFiles({ name: 'correct.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') })
      await expect(popup.getByText('correct.pdf')).toBeVisible()
      expect(uploadId).toBe(0)
    }
    if (large) await expect(popup.getByRole('radio', { name: /分片上传/ })).toBeChecked()
    await click('开始上传')
  }
  await upload('上传')
  await expect(page.getByText('1.pdf')).toBeVisible()
  await expect(reupload).toBeEnabled()
  await upload('重新上传', { byName: false })
  await expect(page.getByText('附件更新失败')).toBeVisible()
  await expect(page.getByText('1.pdf')).toBeVisible()
  await click('开始上传')
  await expect(page.getByText('2.pdf')).toBeVisible()
  await expect(
    page.getByRole('button', { name: '重新上传 · 发票Invoice', exact: true })
  ).toBeVisible()
  expect(uploadId).toBe(2)
  const deleteFile = page.getByRole('button', { name: '删除', exact: true })
  await expect(deleteFile.locator('.anticon-delete')).toBeVisible()
  await expect(deleteFile).toHaveText('')
  await expect(deleteFile).toHaveAttribute('title', '删除 · 发票Invoice')
  await deleteFile.click()
  await click('确认删除')
  await expect(page.getByText('删除文件失败')).toBeVisible()
  await expect(page.getByText('2.pdf')).toBeVisible()
  expect(changes).toHaveLength(2)
  await deleteFile.click()
  await click('确认删除')
  await expect(page.getByText('待上传', { exact: true })).toBeVisible()
  await expect(reupload).toBeDisabled()
  await expect(page.getByRole('button', { name: '上传 · 发票Invoice', exact: true })).toBeVisible()
  expect(deletions).toEqual([
    ['POST', '2', 2],
    ['POST', '2', 2]
  ])
  expect(changes[2]).toMatchObject({ attachmentId: 71, formFileId: null })
  await upload('上传', { byName: false, large: true })
  await expect(page.getByText('3.pdf')).toBeVisible()
  await expect(
    page.getByRole('button', { name: '重新上传 · 发票Invoice', exact: true })
  ).toBeVisible()
  expect(chunks).toBe(5)
  expect(changes.map((x) => x.formFileId)).toEqual([1, 2, null, 3])
  expect(changes[0]).toMatchObject({ orderId: 6, attachmentId: 71, rowVer: 'v1' })
  expect(changes[2].rowVer).toBe('attachment2')
  await click('订单信息')
  await expect(page.getByLabel('备注', { exact: true })).toHaveValue('订单备注测试')
  await click('提交审核')
  await expect(page.getByText('请填写提单号', { exact: true })).toBeVisible()
  expect(reviews).toHaveLength(0)
  const billGroups = {
    提单与航次: ['提单号*', '船公司', '船名', '航次'],
    港口与清关: ['清关口岸', '海关名称', '起运港', '目的港'],
    收发货人: ['收货主体*', '清关授权码*', '发货人*'],
    船期时间: ['预计到港', '实际到港', '卸船时间'],
    货量: ['件数', '毛重 (kg)', '体积 (m³)', '备注']
  }
  const billGroup = (name) => page.getByRole('heading', { name, exact: true }).locator('..')
  for (const [name, labels] of Object.entries(billGroups)) {
    await expect(billGroup(name).locator('.ant-form-item-label')).toHaveText(labels)
  }
  const parties = billGroup('收发货人')
  await expect(parties.getByLabel('发货地址', { exact: true })).toHaveCount(0)
  await page.getByLabel('提单号', { exact: true }).fill('BL-123')
  const consigneeInput = page.getByRole('combobox', { name: '收货主体' })
  const consignee = parties.locator('.ant-select').filter({ has: consigneeInput })
  await click('订单信息')
  await click('提交前检查')
  await expect(page.getByText('请选择收货主体', { exact: true })).toBeVisible()
  await consigneeInput.press('ArrowDown')
  await consigneeInput.press('Enter')
  await expect(parties.getByLabel('收货人', { exact: true })).toHaveCount(0)
  await expect(parties.getByLabel('收货地址', { exact: true })).toHaveCount(0)
  await expect(parties.getByLabel('VAT 税号', { exact: true })).toHaveCount(0)
  const selectConsignee = async (label) => {
    await consigneeInput.click()
    await page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click()
  }
  await selectConsignee('C9 · Second')
  await expect(consignee).toContainText('C9 · Second')
  await selectConsignee('C10 · Third')
  await expect(consignee).toContainText('C10 · Third')
  await consignee.hover()
  await consignee.locator('.ant-select-clear').click()

  for (const action of ['提交前检查', '提交审核']) {
    await click('订单信息')
    await click(action)
    await expect(page.getByText('请选择收货主体', { exact: true })).toBeVisible()
    await expect(consigneeInput).toBeVisible()
  }
  expect(requests).toHaveLength(0)
  expect(reviews).toHaveLength(0)
  await consigneeInput.press('ArrowDown')
  await consigneeInput.press('Enter')
  await expect(consignee).toContainText('C8 · Consignee')
  const auth = page.getByRole('combobox', { name: '清关授权码' })
  await expect(auth).toBeDisabled()
  await click('保存修改')
  await expect(page.getByText('已收到未选口岸的草稿')).toBeVisible()
  const port = page.getByRole('combobox', { name: '清关口岸' })
  await port.click()
  await port.fill('30')
  await page
    .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
    .filter({ hasText: '30 · DAMMAM · 达曼港' })
    .click()
  await expect(page.locator('.ant-select').filter({ has: port })).toContainText(
    '30 · DAMMAM · 达曼港'
  )
  await click('提交前检查')
  await expect(page.getByText('请选择清关授权码', { exact: true }).last()).toBeVisible()
  await auth.click()
  await page
    .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
    .filter({ hasText: '0012' })
    .click()
  const carrierInput = page.getByRole('combobox', { name: '船公司' })
  const carrier = page.locator('.ant-select').filter({ has: carrierInput })
  await carrierInput.click()
  const choices = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
  await expect(choices).toHaveText(['S1 · 测试船公司'])
  await carrierInput.fill('S1')
  await choices.click()
  await expect(carrier).toContainText('测试船公司')
  const customsInput = page.getByRole('combobox', { name: '海关名称', exact: true })
  await customsInput.click()
  await customsInput.fill('C1')
  await expect(choices).toHaveText(['C1 · 测试海关'])
  await choices.click()
  expect(await page.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  if (process.env.LW_BILL_LAYOUT_SCREENSHOTS) {
    await page.locator('main').evaluate((el) => el.scrollTo(0, 0))
    await page.screenshot({
      path: process.env.LW_BILL_LAYOUT_SCREENSHOTS + '/' + viewport + '.png',
      animations: 'disabled'
    })
  }
  await click('提交审核')
  await expect(page.getByText('请填写发货人', { exact: true })).toBeVisible()
  const shipper = parties.getByLabel('发货人', { exact: true })
  await expect(shipper).toHaveAttribute('maxlength', '200')
  await shipper.fill('Acme Co., Ltd.')
  await click('提交审核')
  await expect(page.getByText('请填写发票号', { exact: true })).toBeVisible()
  expect(reviews).toHaveLength(0)
  await expect(page.getByText('贸易类型', { exact: true })).toHaveCount(0)
  await page.getByLabel('发票号', { exact: true }).fill('INV-123')
  await click('提交审核')
  await expect(page.getByText('请填写出口商', { exact: true })).toBeVisible()
  const exporter = page.getByLabel('出口商', { exact: true })
  await expect(exporter).toHaveAttribute('maxlength', '200')
  await exporter.fill('Acme LLC')
  await expect(page.getByText('与提单发货人「Acme Co., Ltd.」不一致')).toBeVisible()
  await click('提单信息')
  await expect(page.getByText('与发票出口商「Acme LLC」不一致')).toBeVisible()
  for (const action of ['提交前检查', '提交审核']) {
    await click(action)
    await expect(page.getByText('发票出口商与提单发货人不一致，请核对后再提交审核')).toBeVisible()
    await expect(exporter).toBeVisible()
  }
  expect(reviews).toHaveLength(0)
  await exporter.fill('ACME   CO., LTD.')
  await expect(page.getByText('与提单发货人「Acme Co., Ltd.」不一致')).toHaveCount(0)
  await click('提交前检查')
  await expect(page.getByText('请填写币种', { exact: true })).toBeVisible()
  const currency = page.getByRole('combobox', { name: '币种', exact: true })
  await currency.click()
  await currency.fill('sar')
  await expect(currency).toHaveValue('SAR')
  await expect(choices).toHaveText(['SAR - 沙币', 'CNY - 人民币', 'USD - 美元'])
  await expect
    .poll(async () => {
      const input = await currency.boundingBox()
      const footer = await page.locator('footer').filter({ hasText: '保存修改' }).boundingBox()
      return input.y + input.height - footer.y
    })
    .toBeLessThanOrEqual(0)
  if (process.env.LW_SEA_CURRENCY_SCREENSHOTS)
    await page.screenshot({
      path: process.env.LW_SEA_CURRENCY_SCREENSHOTS + '/' + viewport + '.png'
    })
  await currency.fill('人民')
  await expect(choices).toHaveText(['CNY - 人民币'])
  await choices.click()
  await expect(currency).toHaveValue('CNY')
  await currency.fill('bad')
  await currency.press('Escape')
  await click('提交审核')
  await expect(page.getByText('币种编码无效，请从列表中选择', { exact: true })).toBeVisible()
  expect(reviews).toHaveLength(0)
  await currency.fill(' usd ')
  await currency.press('Escape')
  await expect(currency).toHaveValue('USD')
  await click('提交审核')
  await expect(page.getByText('请填写发票金额', { exact: true })).toBeVisible()
  expect(reviews).toHaveLength(0)
  await page.getByLabel('发票金额', { exact: true }).fill('15')
  await click('提交审核')
  await expect(page.getByText('提交审核前请至少添加一条货柜明细')).toBeVisible()
  expect(reviews).toHaveLength(0)
  await click('新增货柜')
  const boxNumber = dialog.getByLabel('柜号', { exact: true })
  const saveBox = dialog.getByRole('button', { name: /^保\s*存$/ })
  await boxNumber.fill('DISCARD')
  await dialog.getByRole('button', { name: '返回', exact: true }).click()
  await click('新增货柜')
  await expect(boxNumber).toHaveValue('')
  await dialog.getByLabel('封号', { exact: true }).fill('SEAL')
  await saveBox.click()
  await expect(dialog).toHaveCount(0)
  await click('提交前检查')
  await expect(page.locator('footer').filter({ hasText: '保存修改' })).toContainText('柜号')
  await click('编辑货柜')
  await boxNumber.fill('TEMP01')
  await saveBox.click()
  await click('新增货柜')
  await expect(boxNumber).toHaveValue('')
  await boxNumber.fill('temp01')
  await saveBox.click()
  await expect(dialog.getByText('柜号重复')).toBeVisible()
  await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
  async function checkLineActions(name, field, value) {
    const edit = page.getByRole('button', { name: '编辑' + name, exact: true })
    const remove = page.getByRole('button', { name: '删除' + name, exact: true })
    await expect(edit.locator('.anticon-edit')).toBeVisible()
    await expect(remove.locator('.anticon-delete')).toBeVisible()
    await expect(edit).toHaveText('')
    await expect(remove).toHaveText('')
    await edit.click()
    await expect(dialog.getByLabel(field, { exact: true })).toHaveValue(value)
    await dialog.getByRole('button', { name: '返回', exact: true }).click()
    await remove.click()
    await expect(page.getByText('移除此行' + name + '？')).toBeVisible()
    await page
      .locator('.ant-popconfirm')
      .getByRole('button', { name: /^取\s*消$/ })
      .click()
    await expect(edit).toBeVisible()
  }
  await checkLineActions('货柜', '柜号', 'TEMP01')
  await click('提交审核')
  await expect(page.getByText('提交审核前请至少添加一条商品明细')).toBeVisible()
  const tabs = page.getByRole('group', { name: '订单资料' })
  await expect(tabs.getByRole('button', { name: /货柜明细/ })).toHaveText('货柜明细1')
  const active = tabs.locator('[aria-pressed="true"]')
  await expect(active).toHaveText('商品明细')
  await expect(active).toBeInViewport({ ratio: 0.99 })
  expect(reviews).toHaveLength(0)
  await click('新增商品')
  const goodsName = dialog.getByLabel('商品名称', { exact: true })
  const saveGoods = dialog.getByRole('button', { name: /^保\s*存$/ })
  await goodsName.fill('放弃新增')
  await dialog.getByRole('button', { name: '返回', exact: true }).click()
  await expect(active).toHaveText('商品明细')
  await click('新增商品')
  await goodsName.fill('杯子')
  await dialog.locator('.ant-select').first().click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: 'TEMP01' }).click()
  await dialog.getByLabel('单价', { exact: true }).fill('15')
  await expect(dialog.getByLabel('金额', { exact: true })).toHaveValue('15')
  await dialog.getByLabel('保存后继续新增').check()
  await saveGoods.click()
  await expect(goodsName).toHaveValue('')
  await expect(dialog.getByLabel('行号', { exact: true })).toHaveValue('2')
  const goodsCurrency = dialog.getByRole('combobox', { name: '币种', exact: true })
  await expect(goodsCurrency).toHaveValue('USD')
  await goodsCurrency.fill('沙币')
  await expect(choices).toHaveText(['SAR - 沙币'])
  await choices.click()
  await expect(goodsCurrency).toHaveValue('SAR')
  await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(active).toHaveText('商品明细1')
  await checkLineActions('商品', '商品名称', '杯子')
  await click('提单信息')
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-123')
  expect(requests).toHaveLength(0)
  await click('保存修改')
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await click('保存修改')
  const saveButton = page.getByRole('button', { name: '保存修改' })
  await expect(page.getByText('海运订单已保存')).toBeVisible()
  await expect(saveButton).toBeEnabled()
  await expect(page).toHaveURL(/\/order\/sea-order\?edit=6$/)
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('未保存', { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-123')

  expect(requests).toHaveLength(2)
  expect(requests[1]).toEqual(requests[0])
  expect(requests[1]).toMatchObject({
    orderId: 6,
    rowVer: 'attachment4',
    values: { Remark: '订单备注测试', ServTypeId: 2, ServNameId: 3, CustAgentId: 9 },
    bill: {
      WaybillNo: 'BL-123',
      ShipperName: 'Acme Co., Ltd.',
      CarrierId: 12,
      CustomsId: 23,
      ConsigneeId: 8,
      ConsigneeName: 'Consignee',
      CustomsPortId: 1,
      BrokerAuthCode: '0012'
    },
    invoice: {
      InvoiceNo: 'INV-123',
      ExporterName: 'ACME   CO., LTD.',
      Currency: 'USD',
      TtlAmount: 15
    },
    boxes: [{ key: -1, values: { ContainerNo: 'TEMP01' } }],
    goods: [{ boxKey: -1, values: { GoodsName: '杯子', Amount: 15, Currency: 'USD' } }]
  })
  await page.getByLabel('提单号', { exact: true }).fill('BL-124')
  failNextRead = true
  await click('保存修改')
  await expect(page.getByText(/修改已保存，读取最新订单失败/)).toBeVisible()
  await expect(saveButton).toBeDisabled()
  await click('重新读取')
  await expect(saveButton).toBeEnabled()
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-124')
  await expect(dialog).toHaveCount(0)
  expect(requests).toHaveLength(3)
  expect(requests[2].requestId).not.toBe(requests[1].requestId)
  expect(requests[2]).toMatchObject({
    rowVer: 'v2',
    bill: {
      WaybillNo: 'BL-124',
      ConsigneeName: 'Consignee'
    },
    invoice: null,
    boxes: [],
    goods: []
  })
  expect(reviews).toHaveLength(0)
  await click('返回列表')
  await click('详情')
  await expect(dialog.getByRole('button', { name: '编辑订单' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: '确认委托' })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: '提交审核' })).toHaveCount(0)
  await click('编辑订单')
  const submit = page.getByRole('button', { name: '提交审核', exact: true })
  const remark = page.getByLabel('备注', { exact: true })
  await remark.fill('从详情进入编辑')
  await click('保存修改')
  await expect(page.getByText('未保存', { exact: true })).toHaveCount(0)
  await expect(saveButton).toBeEnabled()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: '返回详情' })).toBeVisible()
  await expect(remark).toHaveValue('从详情进入编辑')
  expect(requests).toHaveLength(4)
  expect(requests[3]).toMatchObject({ rowVer: 'v3', bill: null })
  await subtype.hover()
  await subtype.locator('.ant-select-clear').click()
  await submit.click()
  await expect(page.getByText('请选择业务子类', { exact: true })).toBeVisible()
  expect(reviews).toHaveLength(0)
  await input.press('ArrowDown')
  await input.press('Enter')
  await remark.fill('提交审核前修改')
  await submit.click()
  await expect(page.getByText('提交失败，请重试')).toBeVisible()
  await expect(remark).toHaveValue('提交审核前修改')
  await submit.click()
  await expect(page).toHaveURL(/\/order\/sea-order\?review=6$/)
  const reviewPage = page.getByRole('region', { name: '订单审核' })
  await expect(reviewPage.getByRole('tab', { name: /订单附件/ })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await expect(dialog).toHaveCount(0)
  expect(reviews).toHaveLength(2)
  expect(reviews[1]).toEqual(reviews[0])
  expect(reviews[1]).toMatchObject({
    orderId: 6,
    rowVer: 'v4',
    values: { Remark: '提交审核前修改', ServTypeId: 2 }
  })
  await expect(reviewPage.getByRole('button', { name: '编辑订单' })).toHaveCount(0)
  await reviewPage.getByRole('button', { name: '返回列表' }).click()
  await expect(page).toHaveURL(/\/order\/sea-order$/)
  await expect(dialog).toHaveCount(0)
  status = 30
  await page.goto('/order/sea-order?edit=6')
  await tabs.waitFor({ state: 'visible', timeout: 20_000 })
  await expect(page.getByLabel('备注', { exact: true })).toBeDisabled()
  await expect(submit).toHaveCount(0)
  await click('提单信息')
  await expect(carrier).toContainText('S1 · 测试船公司')
  await carrier.hover()
  await carrier.locator('.ant-select-clear').click()
  await page.getByLabel('提单号', { exact: true }).fill('BL-234')
  await click('保存修改')
  await expect(page.getByText('海运订单已保存')).toBeVisible()
  await expect(saveButton).toBeEnabled()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-234')
  expect(requests.at(-1).values).toEqual({})
  expect(requests.at(-1).bill.CarrierId).toBeNull()
})
