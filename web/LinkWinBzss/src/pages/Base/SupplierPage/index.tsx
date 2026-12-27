import { useRef } from 'react'
import { Button } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import useMediaQuery from '@shared/components/useMediaQuery'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import SuppTypeSelect from '@/components/Resource/SuppTypeSelect'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor, { useSupplierDefinition } from './Editor'
import { useSuppliers } from './useSuppliers'
import styles from './index.module.css'
import card from '@/components/PartnerCard.module.css'
export default function SupplierPage() {
  const { ui, label } = useLanguage()
  const narrow = useMediaQuery('(max-width: 480px)')
  const state = useSuppliers()
  const { countries, list, editing, setEditing } = state
  const resource = useSupplierDefinition()
  const columns = useColumns(resource, state.country, state.category)
  const query = useRef<HTMLButtonElement>(null)
  return (
    <section className={styles.page} aria-label={resource.manage}>
      <DataList
        dataSource={list.rows}
        columns={columns}
        resourceKey="suppliers"
        loading={list.loading}
        error={list.error}
        retry={list.refresh}
        interactionBlocked={list.loading || list.syncing}
        focusReturnRef={query}
        filters={
          <SearchBar
            {...(narrow ? { placeholder: label('Keyword') } : {})}
            value={state.draft}
            onChange={state.setDraft}
            queryRef={query}
            onSearch={(value) => state.search(value, state.typeDraft)}
            onReset={state.reset}
            onCreate={() => setEditing(null)}
            createDisabled={list.loading || list.syncing}
          >
            <SuppTypeSelect
              shortLabel={narrow ? columns.find((col) => col.key === 'suppType')?.title : undefined}
              source={state.types}
              filter
              value={state.typeDraft}
              onChange={state.setTypeDraft}
            />
          </SearchBar>
        }
        toolbar={
          countries.error ? (
            <Button onClick={countries.retry} title={countries.error}>
              {ui('Message.ReloadCountry')}
            </Button>
          ) : undefined
        }
        selectedId={state.selectedId}
        onSelect={state.setSelectedId}
        onEdit={setEditing}
        onDelete={state.remove}
        cardLabel={(row) => row.code}
        cardClassName={card.card}
        cardContent={(row, buttons) => (
          <MobileCards row={row} buttons={buttons} columns={columns} />
        )}
        page={{
          current: list.page,
          size: list.pageSize,
          total: list.total,
          onChange: (page, size) => {
            list.setPageSize(size)
            list.setPage(page)
          }
        }}
      />
      {editing !== undefined && (
        <Editor
          resource={resource}
          editing={editing}
          countries={countries}
          onCancel={() => setEditing(undefined)}
          onSaved={state.saved}
        />
      )}
    </section>
  )
}
