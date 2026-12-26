import { Buffer } from 'node:buffer'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

export function avatarTest(test, expect, path) {
  test('点击头像上传本人图片，刷新后回显且账号菜单可用', async ({ page }) => {
    const language = {
      language: 1,
      langCode: 'zh',
      langName: '中文',
      isFromRtl: false,
      isDefault: true
    }
    let avatarId = 0
    let uploads = 0
    const calls = []
    await page.route(/^https?:\/\/[^/]+\/(base\/|bzss\/|file\/)?api\//, async (route) => {
      const req = route.request()
      const url = new URL(req.url()).pathname
      let data = []
      if (/\/auth\/(refresh|me)$/.test(url))
        data = {
          token: 'fixture',
          userName: 'user',
          nickName: '测试',
          expiresIn: 900,
          ...language,
          avatarId
        }
      if (url.endsWith('/auth/languages')) data = [language]
      if (url.endsWith('/auth/language-resources')) data = {}
      if (url.endsWith('/auth/menus'))
        data = [
          {
            id: 1,
            parentId: 0,
            menuUrl: path.replace('/#', ''),
            menuName: '首页',
            menuCode: 'home',
            children: []
          }
        ]
      if (url.includes('/avatar')) {
        calls.push([req.method(), url, req.headers().authorization])
        if (url === '/file/api/file/avatar') {
          expect(req.headers()['content-type']).toContain('multipart/form-data')
          expect(req.postDataBuffer().toString('latin1')).toContain('name="file"')
          data = 41 + ++uploads
        }
        if (url === '/base/api/auth/avatar') {
          if (uploads > 1) return route.fulfill({ json: { code: 403, message: '拒绝保存' } })
          expect(req.postDataJSON()).toEqual({ avatarId: 42 })
          avatarId = 42
        }
        if (url === '/file/api/file/avatar/42')
          return route.fulfill({ contentType: 'image/png', body: png })
      }
      if (url.endsWith('/language-catalog')) data = { apps: [], languages: [], areas: [] }
      if (url.endsWith('/basc/currencies')) data = { items: [], total: 0 }
      await route.fulfill({ json: { code: 0, data } })
    })
    await page.goto(path)
    const avatar = page.getByRole('button', { name: '更换头像' })
    const menu = page.getByRole('button', { name: '账号菜单' })
    const image = avatar.locator('img')
    async function select(buffer) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), avatar.click()])
      await chooser.setFiles({ name: 'avatar.png', mimeType: 'image/png', buffer })
    }
    await expect(avatar).toHaveText('测')
    await select(Buffer.from('invalid'))
    await expect(page.getByText(/请选择不超过 2 MB/)).toBeVisible()
    expect(calls).toEqual([])
    await select(png)
    await expect(image).toHaveJSProperty('naturalWidth', 1)
    expect(calls).toEqual([
      ['POST', '/file/api/file/avatar', 'Bearer fixture'],
      ['PUT', '/base/api/auth/avatar', 'Bearer fixture'],
      ['GET', '/file/api/file/avatar/42', 'Bearer fixture']
    ])
    await page.reload()
    await expect(image).toHaveJSProperty('naturalWidth', 1)
    await select(png)
    await expect(page.getByText(/头像更新失败/)).toBeVisible()
    await expect(image).toHaveJSProperty('naturalWidth', 1)
    await menu.click()
    await expect(page.getByRole('menuitem', { name: /修改密码/ })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /退出登录/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
