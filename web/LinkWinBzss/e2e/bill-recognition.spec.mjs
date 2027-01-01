import { test, expect } from '@playwright/test'

for (const variant of [
  'existing',
  'new',
  'invoice',
  'invoice-legacy',
  'auth',
  'RendererUnavailable',
  'InputProtection',
  'PdfWorkspaceUnavailable'
]) {
  const retry = ['RendererUnavailable', 'InputProtection', 'PdfWorkspaceUnavailable'].includes(
    variant
  )
  test(
    retry
      ? `发票智能识别跳过旧错误 ${variant} 并只提交一次`
      : variant === 'auth'
        ? '智能识别仅在登录服务确认会话过期时退出'
        : variant === 'new'
          ? '未匹配时保存收件人并回填新 ID'
          : variant === 'invoice-legacy'
            ? '发票单独核对，兼容旧版识别结果并保留已有出口商'
            : variant === 'invoice'
              ? '发票单独核对，保护原值并在保存后记录采用字段'
              : '上传提单后核对并立即保存，保留已有值及货柜关联，订单保存后同步采用记录',
    async ({ page }, testInfo) => {
      const legacy = variant === 'invoice-legacy'
      const invoice = variant === 'invoice' || legacy || retry
      const creating = variant === 'new'
      const created = []
      const carriers = []
      await page.route('**/bzss/api/base/supplier', (r) => {
        carriers.push(r.request().postDataJSON())
        return ok(r, 29)
      })
      const ports = []
      test.setTimeout(90000)
      const ok = (route, data) => route.fulfill({ json: { code: 0, data } })
      await page.route('**/base/api/basc/country**', (r) =>
        ok(r, {
          total: 1,
          items: [{ id: 1, code2: 'SA', code3: 'SAU', displayName: '沙特阿拉伯' }]
        })
      )
      await page.route('**/base/api/basc/option/PortType**', (r) =>
        ok(r, { total: 1, items: [{ itemCode: 'SeaPort', displayName: '海港' }] })
      )
      await page.route('**/bzss/api/base/cust-port', (r) => {
        ports.push(r.request().postDataJSON())
        return ok(r, 23)
      })
      await page.route('**/bzss/api/base/consignee', (r) => {
        created.push(r.request().postDataJSON())
        return ok(r, 19)
      })
      await page.route('**/base/api/auth/**', (r) =>
        ok(
          r,
          r.request().url().includes('menus')
            ? []
            : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
        )
      )
      await page.route('**/base/api/basc/currency**', (r) =>
        ok(r, { items: [{ code: 'USD', nameCn: '美元' }], total: 1 })
      )
      await page.route('**/file/api/file/bucket**', (r) =>
        ok(r, { items: [{ bucketName: 'test' }] })
      )
      await page.route('**/file/api/file/file/upload', (r) => ok(r, { id: 1001 }))
      await page.route('**/file/api/file/file/1001/content', (r) =>
        r.fulfill({
          contentType: 'image/png',
          body: Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            'base64'
          )
        })
      )
      const order = {
        Id: 6,
        OrderNo: 'TEST-006',
        Status1i: 10,
        Status2i: 0,
        RowVer: 'a',
        OrderDate: '2026-12-19',
        CustomerId: 1,
        ServTypeId: 2,
        ServNameId: 3,
        CustAgentId: 9
      }
      const file = {
        Id: 71,
        AttnType: invoice ? 'Invoice' : 'BL',
        OcrAction: invoice ? 'Invoice' : 'BL',
        AttnName: invoice ? '发票Invoice' : '提单B/L',
        IsUpload: false,
        NeAudit: true,
        IsNeedful: true,
        FormFileId: 0
      }
      if (variant === 'auth' || retry)
        Object.assign(file, { FormFileId: 1001, IsUpload: true, FileNameO: 'test.png' })
      let failedSave
      const requests = [],
        calls = [],
        receipt = []
      await page.route('**/bzss/api/order/sea-order/**', (r) => {
        const op = r.request().url().split('/').at(-1)
        if (op.startsWith('broker-codes?')) return ok(r, { brokerAuthCodes: ['0012'] })
        if (op === 'options')
          return ok(r, {
            customers: [{ Id: 1, NameCn: '示例客户' }],
            types: [{ Id: 2, NameCn: '集装箱', Code: 'JZX' }],
            custAgents: [{ Id: 9, NameCn: '代理' }],
            products: [{ Id: 3, NameCn: '清关', Parts: 'HYCG', IsSale: true, IsActived: true }],
            carriers: [{ Id: 12, NameEn: 'Example Line' }],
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
                ParentStatus: 10,
                DisplayName: '待确认',
                Parts: 'HYCG',
                IsActived: true,
                IsVisibled: true
              }
            ],
            consignees: [
              { Id: 7, NameEn: 'Example Trading', CustVatNo: creating ? '00123' : 'other' },
              ...(created.length ? [{ Id: 19, NameEn: 'New Trading', Code: 'NEW' }] : [])
            ],
            ports: [
              { Id: 1, Num: 10, Code: 'JEDDAH', DisplayName: '吉达港' },
              ...(ports.length ? [{ Id: 23, Code: 'NEWPORT', DisplayName: '新港' }] : [])
            ],
            fees: [],
            suppliers: []
          })
        if (op === 'search')
          return ok(r, {
            items: [{ OrderId: 6, OrderNo: order.OrderNo, OrderStatus: 10, OrderStage: 0 }],
            total: 1,
            primary: [],
            counts: [],
            stages: []
          })
        if (op === 'attachment') {
          Object.assign(file, { FormFileId: 1001, IsUpload: true, FileNameO: 'test.png' })
          order.RowVer = 'b'
          return ok(r, { file, rowVer: 'b' })
        }
        if (op === 'save') {
          const data = r.request().postDataJSON()
          if (legacy && !failedSave) {
            failedSave = data
            return r.fulfill({ json: { code: 400, message: '模拟保存失败' } })
          }
          requests.push(data)
          order.RowVer = 'c'
          return ok(r, 6)
        }
        const saved = requests.at(-1)
        return ok(r, {
          header: order,
          bill: saved?.bill ?? {
            WaybillNo: 'KEEP',
            Vessel: 'Existing ship',
            ShipperName: invoice ? 'Keep Exporter' : null,
            ConsigneeId: invoice ? 7 : null,
            CustomsPortId: invoice ? 1 : null,
            BrokerAuthCode: invoice ? '0012' : null
          },
          invoice:
            saved?.invoice ??
            (invoice
              ? {
                  ExporterName: 'Keep Exporter',
                  TransType: 'SEA',
                  DealDetails: 'CIF',
                  Remark: 'KEEP',
                  IsPaymentVoucher: !legacy
                }
              : null),
          boxes: saved?.boxes.length
            ? saved.boxes.map(({ key, values }) => ({
                ...values,
                Id: key > 0 ? key : 23,
                RowVer: 'v2'
              }))
            : [
                {
                  Id: 22,
                  RowVer: 'box-v1',
                  ContainerNo: 'TCNU2432652',
                  SealNo: 'KEEP-SEAL',
                  DeliveryAddress: 'KEEP-ADDRESS'
                }
              ],
          goods: [],
          files: [file],
          parts: [],
          events: [],
          documents: [],
          fees: [],
          costs: []
        })
      })
      await page.route('**/docs/api/doc/recognition**', (r) => {
        const url = r.request().url()
        if (url.includes('/profiles?')) return ok(r, [{ profileCode: 'BL_MSC', zh: 'MSC 提单' }])
        if (url.endsWith('/apply')) {
          receipt.push(r.request().postDataJSON())
          return ok(r, 1)
        }
        if (r.request().method() === 'POST') {
          calls.push(r.request().postDataJSON())
          return ok(r, 123)
        }
        if (variant === 'existing' && calls.length === 1 && !url.includes('successFileId=1001'))
          return ok(r, {
            id: 123,
            statusi: 3,
            errorCode: 'ProviderArrearage',
            businessId: 6,
            attachmentId: 71,
            formFileId: 1001
          })
        const previous = url.includes('successFileId=1001')
        return ok(r, {
          id: previous ? 13 : 123,
          statusi: previous ? 4 : 2,
          businessId: 6,
          attachmentId: 71,
          formFileId: 1001,
          result: invoice
            ? {
                Invoice: {
                  InvoiceNo: 'INV001',
                  [legacy ? 'Exporter' : 'ExporterName']: 'Change',
                  InvoiceDate: '2026-10-02',
                  TtlAmount: 125.6789,
                  Currency: 'USD',
                  TransType: 'AIR',
                  DealDetails: 'FOB',
                  IsPaymentVoucher: legacy,
                  Remark: 'ignore'
                }
              }
            : {
                Bill: {
                  WaybillNo: 'NEW',
                  CarrierName: creating ? 'New Line' : 'EXAMPLE LINE',
                  Vessel: 'New ship',
                  VoyageNo: '006W',
                  ETD: '2026-05-01',
                  BookingNo: 'BK-NEW',
                  ShipperAddress: 'New address',
                  OriginPortName: '南沙港, CHINA',
                  DestPortName: 'JEDDAH, SAUDI ARABIA',
                  CustomsPortCode: creating ? 'NEWPORT' : calls.length > 1 ? ' jeddah ' : null,
                  CustomsPortName: creating ? 'New port' : calls.length > 1 ? 'Jeddah' : null,
                  ConsigneeName: creating ? 'New Trading' : 'EXAMPLE   Trading',
                  ConsigneeAddress: 'Jeddah',
                  VatNo: '00123',
                  Packages: 1035,
                  OnBoardDate: '2026-05-02'
                },
                Containers: [
                  {
                    ContainerNo: 'TCNU 2432652',
                    SealNo: 'SECOND',
                    Packages: 518,
                    GrossWeight: 27220
                  },
                  {
                    ContainerNo: 'TCNU7214355',
                    SizeType: 'HC40',
                    Packages: 517,
                    GrossWeight: 27250
                  }
                ]
              },
          validation: invoice
            ? { Warnings: ['TransType', 'DealDetails', 'IsPaymentVoucher'] }
            : {
                Warnings: ['Mismatch.GrossWeight'],
                Conflicts: { GrossWeight: { Reported: 54475, Calculated: 54470 } }
              }
        })
      })
      const click = (name) => page.getByRole('button', { name, exact: true }).click()
      await page.goto('/order/sea-order')
      await click('编辑')
      await click('订单附件')
      if (retry) {
        await page.route('**/docs/api/doc/recognition/latest**', (r) =>
          ok(r, {
            id: 23,
            statusi: 3,
            errorCode: variant,
            businessId: 6,
            attachmentId: 71,
            formFileId: 1001
          })
        )
        await click('智能识别')
        await expect(page.getByRole('dialog', { name: '核对发票识别结果' })).toBeVisible()
        expect(calls).toHaveLength(1)
        expect(requests).toHaveLength(0)
        return
      }
      if (variant === 'auth') {
        let expired = false
        await page.route('**/base/api/auth/me', (r) =>
          expired ? r.fulfill({ status: 401 }) : ok(r, { id: 1 })
        )
        await page.route('**/docs/api/doc/recognition/latest**', (r) => r.fulfill({ status: 401 }))
        await click('智能识别')
        await expect(page.getByText(/单据服务认证失败/)).toBeVisible()
        await expect(page).toHaveURL(/sea-order/)
        expired = true
        await click('智能识别')
        await expect(page).toHaveURL(/login/)
        return
      }
      const choose = page.waitForEvent('filechooser')
      await click(invoice ? '上传 · 发票Invoice' : '上传 · 提单B/L')
      await (
        await choose
      ).setFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from('test') })
      await click('开始上传')
      if (variant === 'existing') {
        await expect(page.getByText(/识别服务账号欠费/)).toBeVisible()
        await click('核对上次成功结果')
      } else await click('核对结果')
      expect(calls).toHaveLength(1)
      expect(calls[0]).toMatchObject({
        sourceType: 'Order',
        businessId: 6,
        attachmentId: 71,
        formFileId: 1001
      })
      if (invoice) {
        const review = page.getByRole('dialog', { name: '核对发票识别结果' })
        const exporter = review.getByRole('textbox', { name: '出口商', exact: true })
        const warning = review.getByText('与提单发货人「Keep Exporter」不一致')
        await expect(review.getByText(/运输方式|成交条款|付款凭证/)).toHaveCount(0)
        await expect(review.getByText('请人工核对')).toHaveCount(0)
        await expect(review.getByText('原值 · Keep Exporter')).toBeVisible()
        await expect(exporter).toHaveValue('Change')
        await expect(warning).toBeVisible()
        await expect(review.getByRole('checkbox', { name: '出口商' })).not.toBeChecked()
        await page.screenshot({ path: testInfo.outputPath('invoice-review.png') })
        await click('取消')
        expect(requests).toHaveLength(0)
        await click('核对结果')
        if (!legacy) {
          await exporter.fill('KEEP  Exporter')
          await expect(warning).toHaveCount(0)
          await exporter.fill('Change')
          await expect(warning).toBeVisible()
        }
        await click('确认填入并保存')
        await expect(page.getByLabel('发票号', { exact: true })).toHaveValue('INV001')
        await expect(page.getByText(/运输方式|成交条款|付款凭证/)).toHaveCount(0)
        await expect(page.getByRole('heading', { name: '金额与备注' })).toBeVisible()
        await expect(page.getByLabel('出口商', { exact: true })).toHaveValue(
          legacy ? 'Keep Exporter' : 'Change'
        )
        if (!legacy)
          await expect(page.getByText('与提单发货人「Keep Exporter」不一致')).toBeVisible()
        if (legacy) {
          await expect(page.getByText('模拟保存失败')).toBeVisible()
          expect(receipt).toHaveLength(0)
          await click('保存修改')
        }
        await expect.poll(() => requests.length).toBe(1)
        if (legacy) expect(requests[0]).toEqual(failedSave)
        expect(requests[0].invoice).toMatchObject({
          InvoiceNo: 'INV001',
          InvoiceDate: '2026-10-02',
          ExporterName: legacy ? 'Keep Exporter' : 'Change',
          Currency: 'USD',
          TtlAmount: 125.6789,
          Remark: 'KEEP'
        })
        for (const key of ['Exporter', 'TransType', 'DealDetails', 'IsPaymentVoucher'])
          expect(requests[0].invoice).not.toHaveProperty(key)
        expect(requests[0].bill).toBeNull()
        expect(requests[0].boxes).toHaveLength(0)
        await expect.poll(() => receipt.length).toBe(1)
        expect(receipt[0]).toMatchObject({
          bill: [],
          containers: [],
          invoice: [
            'InvoiceNo',
            'InvoiceDate',
            ...(legacy ? [] : ['ExporterName']),
            'Currency',
            'TtlAmount'
          ],
          previousVersion: 'b'
        })
        return
      }
      const dialog = page.getByRole('dialog', { name: '核对提单识别结果' })
      const tab = (name) => dialog.getByRole('tab', { name, exact: true })
      await expect(dialog.getByRole('tab')).toHaveText(
        creating
          ? ['提单信息', '货柜信息', '船公司', '清关口岸', '提单收件人']
          : ['提单信息', '货柜信息']
      )
      const titleBox = await dialog.locator('.ant-modal-title').boundingBox()
      const tabBox = await tab('提单信息').boundingBox()
      if (page.viewportSize().width >= 768) {
        expect(
          Math.abs(titleBox.y + titleBox.height / 2 - tabBox.y - tabBox.height / 2)
        ).toBeLessThan(2)
        expect(tabBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width)
      } else {
        expect(tabBox.y).toBeGreaterThan(titleBox.y + titleBox.height)
      }
      await tab('货柜信息').click()
      await expect(dialog.getByLabel('柜号 1').first()).toBeVisible()
      await tab('提单信息').click()
      await expect(dialog.getByText(/54475/)).toBeVisible()
      if (!creating) {
        await expect(dialog.getByText(/仅识别到卸货港/)).toBeVisible()
        await expect(dialog.getByRole('checkbox', { name: '清关口岸' })).not.toBeChecked()
        await expect(
          dialog.getByText('10 · JEDDAH · 吉达港', { exact: true }).first()
        ).toBeVisible()
      }
      await expect(dialog.getByText('预计离港', { exact: true })).toHaveCount(0)
      await page.screenshot({ path: testInfo.outputPath('bill-review.png') })
      await click('取消')
      expect(requests).toHaveLength(0)
      if (creating) {
        await click('核对结果')
        await tab('船公司').click()
        await dialog.getByLabel('船公司编码').fill('NEWLINE')
        await tab('货柜信息').click()
        await tab('船公司').click()
        await expect(dialog.getByLabel('船公司编码')).toHaveValue('NEWLINE')
        await dialog.locator('#billCarrier_names_zh').fill('新船公司')
        await dialog.locator('#billCarrier_countryId').click()
        await page
          .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
          .filter({ hasText: '沙特阿拉伯' })
          .click()
        await click('保存船公司')
        await expect(tab('船公司')).toHaveCount(0)
        expect(carriers[0]).toMatchObject({
          code: 'NEWLINE',
          countryId: 1,
          suppTypes: ['Shipping'],
          names: { zh: '新船公司', en: 'New Line' }
        })
        await tab('提单收件人').click()
        await expect(dialog.getByLabel('收件人地址')).toHaveValue('Jeddah')
        const controls = dialog.locator(
          '[id$="-panel-consignee"] .ant-form-item-control-input-content'
        )
        await expect(controls).toHaveCount(5)
        const edges = await controls.evaluateAll((nodes) =>
          nodes.map((node) => {
            const { left, right } = node.getBoundingClientRect()
            return [Math.round(left), Math.round(right)]
          })
        )
        for (const edge of edges) expect(edge).toEqual(edges[0])
        await expect(dialog.getByLabel('收件人地址')).toHaveAttribute('maxlength', '255')
        await dialog.getByLabel('收件人地址').fill('A'.repeat(255))
        await expect(dialog.getByLabel('VAT 登记号')).toHaveValue('00123')
        await dialog.getByLabel('收件人编码').fill('NEW')
        await dialog.getByLabel('本地名称').fill('本地名称测试')
        await dialog.getByRole('combobox', { name: '国家' }).last().click()
        await page.getByText('沙特阿拉伯', { exact: true }).last().click()
        await click('保存收件人')
        await expect(dialog.getByText('保存收件人', { exact: true })).toHaveCount(0)
        expect(created).toHaveLength(1)
        await tab('清关口岸').click()
        const port = dialog.getByRole('region', { name: '保存清关口岸' })
        await expect(port.locator('#billPort_code')).toHaveValue('NEWPORT')
        await port.locator('#billPort_num').fill('40')
        await port.locator('#billPort_names_zh').fill('新港')
        await port.locator('#billPort_countryId').click()
        await page
          .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
          .filter({ hasText: '沙特阿拉伯' })
          .click()
        await port.getByRole('button', { name: '保存清关口岸' }).click()
        await expect(port).toHaveCount(0)
        expect(ports[0]).toMatchObject({
          code: 'NEWPORT',
          num: 40,
          portType: 'SeaPort',
          countryId: 1,
          names: { zh: '新港' }
        })
        expect(created[0]).toMatchObject({
          nameEn: 'New Trading',
          nameLc: '本地名称测试',
          code: 'NEW',
          countryId: 1,
          address: 'A'.repeat(255),
          custVatNo: '00123',
          fromBill: true
        })
        expect(requests).toHaveLength(0)
      } else {
        await click('重新识别')
        await page.getByText('MSC 提单', { exact: true }).click()
        await expect.poll(() => calls.length).toBe(2)
        expect(calls[1].profileCode).toBe('BL_MSC')
        await expect(dialog.getByText('保存收件人', { exact: true })).toHaveCount(0)
      }
      await click('确认填入并保存')
      await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('KEEP')
      await expect(page.getByLabel('目的港', { exact: true })).toHaveValue('JEDDAH, SAUDI ARABIA')
      await expect(page.getByLabel('起运港', { exact: true })).toHaveValue('南沙港, CHINA')
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0].bill).toMatchObject({
        WaybillNo: 'KEEP',
        Vessel: 'Existing ship',
        VoyageNo: '006W',
        OriginPortName: '南沙港, CHINA',
        DestPortName: 'JEDDAH, SAUDI ARABIA',
        ConsigneeId: creating ? 19 : 7,
        CustomsPortId: creating ? 23 : 1,
        BrokerAuthCode: null,
        CarrierId: creating ? 29 : 12,
        GrossWeight: null
      })
      expect(requests[0].bill).not.toHaveProperty('ETD')
      expect(requests[0].bill).not.toHaveProperty('BookingNo')
      expect(requests[0].bill).not.toHaveProperty('ShipperAddress')
      expect(requests[0].bill).not.toHaveProperty('ConsigneeAddress')
      expect(requests[0].bill).not.toHaveProperty('VatNo')
      expect(requests[0].boxes).toHaveLength(2)
      expect(requests[0].boxes[0]).toMatchObject({
        key: 22,
        rowVer: 'box-v1',
        values: { DeliveryAddress: 'KEEP-ADDRESS', SealNo: 'KEEP-SEAL', Packages: 518 }
      })
      expect(requests[0].boxes[1]).toMatchObject({
        key: -1,
        values: { ContainerNo: 'TCNU7214355', Packages: 517 }
      })
      await expect.poll(() => receipt.length).toBe(1)
      expect(receipt[0].previousVersion).toBe('b')
    }
  )
}
