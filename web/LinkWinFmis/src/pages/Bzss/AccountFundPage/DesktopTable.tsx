import type { ListColumn } from '@shared/components/DataList'
import { formatInstant } from '@shared/timeZone'
import { useFundText } from '@/i18n/fund'
import { statusLabels, choicesFor, type AccountFund, type Choice } from '@/types/Bzss/AccountFund'
import { CheckOutlined, MinusOutlined } from '@ant-design/icons'

export function useFundColumns(choices: Choice[]): ListColumn<AccountFund>[] {
  const text = useFundText()
  const companies = new Map(choicesFor(choices, 'companyId').map((x) => [x.value, x.label]))
  return [
    {
      key: 'statusi',
      title: text('statusi'),
      width: 120,
      render: (row) => text(statusLabels[row.statusi])
    },
    {
      key: 'shortName',
      title: text('shortName'),
      width: 210,
      render: (row) => <bdi>{row.shortName}</bdi>
    },
    {
      key: 'accountType',
      title: text('accountType'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'accountType').find((x) => x.value === row.accountType)?.label ??
            row.accountType}
        </bdi>
      )
    },
    {
      key: 'companyId',
      title: text('companyId'),
      width: 220,
      render: (row) => (row.companyId ? (companies.get(row.companyId) ?? row.companyId) : '—')
    },
    {
      key: 'accountName',
      title: text('accountName'),
      width: 210,
      render: (row) => <bdi>{row.accountName}</bdi>
    },
    {
      key: 'accountNum',
      title: text('accountNum'),
      width: 210,
      render: (row) => <bdi>{row.accountNum}</bdi>
    },
    {
      key: 'accountBank',
      title: text('accountBank'),
      width: 210,
      render: (row) => <bdi>{row.accountBank}</bdi>
    },
    {
      key: 'countryId',
      title: text('countryId'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'countryId').find((x) => x.value === row.countryId)?.label ??
            row.countryId}
        </bdi>
      )
    },
    {
      key: 'currency',
      title: text('currency'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'currency').find((x) => x.value === row.currency)?.label ??
            row.currency}
        </bdi>
      )
    },
    {
      key: 'allowMinus',
      title: text('allowMinus'),
      width: 145,
      render: (row) => <bdi>{row.allowMinus ? <CheckOutlined /> : <MinusOutlined />}</bdi>
    },
    {
      key: 'makerId',
      title: text('makerId'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'makerId').find((x) => x.value === row.makerId)?.label ??
            row.makerId}
        </bdi>
      )
    },
    {
      key: 'needApprove',
      title: text('externalApproval'),
      width: 145,
      render: (row) => <bdi>{row.needApprove ? <CheckOutlined /> : <MinusOutlined />}</bdi>
    },
    {
      key: 'approveType',
      title: text('externalMode'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'approveType').find((x) => x.value === row.approveType)?.label ??
            row.approveType}
        </bdi>
      )
    },
    {
      key: 'approverId',
      title: text('approverId'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'approverId').find((x) => x.value === row.approverId)?.label ??
            row.approverId}
        </bdi>
      )
    },
    {
      key: 'reconcilerId',
      title: text('reconcilerId'),
      width: 145,
      render: (row) => (
        <bdi>
          {choicesFor(choices, 'reconcilerId').find((x) => x.value === row.reconcilerId)?.label ??
            row.reconcilerId}
        </bdi>
      )
    },
    { key: 'remark', title: text('remark'), width: 145, render: (row) => <bdi>{row.remark}</bdi> },
    {
      key: 'openDate',
      title: text('openDate'),
      width: 135,
      render: (row) => <bdi>{row.openDate ?? '—'}</bdi>
    },
    {
      key: 'openAmount',
      title: text('openAmount'),
      width: 210,
      render: (row) => <bdi>{row.openAmount}</bdi>
    },
    {
      key: 'calcAmount',
      title: text('calcAmount'),
      width: 210,
      render: (row) => <bdi>{row.calcAmount}</bdi>
    },
    {
      key: 'tranAmount',
      title: text('tranAmount'),
      width: 210,
      render: (row) => <bdi>{row.tranAmount}</bdi>
    },
    {
      key: 'frozenAmount',
      title: text('frozenAmount'),
      width: 210,
      render: (row) => <bdi>{row.frozenAmount}</bdi>
    },
    {
      key: 'lastPostingTime',
      title: text('lastPostingTime'),
      width: 210,
      render: (row) => <bdi>{formatInstant(row.lastPostingTime)}</bdi>
    },
    {
      key: 'lastReconcileDate',
      title: text('lastReconcileDate'),
      width: 155,
      render: (row) => <bdi>{row.lastReconcileDate ?? '—'}</bdi>
    },
    {
      key: 'lastBankDate',
      title: text('lastBankDate'),
      width: 210,
      render: (row) => <bdi>{formatInstant(row.lastBankDate)}</bdi>
    }
  ]
}
