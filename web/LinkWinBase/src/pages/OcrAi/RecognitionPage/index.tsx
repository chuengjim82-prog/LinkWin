import { useCallback, useState } from 'react'
import { Button, InputNumber, Select, Spin } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { usePageTitle } from '@/branding'
import { useAiList } from '@/components/OcrAi/useAiList'
import { useAiText } from '@/components/OcrAi/useAiText'
import { useLookup } from '@/components/OcrAi/useLookup'
import { list, detail } from '@/api/OcrAi/Recognition'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

function pretty(value: string | null) {
  if (!value) return '—'
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}
function Detail({ id, close }: { id: number; close: () => void }) {
  const { text, ui } = useAiText()
  const load = useCallback((signal: AbortSignal) => detail(id, signal), [id])
  const state = useLookup(load)
  return (
    <EditorDrawer
      drawerWithoutSubmit
      mobileDrawer
      width={680}
      title={text('detail') + ' #' + id}
      onCancel={close}
    >
      {state.error ? (
        <Button onClick={state.retry}>{ui('Message.LoadRetry')}</Button>
      ) : state.data ? (
        <>
          {state.data.profileCode && (
            <>
              <h3>{text('profileName')}</h3>
              <p>
                {state.data.ocrAction} · {state.data.profileCode} · V{state.data.profileVersion}
              </p>
              <h3>{text('matchType')}</h3>
              <p>
                {state.data.matchType} · {state.data.matchResult}
              </p>
            </>
          )}
          <h3>{text('validation')}</h3>
          <pre dir="ltr" className={styles.json}>
            {pretty(state.data.validationJson)}
          </pre>
          <h3>{text('result')}</h3>
          <pre dir="ltr" className={styles.json}>
            {pretty(state.data.resultJson)}
          </pre>
        </>
      ) : (
        <Spin />
      )}
    </EditorDrawer>
  )
}
export default function RecognitionPage() {
  const { text, statuses } = useAiText()
  const title = text('record')
  usePageTitle(title)
  const columns = useColumns()
  const { list: props, query, change, filters } = useAiList('/ocrai/recognition', list)
  const [id, show] = useState<number>()
  return (
    <section className={styles.page} aria-label={title}>
      <DataList
        {...props}
        columns={columns}
        stickyHeader
        filters={
          <div>
            <SearchBar {...filters} wrap placeholder={text('findRecord')}>
              <Select
                allowClear
                className={styles.filter ?? ''}
                aria-label={text('status')}
                placeholder={text('status')}
                value={query.status}
                options={statuses.map((label, value) => ({ label, value }))}
                onChange={(status: number | undefined) => change({ status })}
              />
              <InputNumber
                aria-label={text('appId')}
                placeholder={text('appId')}
                min={1}
                precision={0}
                value={query.appId ?? null}
                onChange={(v) => change({ appId: v ?? undefined })}
              />
            </SearchBar>
          </div>
        }
        actions={(row) => (
          <Button size="small" type="link" onClick={() => show(row.id)}>
            {text('detail')}
          </Button>
        )}
        cardClassName={styles.card}
        cardLabel={(item) => String(item.id)}
        cardContent={(item, actions) => (
          <MobileCards row={item} actions={actions} columns={columns} />
        )}
      />
      {id !== undefined && <Detail key={id} id={id} close={() => show(undefined)} />}
    </section>
  )
}
