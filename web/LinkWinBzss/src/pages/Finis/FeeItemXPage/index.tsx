import { useServiceText } from '@/i18n/serviceLanguage'
import { Empty, message } from 'antd'
import DataList, { ListActions } from '@shared/components/DataList'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import { ServiceCatalog } from '@/components/Service/ServiceItemPage'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import guide from '@/components/Service/ServicesPage.module.css'
import styles from './index.module.css'
import { feeColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import { useFeeItems } from './useFeeItems'

export default function FeeItemXPage() {
  const text = useServiceText()
  return (
    <ServiceCatalog subtypes includeAll title={text('FeeItemX.Title')}>
      {(item, items, locate, all) => (
        <FeePanel
          key={all ? 'all-' + item.servKindId : item.id}
          item={item}
          items={items}
          locate={locate}
          all={all}
        />
      )}
    </ServiceCatalog>
  )
}
function FeePanel({
  all,
  item,
  items,
  locate
}: {
  all: boolean
  item: ServiceItem
  items: ServiceItem[]
  locate: (id: number) => void
}) {
  const { list, editing, setEditing, handleDelete, error } = useFeeItems(
    all ? undefined : item.id,
    item.servKindId
  )
  const subtype = (row: FeeItemX) =>
    row.servTypeId === 0
      ? '未指定'
      : items.find((type) => type.id === row.servTypeId)?.displayName || '#' + row.servTypeId
  const editorItem = editing?.servTypeId
    ? items.find((type) => type.id === editing.servTypeId)
    : item
  const text = useServiceText()
  const columns = feeColumns(text('Serv4ItemCost.feeItemId'))
  if (all)
    columns.splice(1, 0, { key: 'servTypeId', title: '业务子类', width: 130, render: subtype })
  const blocked = list.loading || list.syncing || !!error
  return (
    <section
      id="service-item-list"
      role="tabpanel"
      aria-labelledby={'service-item-list-tab-' + (all ? 0 : item.id)}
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
        searchLabel={text('Serv4ItemCost.feeItemId')}
        defaultKeyword={list.keyword}
        onSearch={list.search}
        onCreate={() => setEditing(null)}
        createDisabled={blocked || item.isActived === false}
        empty={
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            className={styles.empty}
            description={
              list.keyword
                ? text('Serv4ItemCost.NoItem')
                : all
                  ? text('FeeItem.EmptyKind')
                  : text('FeeItem.EmptyType')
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
              if (row.servTypeId === 0 || items.some((type) => type.id === row.servTypeId))
                setEditing(row)
              else message.warning('该业务子类已不可用，请刷新后重试')
            }}
            confirm={{
              title: '确认从「' + subtype(row) + '」移除「' + row.feeItemDisplayName + '」？',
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
      {editing !== undefined && editorItem && (
        <Editor
          item={editorItem}
          items={items}
          row={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(id) => {
            if (all && items.some((type) => type.id === id && type.servKindId === item.servKindId))
              list.syncPage()
            else if (id !== item.id) locate(id)
            else list.syncPage()
          }}
        />
      )}
    </section>
  )
}
