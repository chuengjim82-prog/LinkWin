import { useListState } from '@shared/hooks/ListHistory'
import { useState } from 'react'
import { message } from 'antd'
import { api } from '@/api'
import useLanguage from '@shared/i18n/useLanguage'
import { usePagedList } from '@/components/usePagedList'
import { useCountries } from '@/components/CountrySelect'
import { useSupplierTypes } from '@/components/useSupplierTypes'
import { servicePageAfterSave } from '@/components/Resource/serviceList'
import { supplierDefinition } from './Editor'
import type { ComponentProps } from 'react'
import type Editor from './Editor'

export type Supplier = {
  id: number
  code: string
  nameEn: string
  nameCn: string
  nameLc: string
  countryId: number
  suppType: string
  sortIndex?: number | null
  contact?: string | null
  phone?: string | null
  webUrl?: string | null
  address?: string | null
  isActived: boolean
  remark?: string | null
}
const path = '/bzss/api' + supplierDefinition.path

export function useSuppliers() {
  const { ui, reference } = useLanguage()
  const [suppType, setSuppType] = useListState<string | undefined>('supplier-category', undefined)
  const [editing, setEditing] = useState<Supplier | null>()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const types = useSupplierTypes(true)
  const countries = useCountries(true)
  const list = usePagedList<Supplier>(
    path,
    suppType ? new URLSearchParams({ suppType }).toString() : ''
  )
  const [draft, setDraft] = useState(list.keyword)
  function search(keyword: string, category: string | undefined) {
    list.setPage(1)
    list.setKeyword(keyword.trim())
    setSuppType(category)
  }
  function reset() {
    search('', undefined)
  }
  async function remove(row: Supplier) {
    try {
      await api(path + '/' + row.id, { method: 'DELETE' })
      message.success(ui('Message.Deleted'))
      list.syncPage()
    } catch (error) {
      message.error(error instanceof Error ? error.message : ui('Message.DeleteFailed'))
    }
  }
  const saved: ComponentProps<typeof Editor>['onSaved'] = (id, body, again) => {
    setEditing(again ? null : undefined)
    if (suppType || list.keyword.trim()) {
      list.syncPage()
      return
    }
    const {
      code,
      nameEn,
      nameCn,
      nameLc,
      countryId,
      suppType: category,
      sortIndex,
      contact,
      phone,
      address,
      webUrl,
      remark,
      isActived
    } = body
    if (
      typeof code !== 'string' ||
      typeof nameEn !== 'string' ||
      typeof nameCn !== 'string' ||
      typeof nameLc !== 'string' ||
      typeof countryId !== 'number' ||
      typeof category !== 'string' ||
      typeof isActived !== 'boolean'
    ) {
      list.syncPage()
      return
    }
    const optional = (value: unknown) => (typeof value === 'string' ? value : null)
    const row: Supplier = {
      ...editing,
      id,
      code,
      nameEn,
      nameCn,
      nameLc,
      countryId,
      suppType: category,
      isActived,
      sortIndex: typeof sortIndex === 'number' ? sortIndex : null,
      contact: optional(contact),
      phone: optional(phone),
      address: optional(address),
      webUrl: optional(webUrl),
      remark: optional(remark)
    }
    list.syncPage(
      servicePageAfterSave(
        { items: list.rows, total: list.total },
        { keyword: list.keyword, size: list.pageSize },
        editing ?? null,
        row
      )
    )
  }
  const labels = new Map(types.options.map((option) => [option.value, option.label]))
  const names = new Map(countries.options?.map((option) => [option.value, option.label]))
  const category = (row: Supplier) => labels.get(row.suppType?.trim()) ?? row.suppType
  function country(row: Supplier) {
    if (row.countryId == null) return '—'
    if (countries.error) return ui('Message.LoadFailed')
    if (!countries.options) return ui('Message.LoadingHint')
    return names.get(row.countryId) ?? reference.text('Country.Unavailable')
  }
  return {
    draft,
    setDraft,
    typeDraft: suppType,
    setTypeDraft: (value: string | undefined) => search(draft, value),
    editing,
    setEditing,
    selectedId,
    setSelectedId,
    types,
    countries,
    list,
    search,
    reset,
    remove,
    saved,
    category,
    country
  }
}
