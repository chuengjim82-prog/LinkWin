import { test, expect } from '@playwright/test'
import { languageSwitchTest } from '../../shared/tests/language-switch.mjs'

languageSwitchTest(test, expect, '/basc/currency')

test('四级服务目录切换语言保留业务类型、分类和输入', async ({ page }) => {
  const languages = [
    { language: 2, langCode: 'en', langName: 'English', isDefault: true, isFromRtl: false },
    { language: 3, langCode: 'ar', langName: 'العربية', isDefault: false, isFromRtl: true }
  ]
  let active = languages[0]
  await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname
    let data = []
    if (/\/auth\/(refresh|me)$/.test(path))
      data = {
        token: 'fixture',
        userName: 'demo',
        nickName: 'Test',
        expiresIn: 900,
        ...active,
        languagePreference: active.language
      }
    if (path.endsWith('/auth/languages')) data = languages
    if (path.endsWith('/auth/language-resources'))
      data =
        active.language === 2
          ? {
              'Page.Serv1Kind': { ManageButton: 'Organize' },
              'Page.Serv3Name': { Guide: 'Product help' },
              'Page.Serv2Type': { Title: 'Subtype' },
              'Page.Serv4Item': { code: 'Service code' }
            }
          : {}
    if (path.endsWith('/serv1-kind'))
      data = {
        items: [
          {
            id: 1,
            code: 'SEA',
            displayName: '海运',
            names: { zh: '海运', en: 'Ocean', ar: 'بحري' }
          },
          { id: 2, code: 'AIR', displayName: '空运', names: { zh: '空运', en: 'Air', ar: 'جوي' } }
        ],
        total: 2
      }
    if (/\/serv[234]-/.test(path)) data = { items: [], total: 0 }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/base/services')
  const button = (name) => page.getByRole('button', { name })
  await expect(button('Product help')).toBeVisible({ timeout: 20000 })
  await expect(page).toHaveTitle(/Business Service Definitions/)
  await expect(button('Manage business types')).toContainText('Organize')
  await page.getByRole('tab', { name: 'Air' }).click()
  const catalog = page.locator('#service-catalog')
  await catalog.getByText('Subtype', { exact: true }).click()
  await expect(button('Add Subtype')).toBeVisible()
  await catalog.getByText('Basic service', { exact: true }).click()
  await button('Add Basic service').click()
  const code = page.getByRole('textbox', { name: 'Service code', exact: true })
  await code.fill('CUSTOMS')
  active = languages[1]
  await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('textbox', { name: 'الرمز', exact: true })).toHaveValue('CUSTOMS')
  await expect(page.getByText('إضافة الخدمة الأساسية', { exact: true }).first()).toBeVisible()
  // 手机编辑页会隐藏业务类型栏，返回列表后再核对原来的选中项。
  await page.goBack()
  await expect(button('إضافة الخدمة الأساسية')).toBeVisible()
  await expect(page).toHaveTitle(/تعريفات خدمات الأعمال/)
  await expect(page.locator('#service-catalog-tab-2')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#service-catalog-tab-2')).toHaveText('جوي')
})

for (const part of ['attn', 'cost', 'components']) {
  test('服务关联多语言 ' + part, async ({ page }) => {
    const lang = {
      language: 3,
      langCode: 'ar',
      langName: 'العربية',
      isFromRtl: true,
      isDefault: true
    }
    const service = {
      id: 8,
      code: 'CC',
      servKindId: 1,
      displayName: '清关',
      names: { zh: '清关', ar: 'التخليص' },
      isActived: true
    }
    const fee = { id: 11, names: { zh: '报关费', ar: 'رسوم البيان' }, displayName: '报关费' }
    const records = {
      'serv1-kind': [
        { id: 1, code: 'SEA', displayName: '海运', names: { zh: '海运', ar: 'الشحن البحري' } }
      ],
      'serv4-item': [service],
      'serv3-name': [{ ...service, id: 7, names: { zh: '产品', ar: 'المنتج البحري' } }],
      'services-view': [
        {
          id: 6,
          servNameId: 7,
          servItemId: 8,
          servItemDisplayName: '清关',
          servItemNames: service.names,
          sortIndex: 2,
          isActived: true
        }
      ],
      'serv5-attn': [
        { id: 33, servKindId: 0, attnType: 'Invoice', names: { zh: '发票', ar: 'الفاتورة' } }
      ],
      'serv2-type': [{ id: 7, servKindId: 1, code: 'JZX', names: { zh: '集装箱', ar: 'حاوية' } }],
      'serv4-item-attn': [
        {
          id: 3,
          servAttnId: 33,
          servTypeId: 7,
          servItemId: 8,
          servKindId: 1,
          servStatusId: 29,
          servStatusNames: { zh: '清关中', ar: 'قيد التخليص' },
          attnType: 'Invoice',
          names: { zh: '发票', en: 'Invoice', ar: 'الفاتورة' },
          fileType: 'PDF',
          sortIndex: 1
        }
      ],
      'serv6-status': [
        {
          id: 29,
          servKindId: 1,
          servItemId: 0,
          statusLevel: 2,
          objectType: 1,
          isActived: true,
          statuss: 'Sea.Clear',
          names: { zh: '清关中', ar: 'قيد التخليص' }
        }
      ],
      'serv4-item-cost-view': [
        {
          id: 4,
          servKindId: 1,
          servItemId: 8,
          feeItemId: 11,
          feeItemNames: fee.names,
          feeItemDisplayName: fee.displayName,
          isRequired: true,
          payType: 1,
          servStatusId: 29,
          servStatusNames: { zh: '清关中', ar: 'قيد التخليص' },
          sortIndex: 0
        }
      ],
      'fee-item-x-view': [
        {
          id: 44,
          servKindId: 1,
          servItemId: 8,
          feeItemId: fee.id,
          feeItemDisplayName: fee.displayName,
          feeItemNames: fee.names,
          feeItemIsActived: true
        }
      ]
    }
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const path = new URL(route.request().url()).pathname
      let data = []
      if (/\/auth\/(refresh|me)$/.test(path))
        data = { token: 'fixture', userName: 'demo', nickName: 'Test', expiresIn: 900, ...lang }
      if (path.endsWith('/auth/languages')) data = [lang]
      if (path.endsWith('/auth/language-resources'))
        data = {
          'Page.Serv4ItemAttn': { names: 'اسم المستند' },
          'Page.Serv4ItemCost': { Required: 'مطلوب', isRequired: 'هل الدفع إلزامي؟' },
          'Page.Serv3Name': { Sequence: 'تسلسل التنفيذ' }
        }
      const items = records[path.split('/').at(-1)]
      if (items) data = { items, total: items.length }
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(part === 'components' ? '/base/services' : '/base/serv4-item-' + part)
    await expect(page.getByRole('tab', { name: 'الشحن البحري' })).toBeVisible({ timeout: 20000 })
    if (part === 'components') {
      await page.getByRole('button', { name: 'المكونات', exact: true }).click()
      await expect(page.getByText('تسلسل التنفيذ 2', { exact: true })).toBeVisible()
      await expect(page.getByText('التخليص', { exact: true })).toBeVisible()
      return
    }
    await expect(page.getByRole('tab', { name: 'التخليص' })).toBeVisible()
    const edit = page.getByRole('button', { name: /^تعديل/ }).first()
    if (part === 'attn') {
      await expect(page.getByText('الفاتورة', { exact: true })).toBeVisible()
      await expect(page.getByText('قيد التخليص', { exact: true })).toBeVisible()
      await edit.click()
      await expect(page.getByRole('combobox', { name: 'مرحلة الرفع' })).toBeVisible()
      await expect(page.getByRole('dialog')).toContainText('قيد التخليص · الطلب · Sea.Clear')
      await expect(page.getByRole('dialog')).toContainText('Invoice · الفاتورة')
      await expect(page.getByRole('dialog')).toContainText('JZX · حاوية')
    } else {
      await expect(page.getByText('رسوم البيان', { exact: true })).toBeVisible()
      await expect(page.getByText('مطلوب', { exact: true })).toBeVisible()
      await expect(page.getByText('قيد التخليص', { exact: true })).toBeVisible()
      await edit.click()
      await expect(page.getByRole('combobox', { name: 'بند الإيرادات والمصروفات' })).toBeVisible()
      await expect(page.getByRole('switch', { name: 'هل الدفع إلزامي؟' })).toBeChecked()
      await expect(page.getByRole('combobox', { name: 'مرحلة الدفع' })).toBeVisible()
      await expect(page.getByRole('dialog')).toContainText('قيد التخليص · الطلب · Sea.Clear')
    }
  })
}

for (const [path, endpoint, label] of [
  ['customers', 'customer', 'Client name'],
  ['suppliers', 'supplier', 'Supplier name'],
  ['customer-receivers', 'cs-receiver', 'Recipient']
]) {
  test('客户及供应商名称与原始值 ' + path, async ({ page }) => {
    const languages = [
      { language: 2, langCode: 'en', langName: 'English', isDefault: true, isFromRtl: false },
      { language: 3, langCode: 'ar', langName: 'العربية', isDefault: false, isFromRtl: true }
    ]
    let active = languages[0]
    const writes = []
    const common = { id: 1, countryId: 8, contact: 'Jim', phone: '12345', address: '深圳' }
    const company = { ...common, code: 'ABC', nameEn: 'Acme', nameCn: '测试公司' }
    const rows = {
      countries: [
        {
          id: 8,
          code2: 'CN',
          code3: 'CHN',
          names: { zh: '中国', en: 'China' }
        }
      ],
      cities: [
        {
          id: 9,
          countryId: 8,
          names: { zh: '深圳', en: 'Shenzhen' }
        }
      ],
      SuppType: [
        { id: 3, itemCode: 'TRUCK', names: { zh: '运输公司', en: 'Carrier', ar: 'الناقل' } }
      ],
      customer: [{ ...company, cityName: '深圳' }],
      supplier: [
        {
          ...common,
          code: 'ABC',
          names: { zh: '测试公司', en: 'Acme', ar: 'شركة الاختبار' },
          suppTypes: ['TRUCK']
        }
      ],
      'cs-receiver': [{ ...common, customerId: 123 }]
    }
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const req = route.request(),
        url = new URL(req.url()).pathname
      let data = []
      if (/\/auth\/(refresh|me)$/.test(url))
        data = {
          token: 'fixture',
          userName: 'test',
          nickName: 'Test',
          expiresIn: 900,
          ...active,
          languagePreference: active.language
        }
      if (url.endsWith('/auth/languages')) data = languages
      if (url.endsWith('/auth/language-resources'))
        data = {
          'Page.Customer': { nameEn: label },
          'Page.Supplier': { nameEn: label },
          'Page.CsReceiver': { contact: label }
        }
      const items = rows[url.split('/').at(-1)]
      if (items) data = { items, total: items.length }
      if (req.method() === 'PUT') {
        writes.push(req.postDataJSON())
        data = null
      }
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto('/base/' + endpoint)
    const row = page.locator('[data-row-key="1"]').first()
    await expect(row).toBeVisible({ timeout: 20000 })
    if (endpoint !== 'cs-receiver')
      await expect(
        row
          .locator('bdi')
          .filter({ hasText: /Acme|测试公司|شركة الاختبار/ })
          .first()
      ).toHaveText('Acme')
    if (endpoint === 'supplier') {
      await expect(row).toContainText('Carrier')
      active = languages[1]
      await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
      await expect(row).toContainText('الناقل')
      await expect(
        row
          .locator('bdi')
          .filter({ hasText: /Acme|测试公司|شركة الاختبار/ })
          .first()
      ).toHaveText('شركة الاختبار')
    }
    await row
      .getByRole('button', { name: /Edit|تعديل/ })
      .first()
      .click()
    const dialog = page.getByRole('dialog')
    const input =
      endpoint === 'supplier'
        ? dialog.locator('input[lang=en]')
        : dialog.getByRole('textbox', { name: label, exact: true })
    await expect(input).toHaveValue(endpoint === 'cs-receiver' ? 'Jim' : 'Acme')
    const field =
      endpoint === 'supplier'
        ? dialog
            .locator('.ant-form-item')
            .filter({ has: page.locator('input[lang=en]') })
            .locator('label')
        : dialog.locator('label').filter({ hasText: label })
    await expect
      .poll(
        async () =>
          (await input.boundingBox()).y -
          (await field.boundingBox()).y -
          (await field.boundingBox()).height
      )
      .toBeGreaterThanOrEqual(-1)
    if (endpoint === 'customer') await expect(dialog.getByText(/Shenzhen/).first()).toBeVisible()
    await dialog
      .locator(
        endpoint !== 'cs-receiver'
          ? '.ant-drawer-footer .ant-btn-primary'
          : '.ant-modal-footer .ant-btn-primary'
      )
      .click()
    await expect.poll(() => writes.length).toBe(1)
    const expected = { ...rows[endpoint][0] }
    delete expected.id
    expect(writes[0]).toMatchObject(expected)
  })
}

async function expectConsigneeUpload(request, ownerId) {
  const form = await new Response(request.postDataBuffer(), {
    headers: { 'Content-Type': request.headers()['content-type'] }
  }).formData()
  expect(Object.fromEntries(form)).toMatchObject({
    AppName: 'BZSS',
    AreaName: 'Base',
    OwnerKey: 'Consignee',
    OwnerId: String(ownerId)
  })
}

test('提单收件人阿语名称和文件替换保留原始文件名与绑定', async ({ page }) => {
  const lang = {
    language: 3,
    langCode: 'ar',
    langName: 'العربية',
    isFromRtl: true,
    isDefault: true
  }
  const writes = []
  const files = ['ConsigneeCR', 'VATCertificate', 'NationalAddress', 'ConsigneeLOA'].map(
    (attnType, i) => ({
      id: i + 10,
      attnType,
      formFileId: i === 1 ? 3 : 0,
      fileNameO: i === 1 ? 'Old.pdf' : ''
    })
  )
  const row = { id: 9, code: 'C9', nameEn: 'Acme', nameLc: 'شركة الاختبار', countryId: 1, files }
  await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/|file\/)?api\//, async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    let data = []
    if (/\/auth\/(refresh|me)$/.test(path))
      data = { token: 'fixture', userName: 'demo', nickName: 'Test', expiresIn: 900, ...lang }
    if (path.endsWith('/auth/languages')) data = [lang]
    if (path.endsWith('/auth/language-resources'))
      data = { 'Page.Consignee': { ConsigneeCR: 'شهادة السجل', RelatedFiles: 'ملفات الشركة' } }
    if (path.endsWith('/basc/country')) data = { items: [], total: 0 }
    if (path.endsWith('/consignee')) data = { items: [row], total: 1 }
    if (path.endsWith('/bucket')) data = { items: [{ bucketName: 'fixture' }] }
    if (path.endsWith('/file/upload')) {
      await expectConsigneeUpload(req, row.id)
      writes.push('upload')
      data = { id: 14, fileNameO: 'New.pdf', fileNameN: 'stored.pdf' }
    }
    if (path.endsWith('/consignee/files/11')) {
      const body = req.postDataJSON()
      writes.push(body)
      Object.assign(files[1], body)
    }
    if (path.endsWith('/delete')) writes.push(path.split('/').at(-2))
    if (path.endsWith('/content'))
      return route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4' })
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/base/consignee')
  const rowEl = page.locator('[data-row-key="9"]').first()
  await expect(rowEl).toBeVisible({ timeout: 20000 })
  await expect(rowEl).toContainText(/شركة الاختبار.*Acme/s)
  if (page.viewportSize().width < 768)
    await rowEl.getByRole('button', { name: /ملفات الشركة/ }).click()
  for (const title of [
    'شهادة السجل',
    'شهادة ضريبة القيمة المضافة',
    'العنوان الوطني',
    'خطاب التفويض'
  ])
    await expect(rowEl.getByText(title, { exact: true })).toBeVisible()
  const button = (name) => rowEl.getByRole('button', { name })
  const dialog = page.getByRole('dialog')
  await button(/^فتح /).click()
  await expect(dialog.getByText('Old.pdf')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  const picker = page.waitForEvent('filechooser')
  await button(/^استبدال /).click()
  await (
    await picker
  ).setFiles({ name: 'New.pdf', mimeType: 'application/pdf', buffer: Buffer.from('mock') })
  await expect(dialog.getByText('New.pdf')).toBeVisible()
  await dialog.getByRole('button', { name: 'بدء الرفع' }).click()
  await expect.poll(() => writes.length).toBe(3)
  expect(writes).toEqual([
    'upload',
    { formFileId: 14, fileNameO: 'New.pdf', fileNameN: 'stored.pdf' },
    '3'
  ])
  await expect(button(/^فتح /)).toHaveAttribute('title', 'New.pdf')
  await button(/^حذف /).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect.poll(() => writes.length).toBe(5)
  expect(writes.slice(3)).toEqual(['14', { formFileId: 0, fileNameO: '', fileNameN: '' }])
})

test('清关授权码阿语界面保留原始选项、名称与授权函绑定', async ({ page }) => {
  const lang = {
    language: 3,
    langCode: 'ar',
    langName: 'العربية',
    isFromRtl: true,
    isDefault: true
  }
  const writes = []

  const row = {
    id: 9,
    consigneeId: 2,
    custPortId: 3,
    authzNo: 'AUTH-1',
    begDate: '2026-01-01',
    endDate: '2026-12-31',
    authzTypei: 1,
    authzTypes: 'IMPORT',
    authzExpi: 2,
    authzExps: 'Multi Time',
    consigneeName: 'Acme',
    custPortName: 'Jeddah',
    formFileId: 5,
    fileNameO: 'Old.pdf',
    isActived: true
  }
  await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/|file\/)?api\//, async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    let data = []
    if (/\/auth\/(refresh|me)$/.test(path))
      data = { token: 'fixture', userName: 'demo', nickName: 'Test', expiresIn: 900, ...lang }
    if (path.endsWith('/auth/languages')) data = [lang]
    if (path.endsWith('/auth/language-resources'))
      data = { 'Page.ConsigneeNo': { AuthzNo: 'رمز التصريح' } }
    if (path.endsWith('/consignee-no')) data = { items: [row], total: 1 }
    if (path.endsWith('/consignee'))
      data = { items: [{ id: 2, code: 'C', nameEn: 'Acme', nameLc: 'شركة' }], total: 1 }
    if (path.endsWith('/cust-port'))
      data = { items: [{ id: 3, code: 'P', displayName: 'Jeddah', isActived: true }], total: 1 }
    if (path.endsWith('/consignee-no/9')) writes.push(req.postDataJSON())
    if (path.endsWith('/bucket')) data = { items: [{ bucketName: 'fixture' }] }
    if (path.endsWith('/file/upload')) {
      await expectConsigneeUpload(req, row.consigneeId)
      writes.push('upload')
      data = { id: 14, fileNameO: 'New.pdf', fileNameN: 'stored.pdf' }
    }
    if (path.endsWith('/consignee-no/9/file')) {
      const body = req.postDataJSON()
      writes.push(body)
      Object.assign(row, body)
    }
    if (path.endsWith('/delete')) writes.push(path.split('/').at(-2))
    if (path.endsWith('/content'))
      return route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4' })
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/base/consignee-no')
  const rowEl = page.locator('[data-row-key="9"]').first()
  await expect(rowEl).toBeVisible({ timeout: 20000 })

  for (const value of ['Acme', 'Jeddah', 'IMPORT', 'Multi Time'])
    await expect(rowEl).toContainText(value)
  const button = (name) => rowEl.getByRole('button', { name })
  const dialog = page.getByRole('dialog')
  await button(/^فتح /).click()
  await expect(dialog.getByText('Old.pdf')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  const picker = page.waitForEvent('filechooser')
  await button(/^استبدال /).click()
  await (
    await picker
  ).setFiles({ name: 'New.pdf', mimeType: 'application/pdf', buffer: Buffer.from('mock') })
  await expect(dialog.getByText('New.pdf')).toBeVisible()
  await dialog.getByRole('button', { name: 'بدء الرفع' }).click()
  await expect.poll(() => writes.length).toBe(3)
  expect(writes).toEqual([
    'upload',
    { formFileId: 14, fileNameO: 'New.pdf', fileNameN: 'stored.pdf' },
    '5'
  ])
  await expect(button(/^فتح /)).toHaveAttribute('title', 'New.pdf')

  await button(/^تعديل/).click()
  const code = dialog.getByRole('textbox', { name: 'رمز التصريح' })
  await expect(code).toHaveValue('AUTH-1')
  const label = await dialog.locator('label').filter({ hasText: 'رمز التصريح' }).boundingBox()
  expect((await code.boundingBox()).y).toBeGreaterThanOrEqual(label.y + label.height - 1)
  for (const value of ['C Acme', 'P Jeddah', 'IMPORT', 'Multi Time'])
    await expect(dialog.locator('.ant-select').filter({ hasText: value })).toHaveCount(1)
  await dialog.getByRole('button', { name: 'حفظ', exact: true }).last().click()
  await expect
    .poll(() => writes[3])
    .toMatchObject({
      authzTypei: 1,
      authzExpi: 2,
      consigneeId: 2,
      custPortId: 3,
      authzNo: 'AUTH-1'
    })
  await expect(dialog).toBeHidden()
  await button(/^حذف خطاب التفويض/).click()
  await expect(page.locator('.ant-popconfirm')).toContainText('هل تريد حذف خطاب التفويض؟')
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect.poll(() => writes.length).toBe(6)
  expect(writes.slice(4)).toEqual(['14', { formFileId: 0, fileNameO: '', fileNameN: '' }])
  await expect(button('رفع خطاب التفويض')).toBeVisible()
})
