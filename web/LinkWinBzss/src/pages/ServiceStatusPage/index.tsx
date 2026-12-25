import { useStatusLanguage } from '../OrderStatusPage/options'
import { Empty } from 'antd'
import DataList, { ListActions } from '@shared/components/DataList'
import type { ServiceStatus } from '@/types/serviceStatus'
import { ServiceCatalog } from '../ServiceItemPage'
import type { ServiceItem } from '../serviceItemCatalog'
import guide from '../ServicesPage.module.css'
import styles from './index.module.css'
import { useStatusColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import { useServiceStatuses, useServiceTypes } from './useServiceStatuses'

export default function ServiceStatusPage() {
  const { text } = useStatusLanguage()
  const scopes = useServiceTypes()
  return (
    <ServiceCatalog title={text('ServiceStatus.Title')}>
      {(item, items, locate) => (
        <StatusPanel key={item.id} item={item} items={items} locate={locate} scopes={scopes} />
      )}
    </ServiceCatalog>
  )
}
function StatusPanel({
  item,
  items,
  locate,
  scopes
}: {
  item: ServiceItem
  items: ServiceItem[]
  locate: (id: number) => void
  scopes: ReturnType<typeof useServiceTypes>
}) {
  const { ui, text, name } = useStatusLanguage()
  const { list, editing, setEditing, handleDelete, error } = useServiceStatuses(item.id)
  const columns = useStatusColumns(scopes.types)
  const display = (row: ServiceStatus) =>
    name(row.defStatusNames, row.defStatusDisplayName || row.statuss || String(row.defStatusId))
  const blocked = list.loading || list.syncing || !!error || !!scopes.error
  return (
    <section
      id="service-item-list"
      role="tabpanel"
      aria-labelledby={'service-item-list-tab-' + item.id}
      className={guide.detail + ' ' + styles.panel}
    >
      <DataList<ServiceStatus>
        resourceKey="serv4-item-statuses"
        columns={columns}
        dataSource={error ? [] : list.rows}
        loading={list.loading}
        error={error || scopes.error}
        interactionBlocked={blocked}
        retry={() => {
          if (error) list.refresh()
          if (scopes.error) scopes.retry()
        }}
        searchLabel={ui('Form.Status')}
        onSearch={(keyword) => {
          list.setPage(1)
          list.setKeyword(keyword)
        }}
        onCreate={() => setEditing(null)}
        createDisabled={blocked || item.isActived === false}
        empty={
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            className={styles.empty}
            description={list.keyword ? text('ServiceStatus.NoMatch') : text('ServiceStatus.Empty')}
          />
        }
        cardClassName={guide.card}
        cardLabel={display}
        cardContent={(row, actions) => (
          <MobileCards row={row} columns={columns} actions={actions} />
        )}
        actions={(row, mobile) => (
          <ListActions
            labels={mobile}
            label={text('ServiceStatus.Link', { name: display(row) })}
            edit={() => setEditing(row)}
            confirm={{
              title: text('ServiceStatus.Unlink', { name: display(row) }),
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
          items={items}
          types={scopes.types}
          row={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(id) => {
            if (id !== item.id) locate(id)
            else list.syncPage()
          }}
        />
      )}
    </section>
  )
}
