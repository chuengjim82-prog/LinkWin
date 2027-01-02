import { Alert, Button, Form, Input, Modal, Radio, Select, Space, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import { send, targets } from '@/api/Msg/Manage'
import type { Choice, Draft, Target } from '@/types/Msg/Manage'
import { useText, options } from './labels'
import styles from './index.module.css'

function Pick({
  appsId,
  kind,
  value,
  onChange
}: {
  appsId: number
  kind: Target
  value?: Choice[]
  onChange?: (choices: Choice[]) => void
}) {
  const t = useText()
  const [keyword, search] = useState('')
  const [choices, set] = useState<Choice[]>([])
  const [loading, wait] = useState(false)
  useEffect(() => {
    const c = new AbortController()
    const timer = setTimeout(() => {
      wait(true)
      void targets(kind, appsId, keyword, c.signal)
        .then((data) => {
          if (!c.signal.aborted) set(data)
        })
        .catch(() => {
          if (!c.signal.aborted) set([])
        })
        .finally(() => {
          if (!c.signal.aborted) wait(false)
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      c.abort()
    }
  }, [appsId, kind, keyword])
  return (
    <Select<Choice[]>
      mode="multiple"
      aria-label={t(kind)}
      labelInValue
      allowClear
      value={value ?? []}
      onChange={(items) => onChange?.(items)}
      loading={loading}
      placeholder={t('select')}
      options={choices}
      showSearch={{ filterOption: false, onSearch: search }}
    />
  )
}
const groups: Target[] = ['users', 'roles', 'departments']
type Values = PickFields & Omit<Draft, 'userIds' | 'deptIds' | 'roleIds'>
type PickFields = Partial<Record<Target, Choice[]>>
export default function Compose({
  announcement,
  apps,
  close,
  done
}: {
  announcement: boolean
  apps: Choice[]
  close: () => void
  done: () => void
}) {
  const t = useText()
  const [form] = Form.useForm<Values>()
  const app = Form.useWatch<number>('appsId', form)
  const everyone = Form.useWatch<boolean>('allUsers', form)
  const [preview, set] = useState<Values>()
  const [busy, wait] = useState(false)
  const [key] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, '0')
    ).join('')
  )
  function review(v: Values) {
    if (!v.allUsers && !groups.some((k) => v[k]?.length)) {
      message.warning(t('required'))
      return
    }
    set({ ...v, msgTypei: announcement ? 5 : v.msgTypei })
  }
  async function submit(v: Values) {
    wait(true)
    try {
      const ids = (k: Target) => (v.allUsers ? [] : (v[k] ?? []).map((c) => c.value))
      await send(
        {
          appsId: v.appsId,
          msgTypei: v.msgTypei,
          priorityi: v.priorityi,
          title: v.title.trim(),
          content: v.content.trim(),
          allUsers: v.allUsers,
          userIds: ids('users'),
          roleIds: ids('roles'),
          deptIds: ids('departments')
        },
        key
      )
      message.success(t('sent'))
      done()
    } catch {
      message.error(t('failed'))
    } finally {
      wait(false)
    }
  }
  const required = [{ required: true }]
  return (
    <Modal
      open
      width={620}
      title={t(announcement ? 'publish' : 'notify')}
      closable={!busy}
      onCancel={() => {
        if (!busy) close()
      }}
      footer={
        preview ? (
          <Space>
            <Button disabled={busy} onClick={() => set(undefined)}>
              {t('back')}
            </Button>
            <Button
              type="primary"
              danger={preview.allUsers}
              loading={busy}
              onClick={() => void submit(preview)}
            >
              {t('send')}
            </Button>
          </Space>
        ) : (
          <Button type="primary" onClick={() => form.submit()}>
            {t('preview')}
          </Button>
        )
      }
    >
      <div hidden={!!preview}>
        <Form<Values>
          form={form}
          layout="vertical"
          initialValues={{ msgTypei: announcement ? 5 : 2, priorityi: 1, allUsers: false }}
          onFinish={review}
        >
          <Form.Item name="appsId" label={t('app')} rules={required}>
            <Select
              options={apps}
              onChange={() => {
                form.resetFields([...groups, 'allUsers'])
              }}
            />
          </Form.Item>
          <Space wrap>
            {!announcement && (
              <Form.Item name="msgTypei" label={t('kind')} rules={required}>
                <Select options={options(t, 'type', 4)} style={{ minWidth: 135 }} />
              </Form.Item>
            )}
            <Form.Item name="priorityi" label={t('priority')} rules={required}>
              <Radio.Group options={options(t, 'p', 3)} />
            </Form.Item>
          </Space>
          <Form.Item name="allUsers" label={t('scope')}>
            <Radio.Group
              options={[
                { label: t('pick'), value: false },
                { label: t('all'), value: true }
              ]}
            />
          </Form.Item>
          {everyone ? (
            <Alert showIcon type="warning" title={t('broadcast')} />
          ) : (
            app != null &&
            groups.map((k) => (
              <Form.Item key={k} name={k} label={t(k)}>
                <Pick kind={k} appsId={app} />
              </Form.Item>
            ))
          )}
          <Form.Item name="title" label={t('title')} rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={200} showCount />
          </Form.Item>
          <Form.Item
            name="content"
            label={t('content')}
            rules={[{ required: true, whitespace: true }]}
          >
            <Input.TextArea maxLength={2000} showCount rows={5} />
          </Form.Item>
        </Form>
      </div>
      {preview && (
        <Space orientation="vertical" className={styles.body ?? ''}>
          <strong>
            {apps.find((a) => a.value === preview.appsId)?.label} · {t('type' + preview.msgTypei)} ·{' '}
            {t('p' + preview.priorityi)}
          </strong>
          {preview.allUsers ? (
            <Alert showIcon type="warning" title={t('broadcast')} />
          ) : (
            groups.map((k) =>
              preview[k]?.length ? (
                <div key={k}>
                  {t(k)} ·{' '}
                  {preview[k]?.map((c) => (
                    <Tag key={c.value}>{c.label}</Tag>
                  ))}
                </div>
              ) : null
            )
          )}
          <div>{t('hint')}</div>
          <strong>{preview.title}</strong>
          <div>{preview.content}</div>
        </Space>
      )}
    </Modal>
  )
}
