import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

for (const [index, langCode] of ['zh', 'en', 'ar'].entries()) {
  test('文件管理三语界面及文件操作 ' + langCode, async ({ page, context }) => {
    await installWorkspace(context)
    await loginWorkspace(page)
    const locale = {
      language: index + 1,
      langCode,
      langName: ['中文', 'English', 'العربية'][index],
      isFromRtl: index === 2
    }
    await page.route(new RegExp('/api/auth/(me|refresh)$'), (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: { userName: 'ui-review', token: 'mock-ui-token', expiresIn: 3600, ...locale }
        }
      })
    )
    await page.route('**/api/auth/language-resources*', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            'Page.Bucket': { Name: 'Custom bucket name' },
            'Page.FileArea': { Edit: 'Custom folder editor' },
            'Page.File': { Choose: 'Custom file picker' }
          }
        }
      })
    )
    const bucket = {
      id: 1,
      bucketName: 'Test-store',
      bucketKind: 'Local',
      isActived: true,
      bindDomain: 'files.example.com'
    }
    const area = {
      id: 2,
      bucketId: 1,
      bucketName: bucket.bucketName,
      appName: 'LinkWin',
      areaName: 'default',
      ownerKey: 'file'
    }
    const file = { ...area, id: 3, fileSize: 1024, fileNameO: '单据.pdf' }
    let upload = false
    await page.route('**/api/file/**', (route) => {
      const url = new URL(route.request().url())
      const path = url.pathname.split('/').at(-1)
      if (path === 'content') return route.fulfill({ json: { code: 500 } })
      if (path === 'upload') upload = true
      const items = path === 'buckets' ? [bucket] : path === 'areas' ? [area] : [file]
      return route.fulfill({
        json: {
          code: 0,
          data: path === 'list' ? [bucket] : path === 'upload' ? 3 : { items, total: 1 }
        }
      })
    })
    const dialog = page.getByRole('dialog').first()
    const edit = page
      .getByRole('button', { name: ['编辑', 'Edit', 'تعديل'][index], exact: true })
      .first()
    await page.goto('/?session=storage#/file/buckets')
    await expect(
      page.getByRole('region', {
        name: ['存储桶管理', 'Manage buckets', 'إدارة حاويات التخزين'][index]
      })
    ).toBeVisible({ timeout: 20000 })
    await expect(page.locator('html')).toHaveAttribute('dir', index === 2 ? 'rtl' : 'ltr')
    await edit.click()
    await expect(dialog.getByLabel('Custom bucket name')).toHaveValue('Test-store')
    await expect(dialog.getByText(['本地', 'Local', 'محلي'][index], { exact: true })).toBeVisible()
    await noPageOverflow(page)
    await page.keyboard.press('Escape')
    await page.goto('/?session=storage#/file/areas')
    await expect(
      page.getByRole('region', { name: ['文件夹管理', 'Manage folders', 'إدارة المجلدات'][index] })
    ).toBeVisible()
    await edit.click()
    await expect(dialog.getByText('Custom folder editor')).toBeVisible()
    await noPageOverflow(page)
    await page.keyboard.press('Escape')
    await page.goto('/?session=storage#/file/files')
    const files = page.getByRole('region', {
      name: ['文件管理', 'Manage files', 'إدارة الملفات'][index]
    })
    await expect(files).toBeVisible()
    await noPageOverflow(page)
    await files.getByRole('button', { name: ['下载', 'Download', 'تنزيل'][index] }).click()
    await expect(
      page.getByText(['下载失败', 'Download failed', 'تعذر التنزيل'][index], { exact: true })
    ).toBeVisible()
    await files.getByRole('button', { name: ['删除', 'Delete', 'حذف'][index] }).click()
    await expect(page.locator('.ant-modal-confirm-content')).toContainText('单据.pdf')
    await page.keyboard.press('Escape')
    const initial = page.waitForEvent('filechooser')
    await files.getByRole('button', { name: ['上传文件', 'Upload file', 'رفع ملف'][index] }).click()
    await (
      await initial
    ).setFiles({ name: 'first.txt', mimeType: 'text/plain', buffer: Buffer.from('first') })
    await expect(dialog.getByText('first.txt')).toBeVisible()
    await dialog.getByRole('combobox').click()
    await page.locator('.ant-select-item-option').filter({ hasText: 'Test-store' }).click()
    const picker = page.waitForEvent('filechooser')
    await dialog.getByRole('button', { name: 'Custom file picker' }).click()
    await (
      await picker
    ).setFiles({ name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
    await expect(dialog.getByText('sample.txt')).toBeVisible()
    await dialog.locator('button[form="files-editor"]').click()
    await expect(dialog).toHaveCount(0)
    expect(upload).toBe(true)
  })
}
