import { mockCostOptions } from './seaCostOptions.mjs'
import { test, expect } from '@playwright/test'

for (const editing of [false, true])
  test(
    (editing ? '编辑' : '审核') + '海运缴费按配置显示状态，按供应商类别过滤，保存后留在费用页',
    async ({ page }, testInfo) => {
      const ok = (route, data) => route.fulfill({ json: { code: 0, data } })
      await page.route('**/base/api/auth/**', (r) =>
        ok(
          r,
          r.request().url().includes('menus')
            ? []
            : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
        )
      )
      await mockCostOptions(page)
      await page.route('**/base/api/basc/currency**', (r) =>
        ok(r, { items: [{ code: 'SAR', displayName: '沙币' }], total: 1 })
      )
      const costs = [
        {
          Id: 1,
          FeeItemId: 4,
          FeeName: '关税',
          ObjType: 1,
          ObjectId: 6,
          PayFeeType: 2,
          CostStatusi: 0,
          SuppType: 'Customs',
          IsRequired: true,
          Amount: 0,
          SupplierId: 0,
          Currency: '',
          ServStatusId: 0
        },
        {
          Id: 2,
          FeeItemId: 5,
          FeeName: '提柜费',
          ObjType: 2,
          ObjectId: 82,
          PayFeeType: 1,
          CostStatusi: 1,
          SuppType: 'Shipping',
          IsRequired: true,
          Amount: 32.5,
          SupplierId: 13,
          SupplierName: '测试船公司',
          Currency: 'SAR',
          StageName: '待提柜'
        }
      ]
      costs.push({ ...costs[0], Id: 3, FeeName: '申报费', PayFeeType: 1, CostStatusi: 4 })
      const commands = []
      const detail = {
        header: {
          Id: 6,
          Status1i: editing ? 1 : 2,
          Status2i: editing ? 10 : 20,
          OrderNo: 'HY001',
          RowVer: 'v1',
          CustomerName: '测试客户'
        },
        bill: { WaybillNo: 'BL008' },
        invoice: { Currency: 'SAR' },
        boxes: [{ Id: 82, ContainerNo: 'BOX02', RowVer: 'b1' }],
        goods: [],
        files: [],
        events: [],
        costs,
        documents: [],
        fees: [],
        parts: []
      }
      await page.route('**/bzss/api/order/sea-order/**', (r) => {
        const name = r.request().url().split('/').at(-1)
        if (name === 'options')
          return ok(r, {
            canApprove: true,
            statuses: [],
            customers: [],
            types: [],
            products: [],
            ports: [],
            consignees: [],
            fees: [{ Id: 10, DisplayName: '港杂费', SuppType: 'Customs' }],
            suppliers: [
              { Id: 12, Code: 'A', DisplayName: '海关甲', SuppType: 'CustAgent,Customs' },
              { Id: 13, Code: 'B', DisplayName: '测试船公司', SuppType: 'Shipping' }
            ]
          })
        if (name === 'search')
          return ok(r, { items: [], total: 0, primary: [], counts: [], stages: [] })
        if (name === 'command') {
          const cmd = r.request().postDataJSON()
          commands.push(cmd)
          detail.header.RowVer = 'v' + (commands.length + 1)
          const row = costs.find((x) => x.Id === cmd.itemId)
          if (cmd.action === 'feeApply' && !cmd.itemId) return ok(r, 6)
          Object.assign(row, cmd.values, { CostStatusi: cmd.action === 'feeApprove' ? 2 : 3 })
          return ok(r, 6)
        }
        return ok(r, detail)
      })
      await page.goto(editing ? '/order/sea-order?edit=6' : '/order/sea-order?review=6')
      const remark = page.getByLabel('备注', { exact: true })
      if (editing) await remark.fill('未保存的备注')
      const tab = editing
        ? page.getByRole('button', { name: /订单费用\s*3/ })
        : page.getByRole('tab', { name: /费用 3/ })
      await tab.evaluate((el) => el.click())
      await expect(page.getByText('待申请', { exact: true })).toBeVisible()
      await expect(page.getByText('BOX02', { exact: true }).first()).toBeVisible()
      if (editing) {
        const edges = await page.getByRole('columnheader', { name: '操作' }).evaluate((cell) => {
          const bounds = cell.closest('section').getBoundingClientRect()
          const table = cell.closest('.ant-table-wrapper').getBoundingClientRect()
          return [
            table.left - bounds.left,
            bounds.right - table.right,
            bounds.right - cell.getBoundingClientRect().right
          ]
        })
        for (const gap of edges) expect(Math.abs(gap)).toBeLessThanOrEqual(1)
      }
      await page.screenshot({ path: testInfo.outputPath('order-costs.png') })
      const apply = page.getByRole('button', { name: '申请付款', exact: true }).last()
      await expect(apply).toHaveClass(/ant-btn-default/)
      await expect(apply.locator('svg')).toBeVisible()
      if (await page.evaluate(() => globalThis.matchMedia('(hover: hover)').matches)) {
        await apply.hover()
        await expect(page.getByRole('tooltip')).toHaveText('申请付款')
      }
      await apply.click()
      const drawer = page.getByRole('dialog', { name: /申请付款/ })
      await expect(drawer.locator('.ant-drawer-footer')).toBeVisible()
      await drawer.getByRole('button', { name: /取\s*消/ }).click()
      await expect(drawer).not.toBeVisible()
      expect(commands).toHaveLength(0)
      const click = (name) => page.getByRole('button', { name, exact: true }).click()
      await click('确认客缴')
      const modal = page.getByRole('dialog')
      await modal.getByRole('combobox', { name: '供应商' }).click()
      const options = page.locator('.ant-select-item-option')
      await expect(options).toHaveCount(1)
      await options.filter({ hasText: '海关甲' }).click()
      await modal.getByRole('spinbutton').fill('48.25')
      const confirm = () => modal.locator('.ant-modal-footer .ant-btn-primary').click()
      await confirm()
      await expect(page.getByText('已付款', { exact: true })).toBeVisible()
      expect(commands[0]).toMatchObject({
        action: 'feeCustomer',
        itemId: 1,
        values: { SupplierId: 12, Amount: 48.25, Currency: 'SAR' }
      })
      await click('审核通过')
      await confirm()
      await expect(page.getByText('付款中', { exact: true })).toBeVisible()
      expect(commands[1]).toMatchObject({
        action: 'feeApprove',
        itemId: 2,
        containerId: 82,
        containerVersion: 'b1'
      })
      expect(commands[1].rowVer).toBe('v2')
      await expect(tab).toHaveAttribute(editing ? 'aria-pressed' : 'aria-selected', 'true')
      if (editing) {
        await page.getByRole('button', { name: '新增付款申请', exact: true }).click()
        await expect(modal).toBeVisible()
        const choose = async (name, text) => {
          await modal.getByRole('combobox', { name }).click()
          await page
            .locator('.ant-select-item-option:visible')
            .filter({ hasText: text })
            .first()
            .click()
        }
        await choose('费用名称', '港杂费')
        await choose('供应商', '海关甲')
        await modal.getByRole('spinbutton').fill('68.25')
        await choose('付款方式', 'SADAD-ESAL')
        await modal.getByRole('button', { name: /提\s*交/ }).click()
        await expect(modal.getByText('请填写此项').first()).toBeVisible()
        await modal.getByLabel('SADAD 编号').fill('00123')
        await modal.getByRole('button', { name: /提\s*交/ }).click()
        await expect(modal).not.toBeVisible()
        expect(commands[2]).toMatchObject({
          action: 'feeApply',
          values: {
            FeeItemId: 10,
            PayFeeType: 1,
            SupplierId: 12,
            Amount: 68.25,
            Currency: 'SAR',
            PayMethod: 'SADAD-ESAL',
            SadadNo: '00123'
          }
        })
        await click('订单信息')
        await expect(remark).toHaveValue('未保存的备注')
        await expect(page.getByText('未保存', { exact: true })).toBeVisible()
      }
    }
  )
