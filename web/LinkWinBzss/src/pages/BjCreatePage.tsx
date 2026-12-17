import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button, Form, type FormProps } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import useMediaQuery from '@/components/useMediaQuery'
import styles from './BjTemplatePage.module.css'
import view from './BjCreatePage.module.css'

type Props<T> = Pick<FormProps<T>, 'form' | 'initialValues' | 'onFinish' | 'id'> & {
  title: string
  path: string
  purchase?: boolean
  template?: boolean
  editing?: boolean
  detail?: boolean
  saving: boolean
  children: ReactNode
}

export default function BjCreatePage<T extends object>({
  title,
  path,
  purchase,
  template,
  editing,
  detail,
  saving,
  children,
  ...formProps
}: Props<T>) {
  const narrow = useMediaQuery('(max-width: 575px)')
  const returnToParent = Boolean(detail || editing)
  const backLabel = returnToParent ? (template ? '返回模板' : '返回报价单') : '返回列表'
  const navigate = useNavigate()
  const page = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    // 父页面保留表单实例，每次进入编辑页都以最新已保存资料为准。
    if (editing) formProps.form?.resetFields()
  }, [editing, formProps.form])
  useLayoutEffect(() => {
    if (returnToParent) page.current?.closest('main')?.scrollTo(0, 0)
  }, [returnToParent, path])
  const banner = [
    view.titleBar,
    styles.banner,
    purchase ? styles.purchase : styles.sales,
    template ? '' : styles.quote
  ].join(' ')
  return (
    <section ref={page} className={view.create} aria-label={title}>
      <div className={banner}>
        <Button
          type="text"
          aria-label={backLabel}
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(path, { replace: returnToParent })}
          disabled={saving}
        >
          {narrow ? null : backLabel}
        </Button>
        <h1>{title}</h1>
        <span />
      </div>
      <Form<T>
        {...formProps}
        layout={narrow ? 'vertical' : 'horizontal'}
        labelCol={narrow ? undefined : { flex: '94px' }}
        labelAlign="start"
        scrollToFirstError={{ focus: true, block: 'center' }}
        colon={false}
        disabled={saving}
      >
        <div className={view.createFields}>{children}</div>
        <div className={[view.saveBar, editing ? view.editBar : null].join(' ')}>
          {editing ? (
            <Button htmlType="button" onClick={() => navigate(path, { replace: true })}>
              取消
            </Button>
          ) : (
            <span>
              {detail
                ? template
                  ? '保存后返回报价模板'
                  : '保存后返回报价单'
                : '保存后可添加报价明细'}
            </span>
          )}
          <Button type="primary" htmlType="submit" loading={saving}>
            {editing ? '保存修改' : detail ? '保存明细' : template ? '保存' : '保存报价单'}
          </Button>
        </div>
      </Form>
    </section>
  )
}
