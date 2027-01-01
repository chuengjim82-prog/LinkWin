import { useServiceText } from '@/i18n/serviceLanguage'
import { useRef, useState } from 'react'
import { Empty, Select, message } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import useMediaQuery from '@shared/components/useMediaQuery'
import DataList, { ListActions } from '@shared/components/DataList'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import { ServiceCatalog } from '@/components/Service/ServiceItemPage'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import guide from '@/components/Service/ServicesPage.module.css'
import tabs from '@/components/Service/ServiceItemPage.module.css'
import styles from './index.module.css'
import { feeColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import { useFeeItems } from './useFeeItems'

export default function FeeItemXPage() {
  const text = useServiceText()
  const { ui } = useLanguage()
  const [subtypeId, setSubtypeId] = useState<number>()
  return (
    <ServiceCatalog
      includeAll
      includeSubtypes
      generalLabel={ui('Fee.None')}
      onKindChange={() => setSubtypeId(undefined)}
      title={text('FeeItemX.Title')}
    >
      {(item, services, _locate, all, subtypes) => (
        <FeePanel
          key={item.servKindId + ':' + item.id}
          item={item}
          services={services.filter((service) => service.id > 0)}
          subtypes={subtypes}
          subtype={subtypes.find((type) => type.id === subtypeId)}
          setSubtypeId={setSubtypeId}
          all={all}
        />
      )}
    </ServiceCatalog>
  )
}
function FeePanel({
  all,
  item,
  services,
  subtypes,
  subtype,
  setSubtypeId
}: {
  all: boolean
  item: ServiceItem
  services: ServiceItem[]
  subtypes: ServiceItem[]
  subtype: ServiceItem | undefined
  setSubtypeId: (id: number | undefined) => void
}) {
  const { list, editing, setEditing, handleDelete, error } = useFeeItems(
    item.servKindId,
    all ? undefined : item.id,
    subtype?.id
  )
  const queryRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState(list.keyword)
  const narrow = useMediaQuery('(max-width: 389px)')
  const { ui } = useLanguage()
  const text = useServiceText()
  const names = new Map(subtypes.map((type) => [type.id, type.displayName]))
  const subtypeName = (row: FeeItemX) =>
    row.isCommon
      ? text('FeeItemX.isCommon')
      : row.servTypeIds.map((id) => names.get(id) || '#' + id).join(' / ')
  const columns = feeColumns(text('Serv4ItemCost.feeItemId'))
  columns.splice(1, 0, {
    key: 'servTypeIds',
    title: text('Serv2Type.Title'),
    width: 180,
    render: subtypeName
  })
  const blocked = list.loading || list.syncing || !!error
  return (
    <section
      id="service-item-list"
      role="tabpanel"
      aria-labelledby={'service-item-list-tab-' + item.id}
      className={guide.detail + ' ' + styles.panel}
    >
      <DataList<FeeItemX>
        resourceKey="fee-item-x"
        columns={columns}
        dataSource={error ? [] : list.rows}
        loading={list.loading}
        error={error}
        interactionBlocked={blocked}
        retry={list.refresh}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={text('Serv4ItemCost.feeItemId')}
            placeholder={narrow ? ui('Button.Search') : undefined}
            value={draft}
            onChange={setDraft}
            onSearch={list.search}
            loading={list.loading}
            onCreate={() => setEditing(null)}
            createDisabled={blocked || item.isActived === false || subtype?.isActived === false}
          >
            <Select<number>
              aria-label={text('Serv2Type.Title')}
              className={tabs.subtype}
              popupMatchSelectWidth={220}
              value={subtype?.id ?? -1}
              labelRender={({ label, value }) =>
                narrow && value === -1 ? text('Serv2Type.Title') : label
              }
              options={[
                { value: -1, label: text('FeeItemX.AllTypes') },
                ...subtypes.map((type) => ({
                  value: type.id,
                  label: type.displayName || type.code
                }))
              ]}
              onChange={(id) => {
                setSubtypeId(id === -1 ? undefined : id)
                list.search(draft)
              }}
            />
          </SearchBar>
        }
        empty={
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            className={styles.empty}
            description={
              list.keyword || subtype
                ? text('Serv4ItemCost.NoItem')
                : all
                  ? text('FeeItem.EmptyKind')
                  : text(item.id === 0 ? 'FeeItemX.EmptyUnassigned' : 'FeeItemX.EmptyService')
            }
          />
        }
        cardClassName={guide.card}
        cardLabel={(row) => row.feeItemDisplayName}
        cardContent={(row, actions) => (
          <MobileCards row={row} columns={columns} actions={actions} />
        )}
        actions={(row, mobile) => (
          <ListActions
            labels={mobile}
            label={text('FeeItemX.Title') + ' ' + row.feeItemDisplayName}
            edit={() => {
              if (row.isCommon || row.servTypeIds.every((id) => names.has(id))) setEditing(row)
              else message.warning(text('FeeItemX.RemovedType'))
            }}
            confirm={{
              title: text('FeeItemX.Remove', {
                kind: item.servKindDisplayName,
                name: row.feeItemDisplayName,
                scope: subtypeName(row)
              }),
              onConfirm: () => void handleDelete(row)
            }}
          />
        )}
        actionWidth={104}
        page={{
          current: list.page,
          size: list.pageSize,
          total: list.total,
          compact: true,
          onChange: (page, size) => {
            list.setPageSize(size)
            list.setPage(page)
          }
        }}
      />
      {editing !== undefined && (
        <Editor
          item={item}
          services={services}
          subtypes={subtypes}
          subtypeId={subtype?.id}
          row={editing}
          onClose={() => setEditing(undefined)}
          onSaved={list.syncPage}
        />
      )}
    </section>
  )
}
