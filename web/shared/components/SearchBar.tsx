import { useFunctionAccess } from '../useFunctionAccess'
import { useAutoSearch } from '../hooks/useAutoSearch'
import { useState, type ReactNode, type Ref } from 'react'
import { Button, Input } from 'antd'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import useLanguage from '../i18n/useLanguage'
import styles from './SearchBar.module.css'

export type SearchHandler = (keyword: string, source: 'auto' | 'manual') => void

type KeywordProps =
  { value: string; onChange: (value: string) => void } | { value?: never; onChange?: never }

type SearchBarProps = KeywordProps & {
  onSearch: SearchHandler
  onReset?: () => void
  onCreate?: (() => void) | undefined
  label?: string
  defaultKeyword?: string | undefined
  placeholder?: string
  inputId?: string
  queryRef?: Ref<HTMLButtonElement>
  loading?: boolean
  createDisabled?: boolean
  compact?: boolean
  singleRow?: boolean
  wrap?: boolean
  children?: ReactNode
  actions?: ReactNode
}

export default function SearchBar({
  label = '',
  compact = false,
  singleRow = false,
  wrap = false,
  loading = false,
  onSearch,
  onReset,
  onCreate,
  queryRef,
  children,
  inputId,
  defaultKeyword = '',
  placeholder,
  value,
  onChange,
  createDisabled,
  actions
}: SearchBarProps) {
  const { label: text, ui, actionName } = useLanguage()
  const can = useFunctionAccess()
  const [draft, setDraft] = useState(defaultKeyword)
  const keyword = value ?? draft
  const change = onChange ?? setDraft
  const auto = useAutoSearch(() => onSearch(keyword.trim(), 'auto'))
  const queryLabel = actionName(text('Search'), label)
  return (
    <form
      data-wrap={wrap || undefined}
      className={compact ? styles.compact : singleRow ? styles.singleRow : styles.bar}
      onSubmit={(event) => {
        event.preventDefault()
        if (loading) return
        auto.cancel()
        onSearch(keyword.trim(), 'manual')
      }}
    >
      {children}
      <Input
        {...auto.composition}
        aria-keyshortcuts="/"
        id={inputId}
        className={styles.keyword}
        allowClear
        aria-label={label ? ui('Form.KeywordNamed', { name: label }) : text('Keyword')}
        placeholder={
          placeholder ??
          (label ? ui('Form.SearchNamed', { name: label }) : text('KeywordPlaceholder'))
        }
        value={keyword}
        onChange={(event) => {
          const next = event.target.value
          change(next)
          auto.schedule(next)
        }}
      />
      <div className={styles.actions}>
        <Button
          ref={queryRef}
          disabled={loading}
          type={compact ? 'default' : 'primary'}
          data-action="query"
          htmlType="submit"
          aria-label={queryLabel}
          title={queryLabel}
          icon={compact ? <SearchOutlined /> : undefined}
        >
          {compact ? null : text('Search')}
        </Button>
        {onReset && (
          <Button
            onClick={() => {
              auto.cancel()
              change('')
              onReset()
            }}
          >
            {text('Reset')}
          </Button>
        )}
        {can('create') && onCreate && (
          <Button
            type="primary"
            data-action="create"
            disabled={createDisabled ?? loading}
            onClick={onCreate}
            aria-label={label ? actionName(text('Create'), label) : undefined}
            icon={<PlusOutlined aria-hidden />}
          >
            {text('Create')}
          </Button>
        )}
        {actions}
      </div>
    </form>
  )
}
