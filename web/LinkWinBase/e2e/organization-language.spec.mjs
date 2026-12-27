import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

for (const [index, langCode] of ['zh', 'en', 'ar'].entries()) {
  test('组织与会话国际化 ' + langCode, async ({ page, context }) => {
    await installWorkspace(context)
    const departments = ['总部', '销售部'].map((displayName, i) => ({
      id: i + 1,
      parentId: i,
      deptCode: 'D' + i,
      displayName,
      names: { zh: displayName },
      directorId: 0,
      deptType: 7,
      sortIndex: 0,
      isActived: true,
      version: '1'
    }))
    const employee = {
      id: 1,
      empCode: 'E001',
      empName: '测试员工',
      nameEn: '',
      email: '',
      phone: '',
      empStatus: 1,
      authUserId: 0,
      companyId: 7,
      version: '2',
      assignments: [
        {
          id: 9,
          deptId: 2,
          empType: 1,
          isActived: true,
          isPrimary: true,
          sortIndex: 0,
          effective: true,
          begDate: '2026-01-01T00:00:00',
          endDate: null
        }
      ]
    }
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
            'Page.Department': { Code: 'Custom department code' },
            'Page.Employee': { Name: 'Custom employee name' },
            'Page.Session': { Current: 'Custom current session' }
          }
        }
      })
    )
    await page.route(/\/api\/auth\/(?:organization|department|employee)(?:[/?]|$)/, (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            departments,
            employees: [employee],
            users: [],
            companies: [{ value: 7, label: 'Demo' }]
          }
        }
      })
    )
    const session = {
      userName: 'test-user',
      nickName: 'Sample',
      loginTime: '2026-12-24T02:00:00Z',
      lastActiveTime: '2026-12-24T02:01:00Z',
      expireTime: '2026-12-31T02:00:00Z'
    }
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: [
            { ...session, id: '1', current: true },
            { ...session, id: '2', current: false }
          ]
        }
      })
    )
    const visit = async (path) => {
      await page.goto('/?locale=' + langCode + '#' + path)
    }
    await visit('/auth/department')
    const edit = page.getByRole('button', {
      name: ['编辑部门', 'Edit department', 'تعديل القسم'][index],
      exact: true
    })
    await expect(edit).toBeVisible({ timeout: 20000 })
    await expect(page.locator('html')).toHaveAttribute('dir', index === 2 ? 'rtl' : 'ltr')
    await noPageOverflow(page)
    await edit.click()
    const form = page.locator('#org-editor')
    await expect(form.getByRole('textbox', { name: 'Custom department code' })).toHaveValue('D0')
    await expect(form.locator('input[lang=ar]')).toHaveAttribute('dir', 'rtl')
    await visit('/auth/employee')
    await expect(page.getByText('测试员工', { exact: true }).first()).toBeVisible()
    await noPageOverflow(page)
    await page
      .getByRole('button', { name: ['编辑', 'Edit', 'تعديل'][index], exact: true })
      .first()
      .click()
    await expect(form.getByRole('textbox', { name: 'Custom employee name' })).toHaveValue(
      '测试员工'
    )
    await expect(
      form.getByText(['正式任职', 'Regular', 'رسمي'][index], { exact: true })
    ).toBeVisible()
    await visit('/auth/session')
    await expect(page.getByText('Custom current session', { exact: true }).first()).toBeVisible()
    await noPageOverflow(page)
    await page
      .getByRole('button', { name: ['强制下线', 'End session', 'إنهاء الجلسة'][index] })
      .first()
      .click()
    await expect(page.locator('.ant-popconfirm')).toContainText('test-user')
    await page.locator('.ant-popconfirm .ant-btn-default').click()
  })
}
