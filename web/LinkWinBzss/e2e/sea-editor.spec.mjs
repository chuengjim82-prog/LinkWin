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
  const names = ['u=123&fmt=webp.WEBP', 'Invoice.PDF', '表格.xlsx', 'missing.png']
  const files = names.map((FileNameO, i) => ({
    Id: 50 + i,
    AttnName: 'Doc' + i,
    IsUpload: true,
    NeAudit: true,
    FormFileId: i + 1,
    FileNameO
  }))
  const reads = []
  await page.route('**/bzss/api/sea-orders/**', (route) => {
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
            ports: [],
            consignees: [],
            fees: [],
            suppliers: []
          }
        : path === 'search'
          ? { items: [], total: 0, primary: [], counts: [], stages: [] }
          : {
              header: { Id: 6, Statusi: 10, OrderNo: 'HY001' },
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
  await page.route('**/file/api/file/files/*/content', (route) => {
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
  await page.goto('/sea-orders?edit=6')
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.getByLabel('备注', { exact: true }).fill('保留我')
  await click('订单附件')
  await expect(page.getByText(names[2])).toBeVisible()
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
  const file = {
    Id: 71,
    AttnName: 'Invoice',
    NeAudit: true,
    IsNeedful: true,
    IsUpload: false,
    FormFileId: 0
  }
  const changes = []
  let uploadId = 0
  const deletions = []
  await page.route('**/file/api/file/files/*/delete', (route) => {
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
  await page.route('**/file/api/file/uploads/*', (r) => {
    const action = r.request().url().split('/').at(-1)
    if (action === 'chunk') chunks++
    const data =
      action === 'initiate'
        ? { sessionKey: 'sea-test', totalChunks: 5 }
        : action === 'complete'
          ? { id: ++uploadId }
          : null
    return r.fulfill({ json: { code: 0, data } })
  })
  await page.route('**/file/api/file/buckets**', (r) =>
    r.fulfill({ json: { code: 0, data: { items: [{ bucketName: 'test' }] } } })
  )
  await page.route('**/file/api/file/files/upload', (r) =>
    r.fulfill({ json: { code: 0, data: { id: ++uploadId } } })
  )
  const requests = []
  const reviews = []
  let status = 10
  let failNextRead = false
  await page.route('**/bzss/api/sea-orders/**', (r) => {
    const route = r.request().url().split('/').at(-1)
    let data
    if (route === 'options')
      data = {
        customers: [{ Id: 1, NameCn: '示例客户' }],
        types: [{ Id: 2, NameCn: '集装箱', Code: 'JZX' }],
        custAgents: [{ Id: 9, Code: 'AG', NameCn: '测试代理' }],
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
        ports: [],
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
      data = { file, rowVer: 'attachment' + changes.length }
    } else if (route === 'save') {
      requests.push(r.request().postDataJSON())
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
          Statusi: status,
          Status1: 0,
          RowVer:
            changes.length && !requests.length
              ? 'attachment' + changes.length
              : 'v' + Math.max(1, requests.length),
          OrderDate: '2026-12-19',
          CustomerId: 1,
          ServTypeId: 0,
          ServNameId: 3,
          CustAgentId: 9,
          ...(saved && requests.at(-1).values)
        },
        bill: requests.findLast((request) => request.bill)?.bill ?? null,
        invoice: saved?.invoice ?? null,
        boxes: saved ? [{ ...saved.boxes[0].values, Id: 11, RowVer: 'box-v1' }] : [],
        goods: saved ? [{ ...saved.goods[0].values, Id: 21, ContainerId: 11 }] : [],
        parts: [],
        events: [],
        files: [file, { Id: 72, AttnName: 'HiddenFile', NeAudit: false }],
        costs: [],
        documents: [],
        fees: []
      }
    }
    return r.fulfill({ json: { code: 0, data } })
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await page.goto('/sea-orders')
  await click('编辑')
  const input = page.getByRole('combobox', { name: '业务子类' })
  const subtype = page.locator('.ant-select').filter({ has: input })
  await expect(subtype).not.toHaveText('0')
  await click('保存修改')
  await expect(page.getByText('请选择业务子类', { exact: true })).toBeVisible()
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(subtype).toContainText('集装箱')
  await subtype.hover()
  await subtype.locator('.ant-select-clear').click()
  await expect(subtype).not.toContainText('集装箱')
  await click('保存修改')
  await expect(page.getByText('请选择业务子类', { exact: true })).toBeVisible()
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(subtype).toContainText('集装箱')
  await page.getByLabel('备注', { exact: true }).fill('订单备注测试')
  await click('提交审核')
  await expect(page.getByText('提交审核前请上传必传附件：Invoice')).toBeVisible()
  expect(reviews).toHaveLength(0)
  await expect(page.getByText('Invoice', { exact: true })).toBeVisible()
  await expect(page.getByText('HiddenFile')).toHaveCount(0)
  async function upload(name, large = false) {
    await click(name)
    const popup = page.getByRole('dialog', { name: name + ' · Invoice' })
    await popup.locator('input[type=file]').setInputFiles({
      name: 'sample.pdf',
      mimeType: 'application/pdf',
      buffer: large ? Buffer.alloc(2 * 1024 * 1024 + 1) : Buffer.from('test')
    })
    if (large) await expect(popup.getByRole('radio', { name: /分片上传/ })).toBeChecked()
    await click('开始上传')
  }
  await upload('上传')
  await expect(page.getByText('1.pdf')).toBeVisible()
  await upload('重新上传')
  await expect(page.getByText('附件更新失败')).toBeVisible()
  await expect(page.getByText('1.pdf')).toBeVisible()
  await click('开始上传')
  await expect(page.getByText('2.pdf')).toBeVisible()
  expect(uploadId).toBe(2)
  await click('删除')
  await click('确认删除')
  await expect(page.getByText('删除文件失败')).toBeVisible()
  await expect(page.getByText('2.pdf')).toBeVisible()
  expect(changes).toHaveLength(2)
  await click('删除')
  await click('确认删除')
  await expect(page.getByText('待上传', { exact: true })).toBeVisible()
  expect(deletions).toEqual([
    ['POST', '2', 2],
    ['POST', '2', 2]
  ])
  expect(changes[2]).toMatchObject({ attachmentId: 71, formFileId: null })
  await upload('上传', true)
  await expect(page.getByText('3.pdf')).toBeVisible()
  expect(chunks).toBe(5)
  expect(changes.map((x) => x.formFileId)).toEqual([1, 2, null, 3])
  expect(changes[0]).toMatchObject({ orderId: 6, attachmentId: 71, rowVer: 'v1' })
  expect(changes[2].rowVer).toBe('attachment2')
  await click('订单信息')
  await expect(page.getByLabel('备注', { exact: true })).toHaveValue('订单备注测试')
  await click('提单信息')
  const parties = page.getByRole('heading', { name: '收发货人' }).locator('..')
  await expect(parties.locator('.ant-form-item-label')).toHaveText([
    '收货主体*',
    '收货人',
    '收货地址',
    'VAT 税号',
    '发货人',
    '发货地址',
    '备注'
  ])
  await page.getByLabel('提单号', { exact: true }).fill('BL-123')
  const consigneeInput = page.getByRole('combobox', { name: '收货主体' })
  const consignee = parties.locator('.ant-select').filter({ has: consigneeInput })
  await click('订单信息')
  await click('提交前检查')
  await expect(page.getByText('请选择收货主体', { exact: true })).toBeVisible()
  await consigneeInput.press('ArrowDown')
  await consigneeInput.press('Enter')
  await expect(parties.getByLabel('收货人', { exact: true })).toHaveValue('Consignee')
  await expect(parties.getByLabel('收货地址', { exact: true })).toHaveValue('Riyadh')
  const vat = parties.getByLabel('VAT 税号', { exact: true })
  await expect(vat).toHaveValue('00123')
  const selectConsignee = async (label) => {
    await consigneeInput.click()
    await page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click()
  }
  await vat.clear()
  await selectConsignee('C8 · Consignee')
  await expect(vat).toHaveValue('00123')
  await selectConsignee('C9 · Second')
  await expect(vat).toHaveValue('456')
  await selectConsignee('C10 · Third')
  await expect(vat).toHaveValue('')
  await expect(vat).toHaveAttribute('placeholder', '未登记税号，可手动填写')
  await vat.fill('789')
  await click('订单信息')
  await click('提单信息')
  await expect(vat).toHaveValue('789')
  await consignee.hover()
  await consignee.locator('.ant-select-clear').click()
  await expect(vat).toHaveValue('')
  for (const action of ['保存修改', '提交审核']) {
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
  const carrierInput = page.getByRole('combobox', { name: '船公司' })
  const carrier = page.locator('.ant-select').filter({ has: carrierInput })
  await carrierInput.click()
  const choices = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
  await expect(choices).toHaveText(['S1 · 测试船公司'])
  await carrierInput.fill('S1')
  await choices.click()
  await expect(carrier).toContainText('测试船公司')
  await click('商业发票')
  await page.getByLabel('发票号', { exact: true }).fill('INV-123')
  await page.getByLabel('币种', { exact: true }).fill('usd')
  await click('提交审核')
  await expect(page.getByText('提交审核前请至少添加一条货柜明细')).toBeVisible()
  expect(reviews).toHaveLength(0)
  await click('新增货柜')
  await dialog.getByLabel('柜号', { exact: true }).fill('TEMP01')
  await dialog.getByRole('button', { name: '返回', exact: true }).click()
  await click('提交审核')
  await expect(page.getByText('提交审核前请至少添加一条商品明细')).toBeVisible()
  expect(reviews).toHaveLength(0)
  await click('新增商品')
  await dialog.getByLabel('商品名称', { exact: true }).fill('杯子')
  await dialog.locator('.ant-select').first().click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: 'TEMP01' }).click()
  await dialog.getByLabel('单价', { exact: true }).fill('15')
  await click('完成')
  await click('提单信息')
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-123')
  expect(requests).toHaveLength(0)
  await click('保存修改')
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await click('保存修改')
  const saveButton = page.getByRole('button', { name: '保存修改' })
  await expect(page.getByText('海运订单已保存')).toBeVisible()
  await expect(saveButton).toBeEnabled()
  await expect(page).toHaveURL(/\/sea-orders\?edit=6$/)
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('未保存', { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-123')
  await expect(vat).toHaveValue('00123')
  expect(requests).toHaveLength(2)
  expect(requests[1]).toEqual(requests[0])
  expect(requests[1]).toMatchObject({
    orderId: 6,
    rowVer: 'attachment4',
    values: { Remark: '订单备注测试', ServTypeId: 2, ServNameId: 3, CustAgentId: 9 },
    bill: { WaybillNo: 'BL-123', CarrierId: 12, ConsigneeId: 8, VatNo: '00123' },
    invoice: { InvoiceNo: 'INV-123', Currency: 'USD' },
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
    bill: { WaybillNo: 'BL-124' },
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
  await expect(dialog).toBeVisible()
  expect(reviews).toHaveLength(2)
  expect(reviews[1]).toEqual(reviews[0])
  expect(reviews[1]).toMatchObject({
    orderId: 6,
    rowVer: 'v4',
    values: { Remark: '提交审核前修改', ServTypeId: 2 }
  })
  await expect(dialog.getByRole('button', { name: '编辑订单' })).toHaveCount(0)
  status = 30
  await page.goto('/sea-orders?edit=6')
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
