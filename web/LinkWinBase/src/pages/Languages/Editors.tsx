import useLanguage from '@shared/i18n/useLanguage'
import { useState, type ReactNode } from 'react'
import { Form, Input, InputNumber, Select, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import FormSection from '@shared/components/FormSection'
import MultiLangInput from '@shared/components/MultiLangInput'
import EditorDrawer from '@shared/components/EditorDrawer'
import { languageApi } from '@/api/language'
import {
  areaTypes,
  type LangAreaType,
  type Language,
  type LangArea,
  type LangText,
  type LanguageCatalog
} from '@/types/language'
import styles from './Languages.module.css'

const required = [{ required: true, whitespace: true, message: '请输入内容' }]
const code = [
  ...required,
  { pattern: /^[A-Za-z0-9_.-]+$/, message: '仅支持字母、数字、下划线、点和短横线' }
]

type Props<T> = {
  close: () => void
  saved: (id: number, values: T) => void
  onContinue: (sortIndex: number, values: T) => void
}

function SortField() {
  return (
    <Form.Item label="排序" name="sortIndex" rules={[{ required: true, message: '请输入排序' }]}>
      <InputNumber min={0} max={2147483647} precision={0} style={{ width: '100%' }} />
    </Form.Item>
  )
}

function RemarkField() {
  return (
    <Form.Item label="备注" name="remark">
      <Input.TextArea rows={2} maxLength={255} />
    </Form.Item>
  )
}

function Editor<T extends { id: number; sortIndex: number }>({
  title,
  initial,
  save,
  onContinue,
  children,
  close,
  saved
}: Props<T> & {
  title: string
  initial: T
  save: (data: T) => Promise<number>
  children: ReactNode
}) {
  const { ui } = useLanguage()
  const [saving, setSaving] = useState(false)
  const [keepAdding, setKeepAdding] = useState(false)
  const [formVersion, setFormVersion] = useState(0)
  const [error, setError] = useState('')
  async function submit(values: T) {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const id = await save(values)
      if (keepAdding && !initial.id) {
        onContinue(Math.min(values.sortIndex + 1, 2147483647), values)
        setFormVersion((version) => version + 1)
        setSaving(false)
        message.success(ui('Message.Saved'))
      } else {
        saved(id, values)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : ui('Message.SaveRetry'))
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      title={title}
      onCancel={close}
      saving={saving}
      formId="language-editor"
      footerStart={
        !initial.id && (
          <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
        )
      }
      error={error}
      mobileDrawer
    >
      <Form<T>
        key={formVersion}
        id="language-editor"
        layout="vertical"
        initialValues={initial}
        onFinish={(values) => void submit(values)}
        disabled={saving}
      >
        {children}
      </Form>
    </EditorDrawer>
  )
}

function LanguageSwitch({
  name,
  label,
  disabled = false
}: {
  name: 'isActived' | 'isDefault' | 'isFromRtl'
  label: string
  disabled?: boolean
}) {
  return (
    <div className={styles.switchRow}>
      <label htmlFor={name}>{label}</label>
      <Form.Item name={name} valuePropName="checked" noStyle>
        <Switch id={name} disabled={disabled} />
      </Form.Item>
    </div>
  )
}

export function LanguageEditor({ row, ...props }: Props<Language> & { row: Language }) {
  const { ui } = useLanguage()
  return (
    <Editor
      {...props}
      title={row.id ? '编辑语言' : '新增语言'}
      initial={row}
      save={(v) => languageApi.language.save(row.id, v)}
    >
      <Form.Item
        label="语言编码"
        name="langCode"
        rules={[
          ...required,
          { pattern: /^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$/, message: '请输入有效语言编码，例如 en' }
        ]}
      >
        <Input disabled={!!row.id} maxLength={50} placeholder="例如 en 或 zh-Hant" />
      </Form.Item>
      <Form.Item label="中文名称" name="lngNameCn" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <Form.Item label="语言本名" name="lngNameNl" rules={required}>
        <Input dir="auto" maxLength={200} />
      </Form.Item>
      <SortField />
      <FormSection title={ui('Form.Settings')} summary="启用、系统默认、从右向左、备注">
        <LanguageSwitch
          name="isActived"
          label={ui('Button.Enable')}
          disabled={row.langCode === 'zh' || row.isDefault}
        />
        <LanguageSwitch name="isDefault" label="系统默认" disabled={row.isDefault} />
        <LanguageSwitch name="isFromRtl" label="从右向左" />
        <RemarkField />
      </FormSection>
    </Editor>
  )
}

function AreaFields({ row, catalog }: { row: LangArea; catalog: LanguageCatalog }) {
  const form = Form.useFormInstance<LangArea>()
  const type = Form.useWatch('areaType', form) ?? row.areaType
  const locked = !!row.id && (row.hasTexts || catalog.areas.some((a) => a.parentId === row.id))
  const parents = catalog.areas.filter((a) => a.appsId === row.appsId && a.areaType === type)
  const byId = new Map(parents.map((a) => [a.id, a]))
  function canSelect(area: LangArea) {
    const seen = new Set([row.id])
    let current: LangArea | undefined = area
    while (current) {
      if (seen.has(current.id)) return false
      seen.add(current.id)
      current = byId.get(current.parentId)
    }
    return true
  }
  return (
    <>
      <Form.Item
        label="模块类型"
        name="areaType"
        rules={[{ required: true, message: '请选择模块类型' }]}
        extra={locked ? '已有下级模块或语言文本，不能变更类型' : undefined}
      >
        <Select<LangAreaType>
          options={areaTypes}
          disabled={locked}
          onChange={() => form.setFieldValue('parentId', 0)}
        />
      </Form.Item>
      <Form.Item label="上级模块" name="parentId">
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          options={[
            { value: 0, label: '顶级模块' },
            ...parents
              .filter(canSelect)
              .map((a) => ({ value: a.id, label: a.areaName + ' · ' + a.areaCode }))
          ]}
        />
      </Form.Item>
    </>
  )
}

export function AreaEditor({
  row,
  catalog,
  ...props
}: Props<LangArea> & { row: LangArea; catalog: LanguageCatalog }) {
  return (
    <Editor
      {...props}
      title={row.id ? '编辑模块' : '新增模块'}
      initial={row}
      save={(v) => languageApi.area.save(row.id, v)}
    >
      <Form.Item label="所属应用" name="appsId">
        <Select disabled options={catalog.apps.map((a) => ({ value: a.id, label: a.name }))} />
      </Form.Item>
      <AreaFields row={row} catalog={catalog} />
      <Form.Item label="模块编码" name="areaCode" rules={code}>
        <Input maxLength={50} />
      </Form.Item>
      <Form.Item label="模块名称" name="areaName" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <SortField />
      <RemarkField />
    </Editor>
  )
}

export function TextEditor({
  row,
  catalog,
  ...props
}: Props<LangText> & { row: LangText; catalog: LanguageCatalog }) {
  const langs = catalog.languages.filter((l) => l.isActived && l.langCode !== 'zh')
  // 使用字符串字段名，避免 Ant Design 将数字语言 ID 转成稀疏数组。
  return (
    <Editor
      {...props}
      title={row.id ? '编辑文本' : '新增文本'}
      initial={row}
      save={(v) =>
        languageApi.text.save(row.id, {
          ...v,
          translations: Object.fromEntries(langs.map((l) => [l.id, v.translations?.[l.id] ?? null]))
        })
      }
    >
      <Form.Item label="所属模块" name="areaId">
        <Select
          disabled
          options={catalog.areas.map((a) => ({
            value: a.id,
            label: a.areaName + ' · ' + a.areaCode
          }))}
        />
      </Form.Item>
      <Form.Item label="文本编码" name="textCode" rules={code}>
        <Input maxLength={200} />
      </Form.Item>
      <Form.Item label="文本名称" name="textName" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <MultiLangInput
        name="translations"
        multiline
        languages={[
          { langCode: 'zh', langName: '中文原文', isFromRtl: false, field: ['defaultVal'] },
          ...langs.map((l) => ({
            langCode: l.langCode,
            langName: l.lngNameCn + ' · ' + l.lngNameNl,
            isFromRtl: l.isFromRtl,
            field: ['translations', String(l.id)]
          }))
        ]}
      />
      <SortField />
      <RemarkField />
    </Editor>
  )
}
