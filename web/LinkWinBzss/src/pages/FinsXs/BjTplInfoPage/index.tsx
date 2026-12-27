import { columnKeys } from './DesktopTable'
import { primaryKeys } from './MobileCards'
import layoutStyles from './index.module.css'
import { quoteFeeScope } from '@/components/Quote/useQuoteFees'
import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/components/useFeeName'
import BjServiceFields, { type Serv2Type } from '@/components/Quote/BjServiceFields'
import BjInfoDrawer from '@/components/Quote/BjInfoDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import { saveBjItems } from '@/api/bjItems'
import { checkItem, itemInput } from '@/api/cgBj'
import ItemTable from '@/components/Quote/ItemTable'
import SaveGuard from '@/components/Quote/SaveGuard'
import useInlineEdit from '@/components/Quote/useInlineEdit'
import useBjItemEditor from '@/components/Quote/useBjItemEditor'
import BjEditor from '@/components/Quote/BjEditor'
import { BjItemSheet, type ItemValues } from '@/components/Quote/BjItemFields'
import BjCreatePage from '@/components/Quote/BjCreatePage'
import BjList from '@/components/Quote/BjList'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Space, Spin, Switch, message } from 'antd'
import { api } from '@/api'

type Kind = { id: number; displayName: string }
type Serv3Name = Serv2Type & { isSale: boolean }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
  remark?: string
  isActived: boolean
}
type TemplateItem = {
  id: number
  xsBjTplId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: string
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
type InfoValues = {
  bjCode: string
  bjName: string
  servKindId?: number
  servTypeId?: number
  servNameId?: number | null
  isActived: boolean
  remark?: string
}
const infoApi = '/bzss/api/finsxs/bj-tpl-info'
const itemApi = '/bzss/api/finsxs/bj-tpl-item'
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

export default function BjTplInfoPage() {
  const path = '/finsxs/bj-tpl-info'
  return (
    <BjList
      layout={{ columnKeys, primaryKeys, cardClass: layoutStyles.card }}
      purchase={false}
      template={true}
      infoApi={infoApi}
      path={path}
      editor={TemplateEditor}
    />
  )
}

function TemplateEditor({
  onSaved
}: {
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const text = useQuoteText()
  const { ui, actionName } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[3]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/finsxs/bj-tpl-info/' + id
  const [optionsFailed, setOptionsFailed] = useState(false)
  const [parentFailed, setParentFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [optionsRetry, setOptionsRetry] = useState(0)
  const [form] = Form.useForm<InfoValues>()
  const [saved, setSaved] = useState<InfoValues>()
  const savedKindId = saved?.servKindId
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const editingInfo = location.pathname === parentPath + '/edit'
  const [kinds, setKinds] = useState<Kind[]>([])
  const [types, setTypes] = useState<Serv2Type[]>([])
  const [products, setProducts] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<TemplateItem[]>([])
  const itemEditor = useBjItemEditor(parentPath, items)
  const itemEditing = itemEditor.row
  const inline = useInlineEdit<TemplateItem>(async (row, original) => {
    if (!id) throw new Error('销售报价模板不存在')
    checkItem(id, row.xsBjTplId, row)
    const [updated] = await saveBjItems<TemplateItem>(itemApi, row, [
      { xsBjTplId: id, ...itemInput(row, original) }
    ])
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  const loadItems = useCallback(async (templateId: number) => {
    setItems(await loadAll<TemplateItem>(itemApi, { xsBjTplId: String(templateId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    setOptionsFailed(false)
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Serv2Type>('/bzss/api/base/serv2-type'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/finis/fee-item')
    ])
      .then(([kindRows, typeRows, productRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setTypes(typeRows)
        setProducts(productRows)
        setFees(feeRows)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOptionsFailed(true)
          fail(error, '基础资料加载失败')
        }
      })
    return () => {
      cancelled = true
    }
  }, [optionsRetry])

  useEffect(() => {
    if (!id) {
      form.setFieldsValue({ bjCode: '', bjName: '', isActived: true, remark: '' })
      return
    }
    let cancelled = false
    setParentFailed(false)
    setLoading(true)
    void api<Template>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        setSaved(row)
        return loadItems(id)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setParentFailed(true)
          fail(error, '加载报价模板失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems, retry])

  async function saveInfo(values: InfoValues) {
    if (!values.servKindId) {
      message.error('请选择业务类型')
      return
    }
    setSaving(true)
    try {
      const body = { ...values, remark: values.remark?.trim() || null }
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        setSaved({ ...values, servTypeId: values.servTypeId ?? 0, remark: body.remark ?? '' })
        itemEditor.close()
        onSaved({ ...body, id })
        message.success(ui('Message.Updated'))
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved({ ...body, id: created })
        message.success(ui('Message.Added'))
        navigate(`/finsxs/bj-tpl-info/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, ui('Message.SaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues[], keepAdding: boolean) {
    if (saving || !id || !values.length) return
    const rows = values.map((line) => ({
      ...line,
      xsBjTplId: id,
      remark: line.remark?.trim() || undefined
    }))
    setSaving(true)
    try {
      const savedRows = await saveBjItems<TemplateItem>(itemApi, itemEditing, rows)
      setItems((current) =>
        itemEditing
          ? current.map((item) => (item.id === itemEditing.id ? savedRows[0] : item))
          : [...savedRows, ...current]
      )
      itemEditor.finish(keepAdding)
      message.success(ui('Message.Saved'))
    } catch (error) {
      fail(error, '保存明细失败')
    } finally {
      setSaving(false)
    }
  }

  async function removeItem(row: TemplateItem) {
    if (!id) return
    await inline.deleteRow(row.id, async () => {
      try {
        await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
        message.success(ui('Message.Deleted'))
        setItems((current) => current.filter((item) => item.id !== row.id))
      } catch (error) {
        fail(error, '删除明细失败')
      }
    })
  }

  const blocked = loading || parentFailed || !savedKindId
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => navigate(parentPath, { replace: true })}>
              {text('BackTemplate')}
            </BackButton>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) setRetry((n) => n + 1)
                if (optionsFailed) setOptionsRetry((n) => n + 1)
              }}
            >
              {ui('Button.Reload')}
            </Button>
          </Space>
        </Empty>
      )
    if (loading || !saved || (itemEditor.active && !savedKindId)) return <Spin />
    if (itemEditor.missing)
      return (
        <Empty description={text('Missing')}>
          <BackButton onClick={itemEditor.close}>{ui('Button.Back')}</BackButton>
        </Empty>
      )
  }
  const infoFields = (
    <>
      <Form.Item
        label={text('TemplateCode')}
        name="bjCode"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('TemplateCode') })
          }
        ]}
      >
        <Input
          maxLength={50}
          allowClear
          autoComplete="off"
          placeholder={ui('Form.Enter', { name: text('TemplateCode') })}
        />
      </Form.Item>
      <Form.Item
        label={text('TemplateName')}
        name="bjName"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('TemplateName') })
          }
        ]}
      >
        <Input
          maxLength={250}
          allowClear
          placeholder={ui('Form.Enter', { name: text('TemplateName') })}
        />
      </Form.Item>
      <BjServiceFields
        products={products.filter((p) => p.isSale)}
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
      />
      <Form.Item
        className={editor.toggle}
        label={ui('Button.Enable')}
        name="isActived"
        valuePropName="checked"
      >
        <Switch checkedChildren="开" unCheckedChildren="关" />
      </Form.Item>
      <Form.Item label={text('Remark')} name="remark">
        <Input.TextArea
          rows={3}
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder={text('Notes')}
        />
      </Form.Item>
    </>
  )
  if (!id)
    return (
      <BjCreatePage<InfoValues>
        twoColumn
        title={actionName(ui('Button.Create'), text('SalesTemplate'))}
        path="/finsxs/bj-tpl-info"
        id="bj-templates-info"
        initialValues={saved}
        form={form}
        saving={saving}
        onFinish={saveInfo}
      >
        {infoFields}
      </BjCreatePage>
    )

  const scope = quoteFeeScope(saved, false, fees)
  return (
    <BjEditor
      title={text('SalesTemplate')}
      purchase={false}
      template={true}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
      guard={<SaveGuard editor={inline} />}
      switchView={inline.run}
      itemTable={
        <ItemTable
          key={[saved?.servTypeId, saved?.servNameId].join('-')}
          blocked={blocked || saving}
          rows={items}
          scope={scope}
          editor={inline}
          edit={itemEditor.edit}
          remove={removeItem}
        />
      }
      items={items}
      products={products}
      types={types}
      fees={fees}
      loading={loading}
      saving={saving || inline.deletingId != null}
      loadFailed={parentFailed}
      blocked={blocked || saving || inline.deletingId != null}
      retry={() => setRetry((n) => n + 1)}
      back={() => navigate('/finsxs/bj-tpl-info')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('SalesTemplate'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="bj-templates-info"
          form={form}
          initialValues={saved}
          onFinish={saveInfo}
        >
          {infoFields}
        </BjInfoDrawer>
      ) : (
        itemEditor.active && (
          <BjItemSheet
            purchase={false}
            kindId={scope.kindId}
            typeId={scope.typeId}
            key={itemEditing?.id ? 'edit-' + itemEditing.id : 'new-' + itemEditor.session}
            continuing={!itemEditing && itemEditor.session > 0}
            row={itemEditing}
            back={itemEditor.close}
            kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
            name={saved?.bjName ?? ''}
            saving={saving}
            onFinish={saveItem}
            productId={scope.productId}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
