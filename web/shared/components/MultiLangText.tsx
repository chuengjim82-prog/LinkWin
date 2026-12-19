import { Fragment, type ReactNode } from 'react'
import useLanguage from '../i18n/useLanguage'

type Props = {
  value: Readonly<Record<string, string | null | undefined>>
  mode?: 'current' | 'all' | 'subtitle'
  language?: string
  rtl?: boolean
  empty?: ReactNode
}

export default function MultiLangText({
  value,
  mode = 'current',
  language,
  rtl,
  empty = '—'
}: Props) {
  const { langCode, defaultCode, languages } = useLanguage()
  const code = language ?? langCode
  const codes = [
    ...new Set([code, ...(language ? [] : [defaultCode, 'zh']), ...Object.keys(value)])
  ].filter((key) => value[key]?.trim())
  const primary = codes[0]
  if (!primary || (language && primary !== language)) return <>{empty}</>
  function render(key: string) {
    const right =
      key === language && rtl !== undefined
        ? rtl
        : languages.find((l) => l.langCode === key)?.isFromRtl
    return (
      <bdi lang={key} dir={right === undefined ? 'auto' : right ? 'rtl' : 'ltr'}>
        {value[key]}
      </bdi>
    )
  }
  const rest = codes.slice(1).map((key, index) => (
    <Fragment key={key}>
      {index > 0 ? ' / ' : null}
      {render(key)}
    </Fragment>
  ))
  if (mode === 'subtitle')
    return (
      <>
        <strong>{render(primary)}</strong>
        {rest.length > 0 && (
          <div>
            <small>{rest}</small>
          </div>
        )}
      </>
    )
  return (
    <>
      {render(primary)}
      {mode === 'all' && rest.length > 0 && <> / {rest}</>}
    </>
  )
}
