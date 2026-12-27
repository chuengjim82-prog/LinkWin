function menu(id, parentId, menuName, menuIcon, menuUrl, children = []) {
  return { id, parentId, menuName, menuIcon, menuUrl, children }
}

export function menuNavigationTests(test, expect, { prefix, country, city, currency }) {
  async function openWorkspace(page, extra = []) {
    const menus = [
      menu(1, 0, '首页', 'HomeOutlined', '/home'),
      menu(2, 0, '财务资料', 'AccountBookOutlined', '', [
        menu(3, 2, '币种列表', 'DollarOutlined', currency)
      ]),
      ...extra,
      menu(4, 0, '基础资料', 'AppstoreOutlined', '', [
        menu(5, 4, '地区设置', 'EnvironmentOutlined', '', [
          menu(6, 5, '国家信息', 'GlobalOutlined', country),
          menu(7, 5, '城市信息', 'CompassOutlined', city)
        ])
      ])
    ]
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const path = new URL(route.request().url()).pathname
      let data = { items: [], total: 0 }
      if (/\/auth\/(refresh|me)$/.test(path))
        data = { token: 'fixture', userName: 'demo', nickName: '演示用户', expiresIn: 900 }
      if (path.endsWith('/auth/menus')) data = menus
      if (path.endsWith('/auth/languages')) data = []
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(prefix + '/home')
    await expect(page.getByRole('main').getByText('城市信息')).toBeVisible({ timeout: 20000 })
    if (page.viewportSize().width < 768) await openDrawer(page)
  }

  const button = (page, name) => page.getByRole('button', { name })
  const item = (page, name) => page.getByRole('menuitem', { name })
  const openDrawer = (page) => button(page, '打开导航菜单').click()
  const dialog = (page) => page.getByRole('dialog', { name: '搜索菜单' })
  const search = (page) => dialog(page).getByRole('combobox')
  const capture = (page, testInfo, name) =>
    page.screenshot({ path: testInfo.outputPath(name + '.png') })

  async function checkSelection(page, parentName, childName, dark = false) {
    const parent = item(page, parentName)
    const child = item(page, childName)
    const blue = 'rgb(70, 115, 232)'
    const parentColor = dark ? 'rgb(182, 205, 177)' : blue
    await expect(parent).toHaveCSS('color', parentColor)
    await expect(parent.locator('.ant-menu-submenu-arrow')).toHaveCSS('color', parentColor)
    await expect(parent.locator('.ant-menu-item-icon')).toHaveCSS('color', parentColor)
    await expect(parent).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(child).toHaveCSS('color', parentColor)
    await expect(child).toHaveCSS(
      'background-color',
      dark ? 'rgb(48, 71, 53)' : 'rgb(223, 232, 255)'
    )
    await expect(child).toHaveCSS('border-radius', dark ? '5px' : '10px')
    const indicator = await child.evaluate((el) => {
      const style = getComputedStyle(el, '::before')
      return style.content === 'none' ? null : style.backgroundColor
    })
    expect(indicator).toBe(dark ? 'rgb(234, 148, 47)' : null)
  }

  test('菜单默认紧凑，切换布局保留目录状态，刷新恢复偏好', async ({ page }, testInfo) => {
    const mobile = page.viewportSize().width < 768
    await openWorkspace(page)
    for (const name of ['首页', '财务资料']) {
      await expect(item(page, name)).toHaveCSS('margin-block', '1px')
      await expect(item(page, name)).toHaveCSS('height', '28px')
    }
    await expect(item(page, '币种列表')).toHaveCSS('margin-block', '2px')
    await expect(item(page, '城市信息')).toHaveCSS('height', '28px')
    await capture(page, testInfo, 'compact')
    await item(page, '财务资料').click()
    await button(page, /菜单布局.*紧凑布局/).click()
    await expect(item(page, '宽松布局')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.ant-dropdown:visible')).toHaveCSS('opacity', '1')
    await capture(page, testInfo, 'density')
    await item(page, '宽松布局').click()
    await expect(item(page, '财务资料')).toHaveAttribute('aria-expanded', 'false')
    await expect(item(page, '财务资料')).toHaveCSS('margin-block', '4px')
    await expect(item(page, '地区设置')).toHaveCSS('height', '40px')
    await expect(item(page, '国家信息')).toHaveCSS('height', '40px')
    await page.reload()
    await expect(page.getByRole('main').getByText('城市信息')).toBeVisible()
    if (mobile) await openDrawer(page)
    await expect(item(page, '城市信息')).toHaveCSS('height', '40px')
    await capture(page, testInfo, 'comfortable')
    await button(page, /菜单布局.*宽松布局/).click()
    await item(page, '紧凑布局').click()
    await expect(item(page, '城市信息')).toHaveCSS('height', '28px')
  })

  test('搜索只在弹窗匹配可跳转菜单，点击后展开父级并同步选中', async ({ page }, testInfo) => {
    const mobile = page.viewportSize().width < 768
    const dark = testInfo.project.name === 'narrow'
    if (dark) await page.emulateMedia({ colorScheme: 'dark' })
    await openWorkspace(page, [
      menu(8, 0, '未配置', 'SettingOutlined', ''),
      menu(9, 0, '外部链接', 'GlobalOutlined', '//example.invalid')
    ])
    await expect(search(page)).toHaveCount(0)
    await item(page, '财务资料').click()
    await item(page, '地区设置').click()
    await item(page, '基础资料').click()
    const trigger = button(page, '搜索菜单')
    await expect(trigger).toHaveText('')
    if (!mobile) {
      const header = page.locator('header')
      const aside = page.locator('aside')
      await expect(header.getByRole('button', { name: '搜索菜单' })).toBeVisible()
      await expect(header.getByRole('button', { name: /菜单布局/ })).toBeVisible()
      await expect(aside.getByRole('button', { name: '搜索菜单' })).toHaveCount(0)
      await expect(aside.getByRole('button', { name: /菜单布局/ })).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-keyshortcuts', 'Control+k Meta+k')
    }
    await trigger.click()
    await expect(search(page)).toBeFocused()
    await expect(dialog(page)).toBeInViewport({ ratio: 1 })
    await expect(dialog(page).locator('.ant-modal-container')).toHaveCSS(
      'background-color',
      dark ? 'rgb(36, 55, 44)' : 'rgb(255, 255, 255)'
    )
    await expect(dialog(page).getByRole('option')).toHaveCount(4)
    await search(page).fill('无匹配项')
    await expect(dialog(page).getByText('没有匹配的菜单')).toBeVisible()
    await expect(item(page, '基础资料')).toHaveAttribute('aria-expanded', 'false')
    await search(page).press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(trigger).toBeFocused()
    await trigger.click()
    await expect(search(page)).toBeFocused()
    await expect(search(page)).toHaveValue('')
    await search(page).fill('  地区  信息 ')
    const results = dialog(page).getByRole('option')
    await expect(results).toHaveCount(2)
    await expect(results.first()).toContainText('基础资料 / 地区设置')
    await search(page).dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    await expect(search(page)).toBeFocused()
    await capture(page, testInfo, 'search')
    await results.filter({ hasText: '城市信息' }).click()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + city))
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.locator('header .ant-breadcrumb')).toContainText('城市信息')
    if (mobile) await expect(button(page, '打开导航菜单')).toBeFocused()
    if (mobile) await openDrawer(page)
    await expect(item(page, '城市信息')).toHaveClass(/ant-menu-item-selected/)
    await expect(item(page, '财务资料')).toHaveAttribute('aria-expanded', 'false')
    await checkSelection(page, '基础资料', '城市信息', dark)
    for (const name of ['财务资料', '首页']) {
      await expect(item(page, name)).toHaveCSS('font-weight', '500')
      await expect(item(page, name)).toHaveCSS(
        'color',
        dark ? 'rgb(232, 238, 231)' : 'rgb(40, 53, 72)'
      )
    }
    await expect(item(page, '国家信息')).toHaveCSS(
      'color',
      dark ? 'rgb(162, 175, 164)' : 'rgb(78, 89, 105)'
    )
    await capture(page, testInfo, 'selected')

    await item(page, '地区设置').click()
    await trigger.click()
    // 最近访问过的页面在空关键字时置顶展示。
    await expect(dialog(page).getByText('最近访问', { exact: true })).toBeVisible()
    await expect(dialog(page).getByRole('option').first()).toContainText('城市信息')
    await search(page).fill('信息')
    await search(page).press('ArrowDown')
    await expect(dialog(page).getByRole('option', { selected: true })).toContainText('城市信息')
    await search(page).press('Enter')
    await expect(page.getByRole('dialog')).toBeHidden()
    if (mobile) await openDrawer(page)
    await expect(item(page, '城市信息')).toBeInViewport()
    await expect(item(page, '城市信息')).toHaveClass(/ant-menu-item-selected/)
  })

  test('分层后保留原菜单收藏和最近访问并去重', async ({ page }) => {
    const base = prefix === '/#'
    const scope = (base ? 'base' : 'bzss') + ':demo'
    const before = base ? '/auth/apps-users' : '/customers'
    const after = base ? '/auth/app-access' : '/base/customer'
    await page.addInitScript(
      ({ scope, before, after }) => {
        for (const key of ['linkwin-pinned-menus:', 'linkwin-recent-menus:'])
          localStorage.setItem(key + scope, JSON.stringify([before, after]))
      },
      { scope, before, after }
    )
    await openWorkspace(page, [menu(8, 0, '迁移入口', 'AppstoreOutlined', after)])
    if (page.viewportSize().width < 768) await page.keyboard.press('Escape')
    await expect(
      page.getByRole('main').getByRole('button', { name: '取消收藏 · 迁移入口' })
    ).toBeVisible()
    for (const key of ['linkwin-pinned-menus:', 'linkwin-recent-menus:'])
      await expect
        .poll(() => page.evaluate((k) => localStorage.getItem(k), key + scope))
        .toBe(JSON.stringify([after]))
  })

  test('菜单搜索可直接收藏，分组去重并与首页同步', async ({ page }, testInfo) => {
    const mobile = page.viewportSize().width < 768
    if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
    await openWorkspace(page)
    await item(page, '城市信息').click()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + city))
    await expect(page.getByRole('dialog')).toBeHidden()
    if (mobile) await openDrawer(page)
    await button(page, '搜索菜单').click()
    const popup = dialog(page)
    const pin = (name) => popup.getByRole('button', { name, exact: true })
    const sections = popup.getByText(/^(我的收藏|最近访问|全部菜单)$/)
    const options = popup.getByRole('option')
    await expect(sections).toHaveText(['最近访问', '全部菜单'])
    await expect(pin('收藏 · 首页')).toHaveCount(0)
    await search(page).fill('国家')
    await pin('收藏 · 国家信息').click()
    await expect(pin('取消收藏 · 国家信息')).toHaveAttribute('aria-pressed', 'true')
    await expect(search(page)).toHaveValue('国家')
    await expect(search(page)).toBeFocused()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + city))
    await search(page).clear()
    await expect(sections).toHaveText(['我的收藏', '最近访问', '全部菜单'])
    await expect(options).toHaveCount(4)
    await expect(options.nth(0)).toContainText('国家信息')
    await expect(options.nth(1)).toContainText('城市信息')
    await capture(page, testInfo, 'menu-favorites')
    await pin('收藏 · 城市信息').click()
    await expect(sections).toHaveText(['我的收藏', '全部菜单'])
    await expect(options).toHaveCount(4)
    await pin('取消收藏 · 城市信息').click()
    await expect(sections).toHaveText(['我的收藏', '最近访问', '全部菜单'])
    await search(page).press('Enter')
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + country))
    await page.goto(prefix + '/home')
    await page.reload()
    const main = page.getByRole('main')
    await main.getByRole('button', { name: '取消收藏 · 国家信息' }).click()
    if (mobile) await openDrawer(page)
    await button(page, '搜索菜单').click()
    await expect(sections).toHaveText(['最近访问', '全部菜单'])
    await expect(pin('收藏 · 国家信息')).toHaveAttribute('aria-pressed', 'false')
  })

  test('切换布局和取消搜索保留当前列表输入', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面列表与侧栏同时显示')
    await openWorkspace(page)
    await item(page, '币种列表').click()
    await checkSelection(page, '财务资料', '币种列表')
    const keyword = page.getByRole('main').getByRole('textbox', { name: '关键字' })
    await keyword.fill('USD')
    await keyword.press('Enter')
    await button(page, /菜单布局/).click()
    await item(page, '宽松布局').click()
    await expect(item(page, '币种列表')).toHaveCSS('height', '40px')
    await button(page, '搜索菜单').click()
    await search(page).fill('国家')
    await expect(item(page, '城市信息')).toBeVisible()
    await search(page).press('Escape')
    await expect(keyword).toHaveValue('USD')
    await expect(item(page, '币种列表')).toHaveClass(/ant-menu-item-selected/)
  })

  test('带参数的同名菜单按目录区分，重复选择不新增历史记录', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面浏览器历史记录')
    const filtered = country + '?region=asia'
    await openWorkspace(page, [
      menu(10, 0, '亚洲地区', 'GlobalOutlined', '', [
        menu(11, 10, '国家信息', 'GlobalOutlined', filtered)
      ])
    ])
    for (let i = 0; i < 2; i++) {
      await item(page, '亚洲地区').click()
      await button(page, '搜索菜单').click()
      await search(page).fill('国家信息')
      await expect(dialog(page).getByRole('option')).toHaveCount(2)
      await dialog(page)
        .getByRole('option', { name: /亚洲地区/ })
        .click()
      await expect(page).toHaveURL((url) => url.href.endsWith(prefix + filtered))
      await expect(page.locator('header .ant-breadcrumb')).toContainText('亚洲地区')
      await expect(item(page, '亚洲地区')).toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator('aside .ant-menu-item-selected')).toHaveCount(1)
    }
    await page.goBack()
    await expect(item(page, '首页')).toHaveClass(/ant-menu-item-selected/)
  })

  test('不同目录指向同一页面时只激活选中的入口', async ({ page }) => {
    const mobile = page.viewportSize().width < 768
    await openWorkspace(page, [
      menu(20, 0, '常用功能', 'AppstoreOutlined', '', [
        menu(21, 20, '常用国家', 'GlobalOutlined', country)
      ])
    ])
    await item(page, '基础资料').click()
    for (const [label, group] of [
      ['国家信息', '基础资料'],
      ['常用国家', '常用功能']
    ]) {
      await button(page, '搜索菜单').click()
      await search(page).fill('国家')
      await dialog(page).getByRole('option', { name: label }).click()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page).toHaveURL((url) => url.href.endsWith(prefix + country))
      if (mobile) await openDrawer(page)
      await expect(item(page, label)).toHaveClass(/ant-menu-item-selected/)
      await expect(page.locator('.ant-menu-item-selected:visible')).toHaveCount(1)
      await expect(page.locator('header .ant-breadcrumb')).toContainText(group)
    }
    await item(page, '国家信息').click()
    await expect(page.locator('header .ant-breadcrumb')).toContainText('基础资料')
  })

  test('菜单链接含中文查询参数时刷新仍然高亮对应入口', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面刷新')
    const filtered = country + '?region=亚洲'
    await openWorkspace(page, [menu(22, 0, '亚洲国家', 'GlobalOutlined', filtered)])
    await button(page, '搜索菜单').click()
    await search(page).fill('亚洲国家')
    await search(page).press('Enter')
    await expect(page).toHaveURL((url) => decodeURI(url.href).endsWith(prefix + filtered))
    await expect(item(page, '亚洲国家')).toHaveClass(/ant-menu-item-selected/)
    await page.reload()
    await expect(item(page, '亚洲国家')).toHaveClass(/ant-menu-item-selected/)
  })

  test('键盘关闭菜单布局选项后，焦点回到布局按钮', async ({ page }) => {
    await openWorkspace(page)
    const trigger = button(page, /菜单布局/)
    await trigger.press('Enter')
    await expect(item(page, '宽松布局')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(item(page, '宽松布局')).toBeHidden()
    await expect(trigger).toBeFocused()
    await trigger.press('Enter')
    await item(page, '宽松布局').press('Enter')
    await expect(item(page, '宽松布局')).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(item(page, '城市信息')).toHaveCSS('height', '40px')
  })

  test('从折叠侧栏搜索时定位长菜单，跨断点保留选中和布局', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面与手机断点')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openWorkspace(
      page,
      Array.from({ length: 25 }, (_, i) =>
        menu(20 + i, 0, '业务项目 ' + i, 'AppstoreOutlined', '/project-' + i)
      )
    )
    await page.setViewportSize({ width: 768, height: 720 })
    const menuList = page.locator('aside .ant-menu-root')
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByRole('main').hover()
    await expect(menuList).toHaveCSS('scrollbar-color', 'rgb(64, 83, 71) rgba(0, 0, 0, 0)')
    await item(page, '财务资料').hover()
    await expect(menuList).toHaveCSS('scrollbar-color', 'rgb(114, 137, 112) rgba(0, 0, 0, 0)')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    const activeThumb = 'rgb(130, 148, 172) rgba(0, 0, 0, 0)'
    await page.getByRole('main').hover()
    const idleThumb = await menuList.evaluate((el) => getComputedStyle(el).scrollbarColor)
    expect(idleThumb).not.toBe(activeThumb)
    await item(page, '财务资料').hover()
    await expect(item(page, '财务资料')).toHaveCSS('color', 'rgb(70, 115, 232)')
    await expect(menuList).toHaveCSS('scrollbar-color', activeThumb)
    await page.getByRole('main').hover()
    await expect(menuList).toHaveCSS('scrollbar-color', idleThumb)
    await item(page, '首页').press('ArrowDown')
    await expect(menuList).toHaveCSS('scrollbar-color', activeThumb)
    await button(page, /菜单布局/).click()
    await item(page, '宽松布局').click()
    await button(page, '收起菜单').click()
    await expect(page.locator('header').getByRole('button', { name: '搜索菜单' })).toBeVisible()
    await expect(page.locator('header').getByRole('button', { name: /菜单布局/ })).toBeVisible()
    await expect(page.locator('aside').getByRole('button', { name: '搜索菜单' })).toHaveCount(0)
    await expect(page.locator('aside').getByRole('button', { name: /菜单布局/ })).toHaveCount(0)
    const root = item(page, '基础资料')
    const rail = page.locator('aside .ant-menu-inline-collapsed')
    await root.scrollIntoViewIfNeeded()
    await root.focus()
    await root.press('ArrowRight')
    await expect(item(page, '地区设置')).toBeFocused()
    await item(page, '地区设置').press('ArrowRight')
    await expect(item(page, '国家信息')).toBeFocused()
    await item(page, '国家信息').press('ArrowDown')
    await expect(item(page, '城市信息')).toBeFocused()
    const offset = await rail.evaluate((list) => list.scrollTop)
    expect(offset).toBeGreaterThan(0)
    await item(page, '城市信息').press('Enter')
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + city))
    await expect(page.locator('.ant-menu-submenu-popup:visible')).toHaveCount(0)
    await expect(root).toBeFocused()
    await expect(root).toBeInViewport({ ratio: 1 })
    await expect(rail).toHaveJSProperty('scrollTop', offset)

    await button(page, '搜索菜单').click()
    await expect(search(page)).toBeFocused()
    await search(page).fill('国家')
    await search(page).press('Enter')
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + country))
    await expect(item(page, '国家信息')).toBeInViewport({ ratio: 1 })
    await expect(item(page, '国家信息')).toHaveClass(/ant-menu-item-selected/)
    await expect(page.locator('header .ant-breadcrumb')).toBeInViewport({ ratio: 1 })
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByRole('main').getByRole('textbox', { name: '关键字' })).toBeEnabled()
    await capture(page, testInfo, 'tablet')
    await item(page, '基础资料').click()
    await expect(item(page, '国家信息')).toBeHidden()
    await button(page, '搜索菜单').click()
    await expect(search(page)).toBeFocused()
    await search(page).fill('城市')
    await search(page).press('Enter')
    await expect(item(page, '城市信息')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 767, height: 720 })
    await openDrawer(page)
    await expect(item(page, '城市信息')).toBeInViewport({ ratio: 1 })
    await expect(item(page, '城市信息')).toHaveCSS('height', '40px')
    await page.setViewportSize({ width: 768, height: 720 })
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(item(page, '城市信息')).toHaveClass(/ant-menu-item-selected/)
  })

  test('切换系统在新标签页打开并保留当前页面的输入', async ({ page, context }) => {
    await openWorkspace(page)
    if (page.viewportSize().width < 768) await page.keyboard.press('Escape')
    const original = page.url()
    const filter = page.getByRole('main').getByRole('textbox', { name: '筛选功能' })
    await filter.fill('城市')
    const base = {
      id: 1,
      appsCode: 'BASE',
      appsName: '管理后台',
      webUrl: 'https://base.example.test/#/home'
    }
    const biz = {
      id: 2,
      appsCode: 'BZSS',
      appsName: '业务系统',
      webUrl: 'https://biz.example.test/home'
    }
    const target = prefix === '/#' ? biz : base
    await page.route('**/api/auth/apps', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: [base, biz, { id: 3, appsCode: 'EMPTY', appsName: '未配置系统', webUrl: null }]
        }
      })
    )
    await context.route(new URL(target.webUrl).origin + '/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<main>OK</main>' })
    )
    await button(page, '切换系统').click()
    await expect(item(page, '未配置系统')).toBeDisabled()
    const opened = context.waitForEvent('page')
    await item(page, target.appsName).click()
    const tab = await opened
    await expect(tab).toHaveURL(target.webUrl)
    await expect(tab.getByRole('main')).toHaveText('OK')
    expect(await tab.evaluate(() => window.opener === null)).toBe(true)
    await expect(page).toHaveURL(original)
    await expect(filter).toHaveValue('城市')
    await expect(button(page, '切换系统')).toHaveAttribute('aria-expanded', 'false')
  })

  test('单页导航切换菜单，浏览器返回恢复查询，从首页收藏重新打开使用新查询', async ({
    page
  }, testInfo) => {
    await openWorkspace(page)
    const mobile = page.viewportSize().width < 768
    const main = page.getByRole('main')
    await item(page, '币种列表').click()
    const field = main.getByRole('textbox', { name: '关键字' })
    await field.fill('USD')
    await field.press('Enter')
    await expect(main.locator('[aria-busy=true]')).toHaveCount(0)
    if (mobile) await openDrawer(page)
    await item(page, '国家信息').click()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + country))
    await expect(page.locator('header .ant-breadcrumb')).toContainText('国家信息')
    await expect(page.locator('header + main')).toBeVisible()
    await expect(page.getByRole('dialog')).toBeHidden()
    await capture(page, testInfo, 'single-navigation')
    if (mobile) {
      await openDrawer(page)
      await expect(item(page, '国家信息')).toBeVisible()
    }
    await expect(button(page, '工作区页签')).toHaveCount(0)
    if (mobile) await page.keyboard.press('Escape')
    await page.goBack()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + currency))
    await expect(field).toHaveValue('USD')
    if (mobile) await openDrawer(page)
    await item(page, '首页').click()
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + '/home'))
    await expect(main.getByRole('heading', { name: '最近访问' })).toBeVisible()
    await main.getByRole('button', { name: '收藏 · 币种列表', exact: true }).click()
    await expect(main.getByRole('heading', { name: '我的收藏' })).toBeVisible()
    await page.reload()
    await expect(main.getByRole('heading', { name: '我的收藏' })).toBeVisible()
    await expect(main.getByRole('button', { name: '币种列表', exact: true })).toHaveCount(1)
    await main.getByRole('button', { name: '币种列表', exact: true }).click()
    await expect(field).toHaveValue('')
  })

  test('工作台收藏可取消，权限收回后不再展示入口', async ({ page }, testInfo) => {
    await openWorkspace(page)
    if (page.viewportSize().width < 768) await page.keyboard.press('Escape')
    const main = page.getByRole('main')
    const pin = main.getByRole('button', { name: '收藏 · 城市信息', exact: true })
    const heading = main.getByRole('heading', { name: '我的收藏' })
    await pin.click()
    await expect(heading).toBeVisible()
    await expect(main.getByRole('button', { name: '城市信息', exact: true })).toHaveCount(1)
    await capture(page, testInfo, 'home-favorite')
    await main.getByRole('button', { name: '取消收藏 · 城市信息' }).click()
    await expect(heading).toHaveCount(0)
    await pin.click()
    await expect(heading).toBeVisible()
    await page.route('**/api/auth/menus**', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: [
            menu(1, 0, '首页', 'HomeOutlined', '/home'),
            menu(3, 0, '币种列表', 'DollarOutlined', currency)
          ]
        }
      })
    )
    await page.reload()
    await expect(main.getByRole('button', { name: '币种列表', exact: true })).toBeVisible()
    await expect(main.getByText('城市信息')).toHaveCount(0)
    await expect(heading).toHaveCount(0)
    if (page.viewportSize().width < 768) await openDrawer(page)
    await button(page, '搜索菜单').click()
    await expect(dialog(page).getByRole('option')).toHaveCount(2)
    await expect(dialog(page).getByText('我的收藏')).toHaveCount(0)
    await expect(dialog(page).getByText('城市信息')).toHaveCount(0)
  })

  test('首页按目录和名称过滤，回车仅进入账号授权的菜单', async ({ page }) => {
    await openWorkspace(page, [
      menu(33, 0, '禁用入口', '', ''),
      menu(34, 0, '外部入口', '', '//example.invalid'),
      menu(35, 0, '其他入口', '', '/\\example.invalid')
    ])
    if (page.viewportSize().width < 768) await page.keyboard.press('Escape')
    const main = page.getByRole('main')
    await expect(main.getByRole('button', { name: /禁用入口|外部入口|其他入口/ })).toHaveCount(0)
    const filter = main.getByRole('textbox', { name: '筛选功能' })
    await filter.fill('不存在的入口')
    await expect(main.getByText('没有匹配的菜单')).toBeVisible()
    await filter.fill('地区 城市')
    await expect(main.getByRole('button', { name: '城市信息', exact: true })).toBeVisible()
    await expect(main.getByRole('button', { name: '国家信息', exact: true })).toHaveCount(0)
    await filter.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + '/home'))
    await filter.press('Enter')
    await expect(page).toHaveURL((url) => url.href.endsWith(prefix + city))
    await expect(page.locator('header .ant-breadcrumb')).toContainText('城市信息')
  })

  test('桌面列表快捷查询、长文本提示和复制', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面列表')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value) => {
            window.copiedCell = value
          }
        }
      })
    })
    await openWorkspace(page)
    const remark = '超出列宽的测试备注'.repeat(12)
    await page.route('**/api/basc/currency**', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: { total: 1, items: [{ id: 1, code: 'USD', names: { zh: '美元' }, remark }] }
        }
      })
    )
    await item(page, '币种列表').click()
    const main = page.getByRole('main')
    const input = main.getByRole('textbox', { name: '关键字' })
    await expect(input).toBeVisible()
    await input.blur()
    await page.keyboard.press('/')
    await expect(input).toBeFocused()
    await input.press('/')
    await expect(input).toHaveValue('/')
    await input.fill('')
    const cell = main.getByRole('cell', { name: remark })
    await expect(cell).toBeVisible()
    await cell.hover()
    await expect(cell).toHaveAttribute('title', remark)
    const copy = cell.getByRole('button', { name: '复制', exact: true })
    await expect(copy).toBeVisible()
    const reserved = await cell.evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineEnd))
    expect(reserved).toBeGreaterThanOrEqual((await copy.boundingBox()).width + 4)
    await copy.click()
    await expect.poll(() => page.evaluate(() => window.copiedCell)).toBe(remark)
    const short = main.getByRole('cell', { name: 'USD', exact: true })
    const textEnd = await short.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getBoundingClientRect().right
    })
    await short.hover()
    const shortCopy = short.getByRole('button', { name: '复制', exact: true })
    await expect(shortCopy).toBeVisible()
    expect((await shortCopy.boundingBox()).x - textEnd).toBeCloseTo(4, 0)
    await short.click({ position: { x: 16, y: 18 } })
    await expect(short).toBeFocused()
    await expect(short).not.toHaveAttribute('title', /./)
    await short.press('Control+c')
    await expect.poll(() => page.evaluate(() => window.copiedCell)).toBe('USD')
    const copied = await short.evaluate((el) => {
      const data = new DataTransfer()
      el.dispatchEvent(
        new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true })
      )
      return data.getData('text/plain')
    })
    expect(copied).toBe('USD')
  })

  test('桌面列宽拖动、列顺序、返回列表和恢复默认', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '桌面列表')
    await openWorkspace(page)
    await page.route('**/api/basc/currency**', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            total: 45,
            items: Array.from({ length: 20 }, (_, i) => ({
              id: i + 1,
              code: 'USD' + i,
              names: { zh: '美元' },
              remark: '备注'
            }))
          }
        }
      })
    )
    await page.setViewportSize({ width: 1100, height: 560 })
    await item(page, '币种列表').click()
    const main = page.getByRole('main')
    const input = main.getByRole('textbox', { name: '关键字' })
    await input.fill('USD')
    await input.press('Enter')
    const settings = main.getByRole('button', { name: '列设置', exact: true })
    await expect(settings).toBeEnabled()
    const headers = main.getByRole('columnheader')
    const field = headers.nth(1)
    const original = await field.innerText()
    const start = await field.boundingBox()
    const grip = field.getByRole('separator')
    const pos = await grip.boundingBox()
    await page.mouse.move(pos.x + 4, pos.y + 8)
    await page.mouse.down()
    await page.mouse.move(pos.x + 84, pos.y + 8, { steps: 5 })
    await page.mouse.up()
    await expect
      .poll(async () => Math.round((await field.boundingBox()).width - start.width))
      .toBeGreaterThan(65)
    const resized = await field.boundingBox()
    await settings.click()
    const handles = page.getByRole('button', { name: /拖动或用上下键移动列/ })
    await handles.nth(0).dragTo(handles.nth(1))
    await expect(headers.nth(2)).toHaveText(original)
    await handles.nth(1).press('Escape')
    await main.locator('.ant-pagination-item-2').click()
    await expect(main.locator('.ant-pagination-item-active')).toHaveText('2')
    await expect(settings).toBeEnabled()
    const scroller = main.locator('[class*="tableViewport"]').first()
    await scroller.evaluate((el) => {
      el.scrollTop = 180
    })
    await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
    await item(page, '首页').click()
    await expect(page).toHaveURL((url) => url.href.endsWith('/home'))
    await page.goBack()
    await expect(input).toHaveValue('USD')
    await expect(main.locator('.ant-pagination-item-active')).toHaveText('2')
    await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
    await page.reload()
    await expect(headers.nth(2)).toHaveText(original)
    await expect
      .poll(async () => Math.abs((await headers.nth(2).boundingBox()).width - resized.width))
      .toBeLessThan(3)
    await settings.click()
    await page.getByRole('button', { name: '恢复默认' }).click()
    await expect(field).toHaveText(original)
    await expect
      .poll(async () => Math.abs((await field.boundingBox()).width - start.width))
      .toBeLessThan(3)
  })

  test('菜单快捷键避开输入法与表单，列设置跨断点保留且不重复查询', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '覆盖桌面与移动断点')
    await openWorkspace(page)
    await page.keyboard.press('Control+k')
    await expect(search(page)).toBeFocused()
    await search(page).fill('币种列表')
    await search(page).press('Enter')
    const main = page.getByRole('main')
    const input = main.getByRole('textbox', { name: '关键字' })
    await input.fill('USD')
    await input.press('Enter')
    await expect(main.getByRole('button', { name: '列设置' })).toBeEnabled()
    await input.dispatchEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
    await expect(dialog(page)).toHaveCount(0)
    await input.blur()
    await page
      .locator('body')
      .dispatchEvent('keydown', { key: 'k', ctrlKey: true, isComposing: true, bubbles: true })
    await expect(dialog(page)).toHaveCount(0)
    const requests = []
    page.on('request', (r) => {
      if (/[/]api[/]basc[/]currency/.test(r.url())) requests.push(r.method())
    })
    const settings = main.getByRole('button', { name: '列设置', exact: true })
    const remark = main.getByRole('columnheader', { name: '备注' })
    await expect(remark).toBeVisible()
    await settings.click()
    const toggle = page.getByRole('checkbox', { name: '备注' })
    await toggle.uncheck()
    await expect(remark).toHaveCount(0)
    await toggle.press('Escape')
    await expect(settings).toBeFocused()
    await page.setViewportSize({ width: 767, height: 820 })
    await expect(main.getByRole('table')).toHaveCount(0)
    await expect(input).toHaveValue('USD')
    await page.setViewportSize({ width: 768, height: 820 })
    await expect(main.getByRole('columnheader').first()).toHaveText('ID')
    await expect(remark).toHaveCount(0)
    expect(requests).toEqual([])
    // 刷新页面后保留已持久化的隐藏列偏好。
    await page.reload()
    await expect(main.getByRole('columnheader').first()).toHaveText('ID')
    await expect(remark).toHaveCount(0)
    await settings.click()
    await page.getByRole('button', { name: '显示全部' }).click()
    await expect(remark).toBeVisible()
    await settings.click()
    await page.keyboard.press('Meta+k')
    await expect(search(page)).toBeFocused()
    await search(page).press('Escape')
    await expect(button(page, '搜索菜单')).toBeFocused()
  })

  test('首次菜单加载失败和无可用菜单分开显示，重试恢复入口', async ({ page }) => {
    let failed = true
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/)?api\//, async (route) => {
      const path = new URL(route.request().url()).pathname
      let data = []
      if (/\/auth\/(refresh|me)$/.test(path))
        data = { token: 'fixture', userName: 'demo', nickName: '测试', expiresIn: 900 }
      if (path.endsWith('/auth/menus')) {
        if (failed) return route.fulfill({ json: { code: 400, message: '模拟菜单错误' } })
        data = [menu(1, 0, '国家信息', 'GlobalOutlined', country)]
      }
      return route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(prefix + '/home')
    const main = page.getByRole('main')
    await expect(page.getByText('模拟菜单错误').first()).toBeVisible()
    await page.getByRole('button', { name: '知道了' }).click()
    await expect(main.getByText('当前账号暂无可用菜单')).toHaveCount(0)
    failed = false
    await main.getByRole('button', { name: '重新加载菜单' }).click()
    await expect(main.getByRole('button', { name: '国家信息', exact: true })).toBeVisible()
    await expect(main.getByRole('button', { name: '重新加载菜单' })).toHaveCount(0)
  })
}
