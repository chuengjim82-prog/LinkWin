import { useState } from 'react'
import { Alert, Button, Flex, Input, Modal, Select, Typography, message } from 'antd'
import { TranslationOutlined } from '@ant-design/icons'
import PageDrawer from '@shared/components/PageDrawer'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import { langItemApi } from '@/api/Basc/LangItem'
import type { LanguageIssue, MissingTranslationInput } from '@/types/Basc/LangItem'
import type { Language, LanguageCatalog } from '@/types/Basc/LanguageAdmin'
import styles from './index.module.css'

interface Entry {
  itemId: number
  original: string
  context: string
  suggestion: string
}
interface Group {
  language: Language
  entries: Entry[]
  label: string
}
interface Props {
  catalog: LanguageCatalog
  rows: LanguageIssue[]
  saved: () => void
}

function tokens(value: string) {
  return (value.match(/\{[a-zA-Z0-9_.-]+\}/g) ?? []).sort().join('')
}

export default function BatchTranslations({ catalog, rows, saved }: Props) {
  const can = useFunctionAccess()
  const { text, ui, rtl, languageName, applicationName } = useLanguageAdmin()
  const [modal, holder] = Modal.useModal()
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState<Record<number, string>>({})
  const [paste, setPaste] = useState('')
  const [review, setReview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!can('edit')) return null
  const groups: Group[] = []
  for (const language of catalog.languages) {
    if (!language.isActived || language.langCode === 'zh') continue
    const entries: Entry[] = []
    for (const row of rows) {
      if (
        row.kind !== 'Missing' ||
        row.langCode !== language.langCode ||
        !row.itemId ||
        !row.original
      )
        continue
      const app = catalog.apps.find((a) => a.id === row.appsId)
      entries.push({
        itemId: row.itemId,
        original: row.original,
        suggestion: row.suggestion ?? '',
        context: [
          app ? applicationName(app) : row.appsId,
          row.areaCode,
          row.textCode,
          '#' + row.itemId
        ].join(' · ')
      })
    }
    for (let start = 0; start < entries.length; start += 50) {
      const batch = entries.slice(start, start + 50)
      groups.push({
        language,
        entries: batch,
        label:
          languageName(language) +
          ' · ' +
          (start + 1) +
          '–' +
          (start + batch.length) +
          ' / ' +
          entries.length
      })
    }
  }
  const group = groups[index]
  const entries = group?.entries ?? []
  const filled = entries.filter((r) => draft[r.itemId]?.trim())
  const blank = entries.filter((r) => !draft[r.itemId]?.trim())
  const reusable = blank.filter((r) => r.suggestion)
  const invalid = (r: Entry) =>
    Boolean(draft[r.itemId]?.trim()) && tokens(r.original) !== tokens(draft[r.itemId] ?? '')
  const dirty = Boolean(filled.length || paste.trim())
  const lines = paste
    .replace(/\r\n?/g, '\n')
    .replace(/\n$/, '')
    .split('\n')
    .map((s) => s.trim())
  const badPaste =
    lines.length !== blank.length ||
    lines.some((line) => !line || line.length > 250 || line.includes('\t'))
  function reset() {
    setDraft({})
    setPaste('')
    setIndex(0)
    setReview(false)
    setFailed(false)
    setOpen(false)
  }
  function close() {
    if (dirty)
      modal.confirm({
        title: text('LangItem.DiscardBatch'),
        okText: ui('Button.Confirm'),
        cancelText: ui('Button.Cancel'),
        onOk: reset
      })
    else reset()
  }
  async function submit() {
    if (!group || saving || !review || !filled.length || filled.some(invalid)) return
    const data: MissingTranslationInput[] = filled.map((r) => ({
      itemId: r.itemId,
      original: r.original,
      languageId: group.language.id,
      langCode: group.language.langCode,
      translation: draft[r.itemId]?.trim() ?? ''
    }))
    setSaving(true)
    try {
      await langItemApi.saveMissing(data)
    } catch {
      setFailed(true)
      return
    } finally {
      setSaving(false)
    }
    reset()
    saved()
    void message.success(ui('Message.Saved'))
  }
  return (
    <>
      {holder}
      <Button
        icon={<TranslationOutlined />}
        disabled={!groups.length}
        onClick={() => setOpen(true)}
      >
        {text('LangItem.Batch')}
      </Button>
      <PageDrawer
        open={open}
        onClose={close}
        saving={saving}
        size="min(740px, 100vw)"
        placement={rtl ? 'left' : 'right'}
        title={text('LangItem.Batch')}
        footer={
          <Flex justify="end" wrap gap="small">
            <Button disabled={saving} onClick={() => (review ? setReview(false) : close())}>
              {ui(review ? 'Button.Edit' : 'Button.Cancel')}
            </Button>
            {review ? (
              <Button type="primary" loading={saving} onClick={() => void submit()}>
                {text('LangItem.ApproveBatch', { count: filled.length })}
              </Button>
            ) : (
              <Button
                type="primary"
                disabled={!filled.length || filled.some(invalid) || Boolean(paste.trim())}
                onClick={() => setReview(true)}
              >
                {text('LangItem.PreviewBatch', { count: filled.length })}
              </Button>
            )}
          </Flex>
        }
      >
        {open && group && (
          <Flex vertical gap="middle">
            {failed && <Alert type="error" showIcon title={text('LangItem.BatchConflict')} />}
            <Typography.Text type="secondary">{text('LangItem.BatchHint')}</Typography.Text>
            <Select
              aria-label={text('LangItem.Target')}
              value={index}
              options={groups.map((g, i) => ({ value: i, label: g.label }))}
              disabled={dirty || review}
              onChange={(i: number) => {
                setIndex(i)
                setDraft({})
                setPaste('')
              }}
            />
            {!review && (
              <>
                <Typography.Text type="secondary">{text('LangItem.ReuseHint')}</Typography.Text>
                <Flex wrap gap="small">
                  <Button
                    disabled={!reusable.length || Boolean(paste.trim())}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        ...Object.fromEntries(reusable.map((r) => [r.itemId, r.suggestion]))
                      })
                    }
                  >
                    {text('LangItem.Reuse', { count: reusable.length })}
                  </Button>
                </Flex>
                {(blank.length > 0 || paste) && (
                  <>
                    <Input.TextArea
                      aria-label={text('LangItem.Paste')}
                      dir={group.language.isFromRtl ? 'rtl' : 'ltr'}
                      rows={3}
                      value={paste}
                      onChange={(e) => setPaste(e.target.value)}
                      placeholder={text('LangItem.PasteHint', { count: blank.length })}
                    />
                    {paste && badPaste && (
                      <Typography.Text type="danger">
                        {text('LangItem.InvalidPaste')}
                      </Typography.Text>
                    )}
                    <Flex>
                      <Button
                        disabled={badPaste}
                        onClick={() => {
                          setDraft({
                            ...draft,
                            ...Object.fromEntries(blank.map((r, i) => [r.itemId, lines[i] ?? '']))
                          })
                          setPaste('')
                        }}
                      >
                        {text('LangItem.ApplyPaste')}
                      </Button>
                    </Flex>
                  </>
                )}
              </>
            )}
            {(review ? filled : entries).map((r, i) => (
              <article key={r.itemId} className={styles.issue}>
                <Typography.Text type="secondary">
                  <bdi>{r.context}</bdi>
                </Typography.Text>
                <strong dir="auto">
                  {i + 1}. {r.original}
                </strong>
                {review ? (
                  <div dir={group.language.isFromRtl ? 'rtl' : 'ltr'}>
                    {draft[r.itemId]?.trim()}
                  </div>
                ) : (
                  <Input.TextArea
                    aria-label={text('LangItem.Translation') + ' ' + (i + 1)}
                    rows={2}
                    maxLength={250}
                    dir={group.language.isFromRtl ? 'rtl' : 'ltr'}
                    value={draft[r.itemId] ?? ''}
                    onChange={(e) => setDraft({ ...draft, [r.itemId]: e.target.value })}
                  />
                )}
                {invalid(r) && (
                  <Typography.Text type="danger">
                    {text('LangItem.PlaceholderMismatch')}
                  </Typography.Text>
                )}
              </article>
            ))}
          </Flex>
        )}
      </PageDrawer>
    </>
  )
}
