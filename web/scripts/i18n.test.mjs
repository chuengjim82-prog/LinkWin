import assert from 'node:assert/strict'
import test from 'node:test'
import { scanSource } from './i18n.mjs'

test('提取标签、消息、模板和校验参数，保留源位置', () => {
  const rows = scanSource(
    'Page.tsx',
    [
      '// 中文注释',
      'const page = <Button aria-label="新增">添加</Button>',
      'message.warning(`请填写${name}`)',
      "requiredNumber(form.id, '编号')"
    ].join('\n')
  )
  assert.deepEqual(
    rows.map((x) => [x.type, x.text, x.line]),
    [
      ['辅助说明', '新增', 2],
      ['按钮与链接', '添加', 2],
      ['消息与确认', '请填写{…}', 3],
      ['校验提示', '编号', 4]
    ]
  )
  assert.equal(rows[0].column, 33)
})

test('不把三语回退、翻译调用、注释、比较值和类型当作遗漏', () => {
  const rows = scanSource(
    'Page.tsx',
    `
    type Code = '订单'
    const labels = {save:['保存','Save','حفظ']}
    const a = <div>{/* 说明 */}{tr(ok ? '启用':'停用')}{t('Page','Code','编码')}</div>
    if (mode === '中文') console.warn('调试')
    const b = base === 'zh' ? '当前' : 'Current'
  `
  )
  assert.deepEqual(rows, [])
})

test('分离资源配置和可能需要追踪的异常', () => {
  const result = scanSource(
    'Editor.tsx',
    "const def: ResourceDef = {title:'城市'}; throw new Error('已过期')"
  )
  assert.deepEqual(
    result.map((x) => x.kind),
    ['配置待核', '逻辑待核']
  )
})

test('排除测试、演示与模拟数据', () => {
  for (const path of [
    'fixtures/data.ts',
    'pages/Showcase/Preview.tsx',
    'App.test.tsx',
    'tests/case.ts'
  ]) {
    assert.deepEqual(scanSource(path, "const a = '示例'"), [])
  }
})

test('识别嵌套校验消息和列渲染中的条件文本', () => {
  const rows = scanSource('Editor.tsx', `
    const input = <Form.Item rules={[{message:'请填写名称'}]} />
    const col = {render: (row) => row.enabled ? '是' : '否'}
  `)
  assert.deepEqual(rows.map((r) => r.type), ['校验提示', '表格内容', '表格内容'])
})
