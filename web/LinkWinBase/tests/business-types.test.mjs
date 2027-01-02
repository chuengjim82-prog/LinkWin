import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { createServer } from 'vite'
import path from 'node:path'

// 使用项目现有 Vite 加载真实 TS 模块，不引入额外测试框架或复制被测逻辑。
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false },
  resolve: { alias: { '@': path.resolve('src'), '@shared': path.resolve('../shared') } }
})
after(() => server.close())
const authForms = await server.ssrLoadModule('/src/resources/forms/auth.ts')
const unitForms = await server.ssrLoadModule('/src/resources/forms/unit.ts')
const companyForms = await server.ssrLoadModule('/src/resources/forms/Basc/Company.ts')
const countryForms = await server.ssrLoadModule('/src/resources/forms/Basc/Country.ts')
const cityForms = await server.ssrLoadModule('/src/resources/forms/Basc/City.ts')
const trees = await server.ssrLoadModule('/src/pages/Crud/tree.ts')

const menuTypes = await server.ssrLoadModule('/src/types/Auth/AppsMenu.ts')
const menuLabels = await server.ssrLoadModule('/src/pages/Crud/menuType.ts')
const { appsMenuResource } = await server.ssrLoadModule('/src/resources/definitions.ts')

const definitions = await server.ssrLoadModule('/src/resources/definitions.ts')
const codex = await server.ssrLoadModule('/src/resources/forms/Basc/Codex.ts')
const { integerError } = await server.ssrLoadModule('/src/resources/formValues.ts')

test('单据编码日期格式在新增、回填、清空和列表显示中保持一致', () => {
  const resource = definitions.codexResource
  const form = {
    ...resource.toForm(),
    code: 'SO',
    name: '订单',
    prefix: 'SO',
    numBreak: '-',
    numLength: '4',
    numStart: 1
  }
  assert.equal(resource.toCreate(form).datePart, null)
  assert.equal(codex.datePartLabel(null), '无')
  assert.deepEqual(
    codex.dateParts.map((o) => o.value),
    ['', 'Y', 'YM', 'M1', 'M2', 'D1', 'D2']
  )
  for (const [value, label] of Object.entries({
    Y: '4位年',
    YM: '4位年月',
    M1: '6位年月',
    M2: '2位月份',
    D1: '6位年月日',
    D2: '8位年月日'
  })) {
    const data = resource.toCreate({ ...form, datePart: value })
    assert.equal(data.datePart, value)
    assert.equal(codex.datePartLabel(value), label)
    const edit = resource.toForm({ ...data, id: 1 })
    assert.equal(resource.toUpdate(edit).datePart, value)
    assert.equal(resource.toUpdate({ ...edit, datePart: '' }).datePart, null)
  }
  for (const numLength of [-1, 256, 1.5])
    assert.throws(() => resource.toCreate({ ...form, numLength }))
})

const treeConfig = {
  nameField: 'name',
  searchFields: ['name'],
  parentId: (row) => row.parentId,
  sortIndex: (row) => row.sortIndex,
  appId: (row) => row.appsId
}
const row = (id, parentId, name, appsId = 1, sortIndex = 0) => ({
  id,
  parentId,
  name,
  appsId,
  sortIndex
})

test('仅锁定 admin 账号，其他管理员仍可编辑和删除', () => {
  const reason = definitions.userResource.readOnlyReason
  assert.ok(reason({ userName: 'admin' }))
  assert.ok(reason({ userName: ' ADMIN ' }))
  assert.equal(reason({ userName: 'admin2', isAdmin: true }), undefined)
})

test('用户编辑空密码省略；输入新密码按原文提交', () => {
  const form = authForms.userToForm({ userName: 'tester', nickName: '测试' })
  assert.equal(form.password, '')
  assert.equal(Object.hasOwn(authForms.userToUpdate(form), 'password'), false)
  assert.equal(
    authForms.userToUpdate({ ...form, password: '  new-password  ' }).password,
    '  new-password  '
  )
  assert.equal(
    authForms.userToCreate({ ...form, password: 'new-password' }).password,
    'new-password'
  )
})

test('用户保存区分未修改授权、选中多个系统和取消全部授权', () => {
  const form = authForms.userToForm()
  for (const convert of [authForms.userToCreate, authForms.userToUpdate]) {
    assert.equal(Object.hasOwn(convert(form), 'appIds'), false)
    assert.deepEqual(convert({ ...form, appIds: [2, 5] }).appIds, [2, 5])
    assert.deepEqual(convert({ ...form, appIds: [] }).appIds, [])
  }
})

test('城市信息仅提交多语言名称、国家和备注', () => {
  const form = cityForms.cityToForm()
  assert.throws(() => cityForms.cityToCreate(form), /请填写国家/)
  const created = cityForms.cityToCreate({
    ...form,
    names: { zh: '上海', en: 'Shanghai', ar: 'شنغهاي' },
    countryId: '8'
  })
  assert.equal(created.names.en, 'Shanghai')
  assert.equal(created.names.ar, 'شنغهاي')
  assert.deepEqual(Object.keys(created).sort(), ['countryId', 'names', 'remark'])
  assert.equal(created.countryId, 8)
  assert.equal(created.remark, null)
  assert.deepEqual(cityForms.cityToUpdate(cityForms.cityToForm(created)), created)
})

test('应用排序支持留空、新增、编辑回填和清空', () => {
  const form = authForms.appsInfoToForm()
  assert.equal(authForms.appsInfoToCreate(form).sortIndex, null)
  assert.equal(authForms.appsInfoToCreate({ ...form, sortIndex: '12' }).sortIndex, 12)
  const edit = authForms.appsInfoToForm({ sortIndex: 0 })
  assert.equal(edit.sortIndex, 0)
  assert.equal(authForms.appsInfoToUpdate(edit).sortIndex, 0)
  assert.equal(authForms.appsInfoToUpdate({ ...edit, sortIndex: null }).sortIndex, null)
  const field = definitions.appsInfoResource.fields.find((item) => item.name === 'sortIndex')
  assert.equal(field.table, true)
  assert.equal(field.read({ sortIndex: 12 }), 12)
})

test('应用网址支持新增、编辑回填和清空，列表与表单共用长度限制', () => {
  const url = 'https://example.test/app'
  const form = authForms.appsInfoToForm()
  assert.equal(form.webUrl, '')
  assert.equal(authForms.appsInfoToCreate(form).webUrl, null)
  assert.equal(authForms.appsInfoToCreate({ ...form, webUrl: ` ${url} ` }).webUrl, url)
  const edit = authForms.appsInfoToForm({ webUrl: url })
  assert.equal(edit.webUrl, url)
  assert.equal(authForms.appsInfoToUpdate(edit).webUrl, url)
  assert.equal(authForms.appsInfoToUpdate({ ...edit, webUrl: '' }).webUrl, null)
  const field = definitions.appsInfoResource.fields.find((item) => item.name === 'webUrl')
  assert.equal(field.table, true)
  assert.equal(field.read({ webUrl: url }), url)
  assert.equal(field.maxLength, 250)
})

test('应用密钥编辑保留原值，转换不套用用户密码的省略规则', () => {
  const form = authForms.appsInfoToForm({ appSecret: 'original' })
  assert.equal(authForms.appsInfoToUpdate(form).appSecret, 'original')
  assert.equal(authForms.appsInfoToUpdate({ ...form, appSecret: '' }).appSecret, '')
  assert.equal(authForms.crudInfoToForm().parentId, 0)
})

test('公司日期只提交年月日，注册日期可空，有效期至和注册国家必填', () => {
  const form = companyForms.companyToForm({
    regDate: '2026-11-13T00:00:00',
    expDate: '2030-11-12T00:00:00',
    countryId: 1,
    isActived: false
  })
  assert.equal(companyForms.companyToForm().isActived, true)
  for (const convert of [companyForms.companyToCreate, companyForms.companyToUpdate]) {
    assert.equal(convert(form).regDate, '2026-11-13')
    assert.equal(convert(form).expDate, '2030-11-12')
    assert.equal(convert(form).isActived, false)
    assert.equal(convert({ ...form, regDate: null }).regDate, null)
    assert.throws(() => convert({ ...form, expDate: null }), /请填写有效期至/)
    assert.throws(() => convert({ ...form, countryId: null }), /请填写注册国家/)
    assert.throws(() => convert(companyForms.companyToForm({ regDate: 'invalid' })), /注册日期无效/)
    assert.equal(convert(form).countryId, 1)
  }
})

test('国家新增和编辑只提交新字段，保留多语言名称并校验排序', () => {
  const names = { zh: '中国', en: 'China' }
  const form = countryForms.countryToForm({ code2: ' CN ', code3: 'CHN', names, nameLtId: 26 })
  assert.equal(countryForms.countryToForm().sortIndex, 0)
  for (const convert of [countryForms.countryToCreate, countryForms.countryToUpdate]) {
    assert.deepEqual(convert(form), {
      code2: 'CN',
      code3: 'CHN',
      names,
      sortIndex: 0,
      remark: null
    })
    assert.equal(convert({ ...form, sortIndex: '12' }).sortIndex, 12)
    for (const sortIndex of [null, '1.5', '2147483648']) {
      assert.throws(() => convert({ ...form, sortIndex }), /排序/)
    }
  }
})

test('非空数字的清空中间态不能伪装成合法请求；可空关联保留 null', () => {
  assert.throws(
    () => authForms.crudItemToCreate({ ...authForms.crudItemToForm(), parentId: undefined }),
    /请填写上级/
  )
  assert.equal(unitForms.employeeToCreate(unitForms.employeeToForm()).departmentId, null)
  assert.equal(
    authForms.crudItemToUpdate({ ...authForms.crudItemToForm(), crudInfoId: 1, method: 'CUSTOM' })
      .method,
    'CUSTOM'
  )
})

test('树保持稳定排序、搜索祖先与后代，并排除自身与后代父级候选', () => {
  const model = trees.buildTree(
    [row(3, 1, '叶子'), row(1, 0, '根'), row(2, 1, '分支', 1, -1), row(4, 2, '孙节点')],
    treeConfig
  )
  assert.deepEqual(
    model.sorted.map((item) => item.id),
    [2, 1, 3, 4]
  )
  assert.deepEqual(trees.ancestors(model, 4), [2, 1])
  const view = trees.treeView(model, '分支')
  assert.deepEqual([...view.matches], [2])
  assert.deepEqual([...view.visible].sort(), [1, 2, 4])
  assert.equal(view.roots[0].kind, 'record')
  assert.equal(view.roots[0].record.name, '根')
  assert.deepEqual(
    trees.parentOptions(model, 2, 1).map((option) => option.value),
    [1, 3]
  )
})

test('应用筛选只保留所选应用，关键字仍带出同应用的祖先与后代', () => {
  const model = trees.buildTree(
    [row(1, 0, '根'), row(2, 1, '分支'), row(3, 2, '叶子'), row(4, 1, '其他应用', 2)],
    treeConfig
  )
  assert.deepEqual([...trees.treeView(model, '', 1).visible].sort(), [1, 2, 3])
  const view = trees.treeView(model, '叶子', 1)
  assert.deepEqual([...view.matches], [3])
  assert.deepEqual([...view.visible].sort(), [1, 2, 3])
  assert.deepEqual([...trees.treeView(model, '', 2).visible], [4])
})

test('孤儿、自环、无根环和跨应用父链归入异常分组，不假扮实体', () => {
  const model = trees.buildTree(
    [
      row(1, 99, '孤儿'),
      row(2, 2, '自环'),
      row(3, 4, '循环甲'),
      row(4, 3, '循环乙'),
      row(5, 0, '正常'),
      row(6, 5, '跨应用', 2)
    ],
    treeConfig
  )
  assert.equal(model.issues.get(5), '')
  for (const id of [1, 2, 3, 4, 6]) assert.ok(model.issues.get(id))
  const group = trees.treeView(model, '').roots.find((node) => node.kind === 'group')
  assert.equal(group.id, trees.ISSUE_GROUP)
  assert.equal(Object.hasOwn(group, 'record'), false)
  assert.equal(group.children.length, 5)
  assert.deepEqual(
    trees.parentOptions(model, null, 1).map((option) => option.value),
    [5]
  )
})

test('全量查询保留完整性与重复编号检查', () => {
  assert.throws(() => trees.validateTreeResult({ total: 2, items: [{ id: 1 }] }), /不完整/)
  assert.throws(() => trees.validateTreeResult({ total: 2, items: [{ id: 1 }, { id: 1 }] }), /编号/)
  assert.throws(() => trees.validateTreeResult({ total: 1, items: [{ id: -1 }] }), /编号/)
  trees.validateTreeResult({ total: 0, items: [] })
})

test('菜单未配置时默认展开，新增和编辑均保留显式收起', () => {
  assert.equal(authForms.appsMenuToForm().isExpand, true)
  for (const isExpand of [true, false, null, undefined]) {
    const form = authForms.appsMenuToForm({ menuType: 'dir', isExpand })
    assert.equal(form.isExpand, isExpand ?? true)
    assert.equal(authForms.appsMenuToCreate(form).isExpand, isExpand ?? true)
    assert.equal(authForms.appsMenuToUpdate(form).isExpand, isExpand ?? true)
  }
})

test('菜单默认值区分顶级、子项和编辑，不按层级修复历史值', () => {
  const { AppsMenuType } = menuTypes
  const root = authForms.appsMenuToForm()
  assert.equal(root.menuType, AppsMenuType.Directory)
  const child = appsMenuResource.tree.form.child(root, { id: 12 })
  assert.equal(child.parentId, 12)
  assert.equal(child.menuType, AppsMenuType.Menu)
  assert.equal(appsMenuResource.tree.form.defaultFromParent.value(0), AppsMenuType.Directory)
  assert.equal(appsMenuResource.tree.form.defaultFromParent.value(12), AppsMenuType.Menu)
  for (const parentId of [0, 12]) {
    for (const menuType of Object.values(AppsMenuType)) {
      const form = authForms.appsMenuToForm({ parentId, menuType, crudInfoId: 8 })
      assert.equal(authForms.appsMenuToCreate(form).crudInfoId, 8)
      assert.equal(authForms.appsMenuToUpdate(form).crudInfoId, 8)
      assert.equal(authForms.appsMenuToUpdate({ ...form, crudInfoId: null }).crudInfoId, null)
      assert.equal(form.menuType, menuType)
      assert.equal(authForms.appsMenuToCreate(form).menuType, menuType)
      assert.equal(authForms.appsMenuToUpdate(form).menuType, menuType)
    }
  }
  for (const menuType of [
    undefined,
    null,
    '',
    ' ',
    'directory',
    'page',
    'DIR',
    'Menu',
    ' dir',
    'other'
  ]) {
    assert.equal(menuTypes.isAppsMenuType(menuType), false)
    assert.equal(menuLabels.appsMenuTypeLabel(menuType), '未识别类型')
    const form = authForms.appsMenuToForm({ parentId: 0, menuType })
    assert.equal(form.menuType, undefined)
    assert.throws(() => authForms.appsMenuToUpdate(form), /请选择菜单类型/)
    assert.throws(() => authForms.appsMenuToCreate({ ...form, menuType }), /请选择菜单类型/)
  }
  assert.deepEqual(menuLabels.appsMenuTypeOptions, [
    { value: 'dir', label: '目录' },
    { value: 'menu', label: '菜单' }
  ])
})

test('菜单类型不参与列表关键词搜索，名称搜索保留祖先后代', () => {
  const model = trees.buildTree(
    [
      { id: 1, parentId: 0, sortIndex: 0, menuName: '系统', menuType: 'dir' },
      { id: 2, parentId: 1, sortIndex: 0, menuName: '账户', menuType: 'menu' },
      { id: 3, parentId: 0, sortIndex: 0, menuName: '历史', menuType: 'page' }
    ],
    appsMenuResource.tree
  )
  for (const keyword of ['dir', 'menu', 'page', '目录', '菜单']) {
    assert.equal(trees.treeView(model, keyword).matches.size, 0)
  }
  const view = trees.treeView(model, '账户')
  assert.deepEqual([...view.matches], [2])
  assert.deepEqual([...view.visible].sort(), [1, 2])
})

test('数据角色关联新增必须选择，编辑保留历史编号且清空不能提交', () => {
  const {
    dataRoleUserToForm: toForm,
    dataRoleUserToCreate: toCreate,
    dataRoleUserToUpdate: toUpdate
  } = authForms
  assert.deepEqual(toForm(), { roleId: null, userId: null })
  assert.throws(() => toCreate(toForm()), /角色/)
  assert.throws(() => toCreate({ roleId: 12, userId: null }), /用户/)
  for (const binding of [
    { roleId: 0, userId: 999 },
    { roleId: 999, userId: 0 }
  ]) {
    assert.deepEqual(toUpdate(toForm(binding)), binding)
    assert.throws(() => toUpdate({ ...toForm(binding), roleId: null }), /角色/)
    assert.throws(() => toUpdate({ ...toForm(binding), userId: null }), /用户/)
  }
  assert.deepEqual(toCreate({ roleId: 12, userId: 34 }), { roleId: 12, userId: 34 })
})

test('角色功能选择器保留真实父子关系、失效父链及空名称，并拒绝不完整数据', async () => {
  const { loadCrudRelationOptions } = await server.ssrLoadModule('/src/pages/Crud/crudRelation.ts')
  const { crudRoleApi } = await server.ssrLoadModule('/src/api/Auth/CrudRole.ts')
  const { dataRoleApi } = await server.ssrLoadModule('/src/api/Auth/DataRole.ts')
  const { crudInfoApi } = await server.ssrLoadModule('/src/api/Auth/CrudInfo.ts')
  for (const [kind, api, nameField] of [
    ['crudRole', crudRoleApi, 'roleName'],
    ['dataRole', dataRoleApi, 'roleName'],
    ['crudInfoId', crudInfoApi, 'crudName']
  ]) {
    const original = api.all
    try {
      api.all = async () => ({
        total: 3,
        items: [
          { ...row(1, 0, ''), [nameField]: '根' },
          { ...row(2, 1, ''), [nameField]: '子节点' },
          { ...row(3, 99, ''), [nameField]: null }
        ]
      })
      const options = await loadCrudRelationOptions(kind)
      assert.equal(options.find((item) => item.value === 2).pId, 1)
      assert.equal(options.find((item) => item.value === 2).title, '子节点（编号：2）')
      assert.equal(options.find((item) => item.value === 2).searchText, '子节点 2')
      assert.equal(options.find((item) => item.value === 3).pId, 0)
      assert.match(options.find((item) => item.value === 3).title, /未命名/)
      api.all = async () => ({ total: 2, items: [{ id: 1 }] })
      await assert.rejects(loadCrudRelationOptions(kind), /不完整/)
    } finally {
      api.all = original
    }
  }
})

test('角色选择器保留跨应用父子层级，功能选择器仍检查同应用约束', async () => {
  const { loadCrudRelationOptions } = await server.ssrLoadModule('/src/pages/Crud/crudRelation.ts')
  const { crudRoleApi } = await server.ssrLoadModule('/src/api/Auth/CrudRole.ts')
  const { dataRoleApi } = await server.ssrLoadModule('/src/api/Auth/DataRole.ts')
  const { crudInfoApi } = await server.ssrLoadModule('/src/api/Auth/CrudInfo.ts')
  for (const [kind, api, nameField] of [
    ['crudRole', crudRoleApi, 'roleName'],
    ['dataRole', dataRoleApi, 'roleName'],
    ['crudInfoId', crudInfoApi, 'crudName']
  ]) {
    const original = api.all
    try {
      // 父节点未关联应用或关联不同应用，都不应破坏合法的角色层级。
      for (const parentAppsId of [null, 1]) {
        api.all = async () => ({
          total: 3,
          items: [
            { ...row(1, 0, '', parentAppsId), [nameField]: '根' },
            { ...row(2, 1, '', 10), [nameField]: '子节点' },
            { ...row(3, 2, '', 10), [nameField]: '孙节点' }
          ]
        })
        const options = await loadCrudRelationOptions(kind)
        assert.deepEqual(
          options.map(({ value, pId }) => [value, pId]),
          kind !== 'crudInfoId'
            ? [
                [1, 0],
                [2, 1],
                [3, 2]
              ]
            : [
                [1, 0],
                [2, 0],
                [3, 0]
              ]
        )
      }
    } finally {
      api.all = original
    }
  }
})

const integerBounds = {
  byte: [0, 255],
  int32: [-2147483648, 2147483647],
  safeInteger: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]
}
for (const resource of Object.values(definitions).filter((value) => value?.fields)) {
  const numbers = resource.fields.filter((field) => field.form && field.kind === 'number')
  if (!numbers.length) continue
  test(`${resource.title}：所有数字字段在创建和编辑中检查整数范围并保留空值语义`, () => {
    const initial =
      resource === definitions.companyResource
        ? resource.toForm({ expDate: '2026-11-13' })
        : resource.toForm()
    for (const field of numbers) initial[field.name] = 0
    for (const field of numbers) {
      const [min, max] = integerBounds[field.numberKind]
      for (const convert of [resource.toCreate, resource.toUpdate]) {
        for (const value of [0, min < 0 ? -1 : 1, min, max]) {
          assert.equal(integerError(value, field.label, field.numberKind), null)
          assert.equal(convert({ ...initial, [field.name]: value })[field.name], value)
        }
        for (const value of [0.5, NaN, Infinity, -Infinity, max + 1, min - 1]) {
          assert.ok(integerError(value, field.label, field.numberKind))
          assert.throws(() => convert({ ...initial, [field.name]: value }), /整数|之间/)
        }
        for (const value of [null, undefined]) {
          if (field.nullable)
            assert.equal(convert({ ...initial, [field.name]: value })[field.name], null)
          else assert.throws(() => convert({ ...initial, [field.name]: value }), /请填写/)
        }
      }
    }
  })
}

test('手工数字输入在转成 number 前校验原文，创建和编辑不会接受舍入后的小数', () => {
  for (const resource of Object.values(definitions).filter((value) => value?.fields)) {
    const initial =
      resource === definitions.companyResource
        ? resource.toForm({ expDate: '2026-11-13' })
        : resource.toForm()
    const numbers = resource.fields.filter((field) => field.form && field.kind === 'number')
    for (const field of numbers) initial[field.name] = 0
    const inputs = numbers.filter((field) => !field.formControl && field.name !== 'parentId')
    for (const field of inputs) {
      const [min, max] = integerBounds[field.numberKind]
      for (const convert of [resource.toCreate, resource.toUpdate]) {
        for (const value of ['0', min < 0 ? '-1' : '1', String(min), String(max)]) {
          assert.equal(integerError(value, field.label, field.numberKind), null)
          assert.equal(convert({ ...initial, [field.name]: value })[field.name], Number(value))
        }
        for (const value of [
          '9007199254740990.5',
          '1.0000000000000001',
          '-0.00000000000000001',
          '9007199254740992',
          'NaN',
          'Infinity',
          '',
          'oops'
        ]) {
          assert.ok(integerError(value, field.label, field.numberKind))
          assert.throws(() => convert({ ...initial, [field.name]: value }), /整数|之间/)
        }
      }
    }
  }
})
