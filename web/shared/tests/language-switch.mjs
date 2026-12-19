export function languageSwitchTest(test, expect, path) {
  test('切换语言、读取公共资源、同步偏好并恢复系统默认', async ({ page }) => {
    const options = ['zh', 'en', 'ar'].map((langCode, index) => ({
      language: index + 1,
      langCode,
      langName: ['中文', 'English', 'العربية'][index],
      isFromRtl: index === 2,
      isDefault: !index
    }))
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
      if (url.endsWith('/auth/language-resources'))
        data = active.langCode === 'ar' ? { 'Common.Button': { SwitchApp: 'تطبيقاتي' } } : {}
      if (url.endsWith('/auth/language')) {
        preference = request.postDataJSON().language
        writes.push([request.method(), preference])
        data = options[(preference ?? 1) - 1]
      }
      if (url.endsWith('/language-catalog'))
        data = { apps: [{ id: 0, name: '公共模块' }], languages: [], areas: [] }
      if (url.endsWith('/currency')) data = { items: [], total: 0 }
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
    expect(await html.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    preference = 2
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(html).toHaveAttribute('lang', 'en')
    await expect(html).toHaveAttribute('dir', 'ltr')
    await button(/Change language/).click()
    await page.getByRole('menuitem', { name: 'Use system default' }).click()
    await expect(html).toHaveAttribute('lang', 'zh')
    expect(writes).toEqual([
      ['PUT', 3],
      ['PUT', null]
    ])
  })
}
