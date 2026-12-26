// 两个前端使用同一组模拟网关行为。只记录调用次数和通知类型，令牌仅在模拟响应里出现。
export function loginSyncTests(test, expect, app) {
  const loginPath = app === 'BASE' ? '/#/login' : '/login'
  const homePath = app === 'BASE' ? '/#/home' : '/home'
  const rememberedKey =
    app === 'BASE' ? 'linkwin-remembered-credentials:v1' : 'linkwin-bzss-remembered-credentials:v1'
  const changeKey = 'linkwin-auth-change:v1:' + app
  const user = (page) => page.getByLabel('用户名', { exact: true })
  const password = (page) => page.getByLabel('密码', { exact: true })
  const remember = (page) => page.getByRole('checkbox', { name: '记住密码', exact: true })
  const submit = (page) => page.getByRole('button', { name: '登录', exact: true })
  const account = (page) => page.getByRole('button', { name: '账号菜单' })
  const read = (page) =>
    page.evaluate((key) => {
      const value = JSON.parse(localStorage.getItem(key) || 'null')
      return value?.userName || null
    }, rememberedKey)

  async function setup(context) {
    const state = { current: null, restores: 0, denied: false, logouts: 0 }
    await context.route('**/api/auth/**', async (route) => {
      const request = route.request()
      const action = new URL(request.url()).pathname.split('/').at(-1)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (action === 'login') {
        await state.onLogin?.()
        const { userName } = request.postDataJSON()
        state.current = {
          userName,
          nickName: '账号-' + userName,
          token: 'fixture-login',
          expiresIn: 900
        }
        return ok(state.current)
      }
      if (action === 'refresh') {
        if (!state.current) return route.fulfill({ status: 401, json: { code: 401 } })
        expect(request.headers()['x-linkwin-app']).toBe(app)
        expect(request.headers()['x-linkwin-restore']).toBe('1')
        state.restores++
        if (state.denied) return route.fulfill({ status: 403, json: { code: 403 } })
        return ok({ ...state.current, token: 'fixture-refresh' })
      }
      if (action === 'logout') {
        state.current = null
        state.logouts++
        return ok(null)
      }
      return ok(action === 'language-resources' ? {} : [])
    })
    return state
  }

  function pauseLogin(state) {
    const requested = Promise.withResolvers()
    const release = Promise.withResolvers()
    state.onLogin = () => {
      requested.resolve()
      return release.promise
    }
    return { requested: requested.promise, release: release.resolve }
  }

  async function signIn(page, name, checked) {
    await user(page).fill(name)
    await password(page).fill('Mock-value-' + name)
    await remember(page).setChecked(checked)
    await submit(page).click()
  }

  async function logout(page) {
    await account(page).click()
    await page.getByRole('menuitem', { name: /退出登录/ }).click()
    await expect(page).toHaveURL((url) => url.href.endsWith(loginPath))
    await expect(submit(page)).toBeEnabled()
  }

  test('修改密码位于退出登录上方，校验通过后改密并清除旧密码', async ({ page, context }) => {
    const state = await setup(context)
    let attempts = 0
    await page.route('**/api/auth/change-password', async (route) => {
      const request = route.request()
      expect(request.method()).toBe('POST')
      expect(request.headers()['x-linkwin-app']).toBe(app)
      expect(request.headers().authorization).toBe('Bearer fixture-login')
      const body = request.postDataJSON()
      expect(Object.keys(body).sort()).toEqual(['newPassword', 'oldPassword'])
      expect(body.newPassword).toBe('Mock-next-value')
      attempts++
      if (body.oldPassword !== 'Mock-value-primary') {
        return route.fulfill({ status: 400, json: { code: 400, message: '原密码错误' } })
      }
      state.current = null
      return route.fulfill({ json: { code: 0, data: null } })
    })
    await page.goto(loginPath)
    await signIn(page, 'primary', true)
    await expect.poll(() => read(page)).toBe('primary')
    const dialog = page.getByRole('dialog', { name: '修改密码' })
    const oldPassword = dialog.getByLabel('原密码', { exact: true })
    const newPassword = dialog.getByLabel('新密码', { exact: true })
    const confirm = dialog.getByLabel('确认新密码', { exact: true })
    const save = dialog.getByRole('button', { name: /保\s*存/ })
    const openDialog = async () => {
      await account(page).click()
      const items = page.getByRole('menuitem').filter({ hasText: /修改密码|退出登录/ })
      await expect(items).toHaveText(['修改密码', '退出登录'])
      await items.first().click()
      await expect(oldPassword).toBeFocused()
    }
    await openDialog()
    await oldPassword.fill('Mock-discard')
    await dialog.getByRole('button', { name: /取\s*消/ }).click()
    await expect(account(page)).toBeFocused()
    await openDialog()
    await expect(oldPassword).toHaveValue('')
    await oldPassword.fill('Mock-wrong')
    await newPassword.fill('short')
    await confirm.fill('short')
    await save.click()
    await expect(dialog.getByText('新密码需为 6 至 128 位')).toBeVisible()
    await newPassword.fill('Mock-wrong')
    await save.click()
    await expect(dialog.getByText('新密码不能与原密码相同')).toBeVisible()
    await newPassword.fill('Mock-next-value')
    await save.click()
    await expect(dialog.getByText('两次输入的新密码不一致')).toBeVisible()
    expect(attempts).toBe(0)
    await confirm.fill('Mock-next-value')
    await save.click()
    await expect(dialog.getByText('原密码错误')).toBeVisible()
    await expect(newPassword).toHaveValue('Mock-next-value')
    expect(await read(page)).toBe('primary')
    await oldPassword.fill('Mock-value-primary')
    await confirm.press('Enter')
    await expect(page).toHaveURL((url) => url.href.endsWith(loginPath))
    await expect(password(page)).toHaveValue('')
    await expect(remember(page)).not.toBeChecked()
    expect(await read(page)).toBeNull()
    expect(attempts).toBe(2)
    expect(state.logouts).toBe(0)
  })

  test('登录页桌面照片铺满，手机独立布局和控件尺寸', async ({ page, context }) => {
    await setup(context)
    await page.goto(loginPath)
    await expect(submit(page)).toBeVisible()
    const cover = page.locator('main aside img')
    const { width, height } = page.viewportSize()
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toHaveText(app === 'BASE' ? '管理后台' : '业务系统')
    await expect
      .poll(() => heading.locator('img').evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0)
    await expect(page.locator('main section')).toHaveCSS(
      'border-radius',
      width < 768 ? '0px' : '16px'
    )
    for (const field of [user(page), password(page)]) {
      await expect(field.locator('..')).toHaveCSS('height', width < 768 ? '48px' : '46px')
    }
    await expect(submit(page)).toHaveCSS('height', '48px')
    if (width < 768) await expect(user(page)).not.toBeFocused()
    else if (app === 'BZSS') await expect(user(page)).toBeFocused()
    if (width >= 768) {
      await expect.poll(() => cover.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
      const image = await cover.boundingBox()
      expect(image.width).toBeGreaterThanOrEqual(width)
      expect(image.height).toBeGreaterThanOrEqual(height)
    } else {
      await expect(cover).toHaveCount(0)
      const mark = await heading.locator('img').boundingBox()
      expect(Math.abs(mark.x + mark.width / 2 - width / 2)).toBeLessThan(2)
    }
    const form = await page.locator('main form').boundingBox()
    if (width > 860) expect(form.x).toBeGreaterThan(width / 2)
    else expect(Math.abs(form.x + form.width / 2 - width / 2)).toBeLessThan(2)
    await user(page).press('Enter')
    await expect(password(page)).toBeFocused()
  })

  test('登录页跨越断点时保留账号和密码', async ({ page, context }) => {
    await setup(context)
    await page.goto(loginPath)
    await user(page).fill('test-user')
    await password(page).fill('test-only')
    for (const width of [767, 768, 390]) {
      await page.setViewportSize({ width, height: 640 })
      await expect(page.locator('main aside')).toHaveCount(width >= 768 ? 1 : 0)
      await expect(user(page)).toHaveValue('test-user')
      await expect(password(page)).toHaveValue('test-only')
    }
  })

  test('登录页切换语言时标题完整，阿拉伯语表单和标语分居两侧', async ({
    page,
    context
  }, testInfo) => {
    await setup(context)
    if (app === 'BZSS') await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto(loginPath)
    await expect(submit(page)).toBeVisible()
    const { width } = page.viewportSize()
    const heading = page.getByRole('heading', { level: 1 })
    const card = page.locator('main section')
    const slogan = page.locator('main aside p')
    for (const [lang, label, name] of [
      ['zh', '中文', app === 'BASE' ? '管理后台' : '业务系统'],
      ['en', 'English', app === 'BASE' ? 'Administration' : 'Business System'],
      ['ar', 'العربية', app === 'BASE' ? 'لوحة الإدارة' : 'نظام الأعمال']
    ]) {
      if (lang !== 'zh') {
        await page.locator('main header button[aria-haspopup="menu"]').first().click()
        await page.getByRole('menuitem', { name: label, exact: true }).click()
      }
      await expect(heading).toHaveText(name)
      if (app === 'BASE') await expect(page).toHaveTitle(new RegExp(' · ' + name + '$'))
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
      expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width)
      if (width > 860) {
        const text = await slogan.boundingBox()
        const panel = await card.boundingBox()
        if (lang === 'ar') expect(panel.x + panel.width).toBeLessThan(text.x)
        else expect(text.x + text.width).toBeLessThan(panel.x)
      } else {
        await expect(slogan).toBeHidden()
        await expect(page.locator('button[type="submit"]')).toBeInViewport({ ratio: 1 })
      }
      await page.screenshot({
        path: testInfo.outputPath('login-' + lang + '.png'),
        animations: 'disabled'
      })
    }
  })

  test('手动登录后退出和刷新仍可回填，取消记住后不再回填', async ({ page, context }) => {
    const state = await setup(context)
    await page.goto(loginPath)
    await signIn(page, 'primary', true)
    await expect(account(page)).toContainText('账号-primary')
    await expect.poll(() => read(page)).toBe('primary')
    await logout(page)
    expect(state.logouts).toBe(1)
    await page.reload()
    await expect(remember(page)).toBeChecked()
    await expect(user(page)).toHaveValue('primary')
    await expect(password(page)).toHaveValue('Mock-value-primary')
    await remember(page).uncheck()
    await expect.poll(() => read(page)).toBeNull()
    await expect(password(page)).toHaveValue('Mock-value-primary')
    await submit(page).click()
    await expect(account(page)).toContainText('账号-primary')
    await logout(page)
    expect(state.logouts).toBe(2)
    await expect(user(page)).toHaveValue('')
    await expect(password(page)).toHaveValue('')
    await expect(remember(page)).not.toBeChecked()
  })

  test('另一页登录会取消本页的旧请求，恢复时只发送会话变更通知', async ({ page, context }) => {
    const state = await setup(context)
    await page.addInitScript(() => {
      const send = globalThis.fetch
      globalThis.fetch = (input, init) => {
        if (String(input).endsWith('/auth/login')) {
          init?.signal?.addEventListener('abort', () => {
            globalThis.oldLoginCancelled = true
          })
        }
        return send(input, init)
      }
    })
    const held = Promise.withResolvers()
    await page.route('**/api/auth/login', (route) => held.resolve(route))
    await page.goto(loginPath)
    await signIn(page, 'first', true)
    const pending = await held.promise
    const other = await context.newPage()
    await other.goto(loginPath)
    await signIn(other, 'second', true)
    await expect.poll(() => read(other)).toBe('second')
    await expect.poll(() => page.evaluate(() => globalThis.oldLoginCancelled)).toBe(true)
    await expect(page).toHaveURL((url) => url.href.endsWith(homePath))
    await expect(account(page)).toContainText('账号-second')
    const notice = await page.evaluate((key) => localStorage.getItem(key), changeKey)
    expect(notice).toMatch(/^login:[0-9-]+$/)
    expect(state.restores).toBe(1)
    await pending.fulfill({ status: 401, json: { code: 401, message: '已失效的旧请求' } })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(account(page)).toContainText('账号-second')
    await logout(page)
    await expect(user(page)).toHaveValue('second')
    await expect(password(page)).toHaveValue('Mock-value-second')
    await other.close()
  })

  test('不记住密码也能通知登录，网关拒绝恢复时留在登录页且保留草稿', async ({ page, context }) => {
    const state = await setup(context)
    state.denied = true
    await page.goto(loginPath)
    await user(page).fill('draft')
    const other = await context.newPage()
    await other.goto(loginPath)
    await signIn(other, 'second', false)
    await expect(account(other)).toContainText('账号-second')
    await expect.poll(() => state.restores).toBeGreaterThanOrEqual(1)
    await expect(page).toHaveURL((url) => url.href.endsWith(loginPath))
    await expect(user(page)).toHaveValue('draft')
    expect(await read(page)).toBeNull()
    state.denied = false
    await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
    await expect(account(page)).toContainText('账号-second')
    await logout(page)
    await expect(remember(page)).not.toBeChecked()
    await other.close()
  })

  test('登录通知无法写入本地存储时仍通过同源通道恢复', async ({ page, context }) => {
    const state = await setup(context)
    await context.addInitScript((key) => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('模拟存储被禁止', 'SecurityError')
        write.call(this, name, value)
      }
    }, changeKey)
    await page.goto(loginPath)
    await expect(submit(page)).toBeEnabled()
    const other = await context.newPage()
    await other.goto(loginPath)
    await signIn(other, 'second', false)
    await expect(account(page)).toContainText('账号-second')
    expect(state.restores).toBe(1)
    expect(await read(page)).toBeNull()
    await other.close()
  })

  test('同步通知尚未送达时以共享版本作废旧响应，并恢复新账号', async ({ page, context }) => {
    const state = await setup(context)
    await page.addInitScript(() => {
      globalThis.addEventListener('storage', (event) => event.stopImmediatePropagation(), true)
    })
    const held = Promise.withResolvers()
    await page.route('**/api/auth/login', (route) => held.resolve(route))
    await page.goto(loginPath)
    await signIn(page, 'first', true)
    const pending = await held.promise
    const other = await context.newPage()
    await other.goto(loginPath)
    await signIn(other, 'second', true)
    await expect.poll(() => read(other)).toBe('second')
    await expect(page).toHaveURL((url) => url.href.endsWith(loginPath))
    await pending.fulfill({
      json: {
        code: 0,
        data: {
          userName: 'first',
          nickName: '过期账号',
          token: 'fixture-expired',
          expiresIn: 900
        }
      }
    })
    await expect(account(page)).toContainText('账号-second')
    expect(state.restores).toBe(1)
    await logout(page)
    await expect(user(page)).toHaveValue('second')
    await expect(password(page)).toHaveValue('Mock-value-second')
    await other.close()
  })

  test('提交期间本页主动勾选仍生效，其他页同步的勾选不能代替本页确认', async ({
    page,
    context
  }) => {
    const state = await setup(context)
    const held = pauseLogin(state)
    await page.goto(loginPath)
    await signIn(page, 'first', false)
    await held.requested
    await remember(page).check()
    held.release()
    await expect.poll(() => read(page)).toBe('first')
    await logout(page)
    await remember(page).uncheck()
    await expect.poll(() => read(page)).toBeNull()
    const delayed = pauseLogin(state)
    await signIn(page, 'second', false)
    await delayed.requested
    const other = await context.newPage()
    await other.goto(loginPath)
    await expect(user(other)).toBeVisible()
    await other.evaluate(
      (key) =>
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            userName: 'third',
            password: 'Mock-value-third'
          })
        ),
      rememberedKey
    )
    await expect(remember(page)).toBeChecked()
    await expect(user(page)).toHaveValue('second')
    delayed.release()
    await expect(account(page)).toContainText('账号-second')
    expect(await read(page)).toBe('third')
    await logout(page)
    await expect(user(page)).toHaveValue('third')
    await other.close()
  })

  test('另一页已退出时迟到的会话恢复结果不能重新登录', async ({ page, context }) => {
    const state = await setup(context)
    await page.goto(loginPath)
    await expect(submit(page)).toBeEnabled()
    const held = Promise.withResolvers()
    await page.route('**/api/auth/refresh', (route) =>
      state.current ? held.resolve(route) : route.fallback()
    )
    const other = await context.newPage()
    await other.goto(loginPath)
    await signIn(other, 'second', false)
    const pending = await held.promise
    const restored = state.current
    await logout(other)
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), changeKey))
      .toMatch(/^logout:/)
    const completed = page.waitForResponse('**/api/auth/refresh')
    await pending.fulfill({ json: { code: 0, data: restored } })
    await (await completed).finished()
    await expect(submit(page)).toBeEnabled()
    await expect(page).toHaveURL((url) => url.href.endsWith(loginPath))
    await signIn(page, 'third', false)
    await expect(account(page)).toContainText('账号-third')
    await other.close()
  })
}
