import type { referenceTexts } from '@shared/i18n/reference'
import type { DataInfoDto } from '@/types/Auth/DataInfo'
import MultiLangText from '@shared/components/MultiLangText'

export function mobileCard(
  row: DataInfoDto,
  actions: React.ReactNode,
  text: ReturnType<typeof referenceTexts>['text'],
  className?: string
) {
  return (
    <div className={className}>
      <MultiLangText mode="subtitle" value={row.names} />
      <div>
        {text(row.dataType === 1 ? 'DataInfo.Directory' : 'DataInfo.Resource')} ·{' '}
        <bdi>{row.dataCode}</bdi>
        {row.isSystem && ' · ' + text('DataInfo.System')}
      </div>
      {row.remark && <div>{row.remark}</div>}
      <footer>{actions}</footer>
    </div>
  )
}
