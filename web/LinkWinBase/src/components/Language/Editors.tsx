import { langItemApi } from '@/api/Basc/LangItem'
import type { LangItem } from '@/types/Basc/LangItem'
import useLanguageAdmin from './useLanguageAdmin'
import { useState, type ReactNode } from 'react'
import { Form, Input, InputNumber, Select, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import FormSection from '@shared/components/FormSection'
import MultiLangInput from '@shared/components/MultiLangInput'
import EditorDrawer from '@shared/components/EditorDrawer'
import { languageApi } from '@/api/Basc/LanguageAdmin'
import {
  type LangAreaType,
  type Language,
  type LangArea,
  type LanguageCatalog
} from '@/types/Basc/LanguageAdmin'
import styles from './Editors.module.css'

function useRules() {
  const { text } = useLanguageAdmin()
  const required = [{ required: true, whitespace: true, message: text('Language.Required') }]
  const code = [...required, { pattern: /^[A-Za-z0-9_.-]+$/, message: text('Language.InvalidKey') }]

  return { required, code }
}

type Props<T> = {
  close: () => void
  saved: (id: number, values: T) => void
  onContinue: (sortIndex: number, values: T) => void
}

function SortField() {
  const { text } = useLanguageAdmin()
  return (
    <Form.Item
      label={text('Language.Sort')}
      name="sortIndex"
      rules={[{ required: true, message: text('Language.EnterSort') }]}
    >
      <InputNumber min={0} max={2147483647} precision={0} style={{ width: '100%' }} />
    </Form.Item>
  )
}

function RemarkField() {
  const { text } = useLanguageAdmin()
  return (
    <Form.Item label={text('Language.Remark')} name="remark">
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
  const { ui } = useLanguageAdmin()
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
  const { ui, text } = useLanguageAdmin()
  const { required } = useRules()
  return (
    <Editor
      {...props}
      title={row.id ? text('Language.Edit') : text('Language.Create')}
      initial={row}
      save={(v) => languageApi.language.save(row.id, v)}
    >
      <Form.Item
        label={text('Language.Code')}
        name="langCode"
        rules={[
          ...required,
          { pattern: /^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$/, message: text('Language.InvalidCode') }
        ]}
      >
        <Input
          dir="ltr"
          disabled={!!row.id}
          maxLength={50}
          placeholder={text('Language.Example')}
        />
      </Form.Item>
      <Form.Item label={text('Language.ChineseName')} name="lngNameCn" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <Form.Item label={text('Language.Native')} name="lngNameNl" rules={required}>
        <Input dir="auto" maxLength={200} />
      </Form.Item>
      <SortField />
      <FormSection title={ui('Form.Settings')} summary={text('Language.Settings')}>
        <LanguageSwitch
          name="isActived"
          label={ui('Button.Enable')}
          disabled={row.langCode === 'zh' || row.isDefault}
        />
        <LanguageSwitch
          name="isDefault"
          label={text('Language.SystemDefault')}
          disabled={row.isDefault}
        />
        <LanguageSwitch name="isFromRtl" label={text('Language.Rtl')} />
        <RemarkField />
      </FormSection>
    </Editor>
  )
}

function AreaFields({ row, catalog }: { row: LangArea; catalog: LanguageCatalog }) {
  const { text, areaTypes } = useLanguageAdmin()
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
        label={text('LangArea.Type')}
        name="areaType"
        rules={[{ required: true, message: text('LangArea.ChooseType') }]}
        extra={locked ? text('LangArea.Locked') : undefined}
      >
        <Select<LangAreaType>
          options={areaTypes}
          disabled={locked}
          onChange={() => form.setFieldValue('parentId', 0)}
        />
      </Form.Item>
      <Form.Item label={text('LangArea.Parent')} name="parentId">
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          options={[
            { value: 0, label: text('LangArea.Root') },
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
  const { text, applicationName } = useLanguageAdmin()
  const { required, code } = useRules()
  return (
    <Editor
      {...props}
      title={row.id ? text('LangArea.Edit') : text('LangArea.Create')}
      initial={row}
      save={(v) => languageApi.area.save(row.id, v)}
    >
      <Form.Item label={text('LangArea.App')} name="appsId">
        <Select
          disabled
          options={catalog.apps.map((a) => ({ value: a.id, label: applicationName(a) }))}
        />
      </Form.Item>
      <AreaFields row={row} catalog={catalog} />
      <Form.Item label={text('LangArea.Code')} name="areaCode" rules={code}>
        <Input dir="ltr" maxLength={50} />
      </Form.Item>
      <Form.Item label={text('LangArea.Name')} name="areaName" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <SortField />
      <RemarkField />
    </Editor>
  )
}

export function LangItemEditor({
  row,
  catalog,
  ...props
}: Props<LangItem> & { row: LangItem; catalog: LanguageCatalog }) {
  const { text, base, languageName } = useLanguageAdmin()
  const { required, code } = useRules()
  const langs = catalog.languages.filter((l) => l.isActived && l.langCode !== 'zh')
  // 使用字符串字段名，避免 Ant Design 将数字语言 ID 转成稀疏数组。
  return (
    <Editor
      {...props}
      title={row.id ? text('LangItem.Edit') : text('LangItem.Create')}
      initial={row}
      save={(v) =>
        langItemApi.save(row.id, {
          ...v,
          translations: Object.fromEntries(langs.map((l) => [l.id, v.translations?.[l.id] ?? null]))
        })
      }
    >
      <Form.Item label={text('LangItem.Module')} name="areaId">
        <Select
          disabled
          options={catalog.areas.map((a) => ({
            value: a.id,
            label: a.areaName + ' · ' + a.areaCode
          }))}
        />
      </Form.Item>
      <Form.Item label={text('LangItem.Code')} name="textCode" rules={code}>
        <Input dir="ltr" maxLength={200} />
      </Form.Item>
      <Form.Item label={text('LangItem.Name')} name="textName" rules={required}>
        <Input maxLength={200} />
      </Form.Item>
      <MultiLangInput
        name="translations"
        multiline
        languages={[
          {
            langCode: 'zh',
            langName: text('LangItem.Original'),
            isFromRtl: false,
            readOnly: catalog.areas.some((area) => area.id === row.areaId && area.areaType === 3),
            field: ['defaultVal']
          },
          ...langs.map((l) => ({
            langCode: l.langCode,
            langName: base === 'zh' ? l.lngNameCn + ' · ' + l.lngNameNl : languageName(l),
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
