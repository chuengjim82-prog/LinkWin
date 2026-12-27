import { Form, Select } from 'antd'
import { useEffect, useState } from 'react'
import { brokerCodes } from '@/api/Order/SeaOrder'
import { seaText } from '@/i18n/seaText'
import useSeaText from './useSeaText'

type Props = {
  id?: string
  disabled?: boolean
  value?: string
  onChange?: (code: string | null) => void
}
type Pair = { consigneeId: number; custPortId: number }

export function FormBrokerAuthSelect(props: Props) {
  const consigneeId: unknown = Form.useWatch('ConsigneeId')
  const custPortId: unknown = Form.useWatch('CustomsPortId')
  return (
    <BrokerAuthSelect
      {...props}
      consigneeId={Number(consigneeId)}
      custPortId={Number(custPortId)}
    />
  )
}

export default function BrokerAuthSelect(props: Props & Pair) {
  return <CodeList key={props.consigneeId + ':' + props.custPortId} {...props} />
}

function CodeList({ consigneeId, custPortId, disabled, ...props }: Props & Pair) {
  const { tr, label } = useSeaText()
  const [codes, setCodes] = useState<string[] | null>()
  const [retry, setRetry] = useState(0)
  const ready = consigneeId > 0 && custPortId > 0
  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    brokerCodes(consigneeId, custPortId, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setCodes(data.brokerAuthCodes)
      },
      () => {
        if (!controller.signal.aborted) setCodes(null)
      }
    )
    return () => controller.abort()
  }, [ready, consigneeId, custPortId, retry])
  const loading = ready && codes === undefined
  return (
    <Select<string>
      {...props}
      onChange={(code) => props.onChange?.(code ?? null)}
      aria-label={label('BrokerAuthCode')}
      style={{ width: '100%' }}
      disabled={disabled || !ready}
      allowClear
      showSearch
      loading={loading}
      placeholder={seaText('Select', {
        name:
          label(!consigneeId ? 'ConsigneeId' : !custPortId ? 'CustomsPortId' : 'BrokerAuthCode') +
          (ready ? '' : '…')
      })}
      options={codes?.map((value) => ({ value, label: value }))}
      onOpenChange={(open) => {
        if (open && (codes === null || codes?.length === 0)) {
          setCodes(undefined)
          setRetry((n) => n + 1)
        }
      }}
      notFoundContent={
        loading
          ? tr('CodeLoading', '正在加载', 'Loading', 'جار التحميل')
          : codes === null
            ? tr(
                'CodeFailed',
                '加载失败，请重新展开',
                'Reopen to retry',
                'أعد الفتح للمحاولة مجددًا'
              )
            : tr(
                'CodeEmpty',
                '无匹配的清关授权码',
                'No matching authorization code',
                'لا يوجد رمز تفويض مطابق'
              )
      }
    />
  )
}
