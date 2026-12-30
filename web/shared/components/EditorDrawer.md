# 编辑抽屉

LinkWinBase 和 LinkWinBzss 共用 `EditorDrawer`。按[前端布局规范](../../../rule/UI.md#后台页面布局)，编辑抽屉在桌面和手机上均保持一行一个字段，字段较多时可用 `FormSection` 分组。桌面默认宽 `520px`，从右侧打开，阿拉伯语等从右到左的布局从左侧打开。小于 `768px` 时默认显示带返回按钮的页面，传入 `mobileDrawer` 可使用全宽抽屉。

```tsx
import { useId } from 'react'
import { Form, Input } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'

// 在页面组件内调用。editing 表示当前是否处于新增或修改状态。
const desktop = useEditorDrawer()
const formId = useId()
return (
  <>
    <div hidden={editing && !desktop}>{list}</div>
    {editing && (
      <EditorDrawer title="编辑资料" formId={formId} saving={saving} onCancel={close}>
        <Form
          id={formId}
          className={styles.fields}
          layout="vertical"
          disabled={saving}
          initialValues={record}
          scrollToFirstError={{ focus: true, block: 'center' }}
          onFinish={save}
        >
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Form>
      </EditorDrawer>
    )}
  </>
)
```

- 传入 `formId` 显示标准保存按钮。传入 `submit` 可替换主按钮。两者都省略时显示带返回按钮的普通页面。
- 列表等无需保存按钮的内容可传入 `drawerWithoutSubmit`，桌面端使用抽屉，手机端保留返回按钮。
- 抽屉标题前默认显示标准返回按钮，点击时调用 `onCancel`，保存期间禁用。已有独立返回入口时可传入 `showBack={false}` 避免重复。
- 详情、明细和模块树等自定义抽屉使用 `PageDrawer`，传入 `title`、`open` 和 `onClose`。返回与关闭共用 `onClose`，只退出当前层。
- 开关字段可给 `Form.Item` 添加 `className={styles.toggle}` 和 `valuePropName="checked"`。
- 父页面负责维护列表和保存状态。取消时仅关闭编辑器，保存成功后再更新数据。保存失败时保留输入，可通过 `error` 显示错误。
- 参见业务系统的[业务状态编辑器](../../LinkWinBzss/src/pages/Base/Serv6StatusPage/Editor.tsx)和[报价明细表单](../../LinkWinBzss/src/components/Quote/BjItemFields.tsx)。
