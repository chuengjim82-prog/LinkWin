import { Form, type FormProps } from 'antd'
import { useRef, type ReactNode } from 'react'
import EditorDrawer from '@shared/components/EditorDrawer'
import editor from '@shared/components/EditorDrawer.module.css'

type Props<T> = Pick<FormProps<T>, 'form' | 'initialValues' | 'onFinish'> & {
  title: string
  id: string
  saving: boolean
  width?: number
  twoColumn?: boolean
  onCancel: () => void
  children: ReactNode
}

export default function BjInfoDrawer<T extends object>({
  title,
  id,
  saving,
  width,
  twoColumn = false,
  onCancel,
  children,
  form,
  ...props
}: Props<T>) {
  // 抽屉可能延后挂载。等表单接收本次 initialValues 后再重置共用实例，
  // 同一次编辑切换到手机布局时保留未提交的输入。
  const initialized = useRef(false)
  const [localForm] = Form.useForm<T>()
  return (
    <EditorDrawer
      title={title}
      width={width ?? (twoColumn ? 640 : 520)}
      onCancel={onCancel}
      saving={saving}
      formId={id}
    >
      <Form<T>
        {...props}
        id={id}
        form={form ?? localForm}
        ref={(instance) => {
          if (instance && form && props.initialValues && !initialized.current) {
            initialized.current = true
            instance.resetFields()
          }
        }}
        className={twoColumn ? `${editor.fields} ${editor.twoColumn}` : editor.fields}
        layout="vertical"
        disabled={saving}
        scrollToFirstError={{ focus: true, block: 'center' }}
      >
        {children}
      </Form>
    </EditorDrawer>
  )
}
