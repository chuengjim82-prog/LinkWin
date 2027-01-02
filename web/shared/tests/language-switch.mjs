export function languageSwitchTest(test, expect, path) {
  test('切换语言、读取公共资源、同步偏好并恢复系统默认', async ({ page }) => {
    const options = ['zh', 'en', 'ar'].map((langCode, index) => ({
      language: index + 1,
      langCode,
      langName: ['中文', 'English', 'العربية'][index],
      isFromRtl: index === 2,
      isDefault: !index
    }))
    const menuUrl = path.replace('/#', '')
    const leaf = {
      id: 2,
      parentId: 1,
      menuUrl,
      menuCode: 'test.page',
      menuName: '原始页面',
      menuIcon: '',
      children: []
    }
    const writes = []
    let preference = null
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const request = route.request()
      const url = new URL(request.url()).pathname
      const active = options[(preference ?? 1) - 1]
      let data = []
      if (/\/auth\/(refresh|me)$/.test(url))
        data = {
          token: 'fixture',
          userName: 'demo',
          nickName: '测试',
          expiresIn: 900,
          ...active,
          languagePreference: preference
        }
      if (url.endsWith('/auth/languages')) data = options
      if (url.endsWith('/auth/menus'))
        data = [
          {
            id: 1,
            parentId: 0,
            menuUrl: '',
            menuCode: 'test.group',
            menuName: '原始目录',
            menuIcon: '',
            children: [leaf]
          }
        ]
      if (url.endsWith('/auth/language-resources')) {
        if (active.langCode === 'ar')
          data = {
            'Common.Button': { SwitchApp: 'تطبيقاتي' },
            'Common.Menu': { AppTitle: 'النظام', 'test.group': 'مجموعة', 'test.page': 'الصفحة' }
          }
        else if (active.langCode === 'en')
          data = { 'Common.Menu': { AppTitle: 'Console', 'test.page': 'Test page' } }
        else data = {}
      }
      if (url.endsWith('/auth/language')) {
        preference = request.postDataJSON().language
        writes.push([request.method(), preference])
        data = options[(preference ?? 1) - 1]
      }
      if (url.endsWith('/basc/language'))
        data = {
          apps: [{ id: 0, name: '公共模块' }],
          languages: [],
          areas: []
        }
      if (url.endsWith('/basc/currency')) data = { items: [], total: 0 }
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(path)
    const button = (name) => page.getByRole('button', { name })
    const html = page.locator('html')
    await button(/切换语言/).click({ timeout: 30000 })
    await page.getByRole('menuitem', { name: 'العربية' }).click()
    await expect(html).toHaveAttribute('dir', 'rtl')
    await expect(html).toHaveAttribute('lang', 'ar')
    await expect(button(/تغيير اللغة/)).toBeInViewport()
    await expect(button('تطبيقاتي')).toBeInViewport()
    const crumb = page.locator('.ant-breadcrumb')
    await expect(crumb).toContainText('مجموعة')
    await expect(crumb).toContainText('الصفحة')
    await expect(page).toHaveTitle('الصفحة · النظام')
    const mobile = page.viewportSize().width < 768
    if (mobile) await button('فتح قائمة التنقل').click()
    await expect(page.getByRole('menuitem', { name: /الصفحة$/ })).toBeVisible()
    await button('البحث في القوائم').click()
    const menuSearch = page.getByRole('dialog', { name: 'البحث في القوائم' })
    await expect(menuSearch.getByRole('combobox')).toBeFocused()
    await menuSearch.getByRole('combobox').fill('مجموعة')
    await expect(menuSearch.getByRole('option')).toContainText('الصفحة')
    await page.keyboard.press('Escape')
    await expect(menuSearch).toBeHidden()
    if (mobile) {
      // 弹窗关闭会先还原焦点，再卸载键盘监听。第二次 Esc 应由抽屉接收。
      await expect(page.locator('.ant-modal-root')).toHaveCount(0)
      const trigger = button('البحث في القوائم')
      await expect(trigger).toBeFocused()
      await trigger.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()
    }

    expect(await html.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    preference = 2
    await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
    await expect(html).toHaveAttribute('lang', 'en')
    await expect(html).toHaveAttribute('dir', 'ltr')
    await expect(page).toHaveTitle('Test page · Console')
    await expect(crumb).toContainText('原始目录')
    await expect(crumb).toContainText('Test page')
    await button(/Change language/).click()
    await page.getByRole('menuitem', { name: 'Use system default' }).click()
    await expect(html).toHaveAttribute('lang', 'zh')
    await expect(crumb).toContainText('原始页面')
    expect(writes).toEqual([
      ['PUT', 3],
      ['PUT', null]
    ])
  })

  test('公共资源覆盖查询、分页、编辑按钮和操作提示', async ({ page }) => {
    const base = path.startsWith('/#')
    const locale = {
      language: 2,
      langCode: 'en',
      langName: 'English',
      isFromRtl: false,
      isDefault: true
    }
    const row = { id: 1, code: 'USD', symbol: '$', names: { zh: '美元', en: 'Dollar' }, remark: '' }
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const request = route.request()
      const url = new URL(request.url()).pathname
      let data = []
      if (/\/auth\/(refresh|me)$/.test(url))
        data = { token: 'fixture', userName: 'test', nickName: 'Test', expiresIn: 900, ...locale }
      if (url.endsWith('/auth/languages')) data = [locale]
      if (url.endsWith('/auth/language-resources'))
        data = {
          'Page.Currency': { symbol: 'Currency sign' },
          'Common.Button': { Search: 'Find', Edit: 'Modify', Confirm: 'Apply', Save: 'Apply' },
          'Common.Form': { ContinueAdding: 'Keep adding' },
          'Common.Table': { Range: 'Rows {start} to {end} / {count}', Total: 'Records {count}' },
          'Common.Message': { Saved: 'Changes saved' }
        }
      if (url.endsWith('/basc/currency')) data = { items: [row], total: 1 }
      if (request.method() === 'PUT') data = null
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(base ? '/#/basc/currency' : '/basc/currency')
    const button = (name) => page.getByRole('button', { name })
    await expect(button('Find')).toBeVisible({ timeout: 30000 })
    await expect(page.getByLabel('Keyword')).toBeVisible()
    await expect(
      page.getByText(page.viewportSize().width < 768 ? 'Records 1' : 'Rows 1 to 1 / 1', {
        exact: true
      })
    ).toBeVisible()
    await button(/^Modify/).click()
    const dialog = page.getByRole('dialog')
    // 管理端只在新增模式提供连续新增，业务端可从编辑切换为新增。
    if (base) await expect(dialog.getByText('Keep adding')).toHaveCount(0)
    else await expect(dialog.getByText('Keep adding')).toBeVisible()
    await expect(dialog.getByRole('textbox', { name: 'Currency sign', exact: true })).toBeVisible()
    await dialog.locator('textarea').fill('test')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page.getByText('Changes saved')).toBeVisible()
    if (base) {
      await button('Add').click()
      await expect(dialog.getByText('Keep adding')).toBeVisible()
    }
  })

  for (const city of [false, true]) {
    test(
      city ? '城市新增使用阿语字段和国家选择提示' : '国家新增使用英文自定义字段及必填提示',
      async ({ page }) => {
        const base = path.startsWith('/#')
        const locale = {
          language: city ? 3 : 2,
          langCode: city ? 'ar' : 'en',
          langName: city ? 'العربية' : 'English',
          isFromRtl: city,
          isDefault: true
        }
        await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
          const url = new URL(route.request().url()).pathname
          let data = []
          if (/\/auth\/(refresh|me)$/.test(url))
            data = {
              token: 'fixture',
              userName: 'test',
              nickName: 'Test',
              expiresIn: 900,
              ...locale
            }
          if (url.endsWith('/auth/languages')) data = [locale]
          if (url.endsWith('/auth/language-resources'))
            data = {
              'Page.Country': { code2: 'Alpha-2' },
              'Page.City': { remark: 'ملاحظات المدينة' }
            }
          if (/\/(countries|cities)$/.test(url)) data = { items: [], total: 0 }
          await route.fulfill({ json: { code: 0, data } })
        })
        await page.goto(
          base ? (city ? '/#/basc/city' : '/#/basc/country') : city ? '/basc/city' : '/basc/country'
        )
        const section = page.getByRole('region', {
          name: city ? 'إدارة المدن' : 'Manage countries'
        })
        await section
          .getByRole('button', { name: city ? 'إضافة' : 'Add' })
          .click({ timeout: 20000 })
        const dialog = page.getByRole('dialog')
        await expect(
          dialog.getByText(city ? 'إضافة المدينة' : 'Add Country', { exact: true })
        ).toBeVisible()
        await expect(
          dialog.getByRole('textbox', {
            name: city ? 'ملاحظات المدينة' : 'Alpha-2',
            exact: true
          })
        ).toBeVisible()
        if (city) {
          if (!base) await expect(dialog.getByText('ابحث باسم الدولة أو رمزها')).toBeVisible()
        } else {
          await dialog.getByRole('button', { name: 'Save', exact: true }).click()
          await expect(dialog.getByText('Enter Alpha-2', { exact: true })).toBeVisible()
        }
      }
    )
  }

  const options = path.startsWith('/#')
  test(
    options ? '选项类别下拉框跟随语言并读取自定义字段' : '费用页签、空列表和费用单位选择支持阿语',
    async ({ page }) => {
      const lang = options
        ? { language: 2, langCode: 'en', langName: 'English', isFromRtl: false }
        : { language: 3, langCode: 'ar', langName: 'العربية', isFromRtl: true }
      await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
        const url = new URL(route.request().url()).pathname
        let data = []
        if (/\/auth\/(refresh|me)$/.test(url))
          data = { token: 'fixture', userName: 'test', nickName: 'Test', expiresIn: 900, ...lang }
        if (url.endsWith('/auth/languages')) data = [lang]
        if (url.endsWith('/auth/language-resources'))
          data = {
            'Page.Options': { ItemCode: 'Value code' },
            'Page.FeeUnit': { Tab: 'وحدات القياس' },
            'Page.FeeItem': { feeUnitId: 'وحدة القياس' }
          }
        if (url.endsWith('/language')) data = { apps: [{ id: 0, name: '公共' }] }
        if (url.endsWith('/option-kind'))
          data = {
            items: [
              { id: 1, appsId: 0, kindCode: 'K', names: { zh: '样例', en: 'Sample' }, sortIndex: 1 }
            ],
            total: 1
          }
        if (url.endsWith('/option-item'))
          data = {
            items: [
              { id: 2, kindId: 1, itemCode: 'X', names: { zh: '数据', en: 'Data' }, sortIndex: 1 }
            ],
            total: 1
          }
        if (/\/(fee-unit|fee-item|SuppType)$/.test(url)) data = { items: [], total: 0 }
        await route.fulfill({ json: { code: 0, data } })
      })
      await page.goto(options ? '/#/basc/option' : '/finis/fee-item')
      const dialog = page.getByRole('dialog')
      if (options) {
        if (page.viewportSize().width < 768)
          await page.getByRole('button', { name: 'View options' }).click()
        else await page.getByText('Sample', { exact: true }).first().click()
        await page
          .getByRole('region', { name: 'Options', exact: true })
          .getByRole('button', { name: 'Edit' })
          .first()
          .click()
        await expect(dialog.getByRole('textbox', { name: 'Value code' })).toHaveValue('X')
        await expect(dialog.getByText('Shared · Sample (K)', { exact: true })).toBeVisible()
      } else {
        await page.getByRole('tab', { name: 'وحدات القياس' }).click()
        await expect(page.getByText('لا توجد وحدات رسوم بعد')).toBeVisible()
        await page.getByRole('tab', { name: 'بنود الإيرادات والمصروفات' }).click()
        await page.getByRole('button', { name: 'أضف أول بند إيرادات ومصروفات' }).click()
        await expect(dialog.getByText('اختر وحدة القياس', { exact: true })).toBeVisible()
        await expect(dialog.getByText('اختر نوع المورد', { exact: true })).toBeVisible()
      }
    }
  )
}
