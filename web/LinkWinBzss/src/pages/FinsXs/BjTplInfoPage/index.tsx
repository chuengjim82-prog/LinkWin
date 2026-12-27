import type { Kind, Serv3Name } from '@/types/Common/Quote'
import { loadKinds, loadFees, loadTypes, loadProducts } from '@/api/Common/Quote'
import {
  loadParent,
  createParent,
  removeLine,
  itemApi,
  loadItemsByParent,
  updateParent,
  infoApi
} from '@/api/FinsXs/BjTplInfo'
import type { TemplateItem, InfoValues } from '@/types/FinsXs/BjTplInfo'
import { columnKeys } from './DesktopTable'
import { primaryKeys } from './MobileCards'
import layoutStyles from './index.module.css'
import { quoteFeeScope } from '@/components/Quote/useQuoteFees'
import useQuoteText, { getQuoteText } from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/types/Finis/FeeItem'
import BjServiceFields, { type Serv2Type } from '@/components/Quote/BjServiceFields'
import BjInfoDrawer from '@/components/Quote/BjInfoDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import { saveBjItems } from '@/api/Common/BjItem'
import { checkItem, itemInput } from '@/api/FinsCg/BjItem'
import ItemTable from '@/components/Quote/ItemTable'
import SaveGuard from '@/components/Quote/SaveGuard'
import useInlineEdit from '@/components/Quote/useInlineEdit'
import useBjItemEditor from '@/components/Quote/useBjItemEditor'
import BjEditor from '@/components/Quote/BjEditor'
import { BjItemSheet, type ItemValues } from '@/components/Quote/BjItemFields'
import BjCreatePage from '@/components/Quote/BjCreatePage'
import BjList from '@/components/Quote/BjList'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Space, Spin, Switch, message } from 'antd'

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
  function retryParent() {
    setParentFailed(false)
    setLoading(!!id)
    setRetry((n) => n + 1)
  }
  function retryOptions() {
    setOptionsFailed(false)
    setOptionsRetry((n) => n + 1)
  }
  const [loading, setLoading] = useState(!!id)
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
    if (!id) throw new Error(getQuoteText('NoSalesTemplate'))
    checkItem(id, row.xsBjTplId, row)
    const [updated] = await saveBjItems<TemplateItem>(itemApi, row, [
      { xsBjTplId: id, ...itemInput(row, original) }
    ])
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  const loadItems = useCallback(async (templateId: number) => {
    setItems(await loadItemsByParent(templateId))
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([loadKinds(), loadTypes(), loadProducts(), loadFees()])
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
          fail(error, getQuoteText('ReferencesFailed'))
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
    void loadParent(id)
      .then((row) => {
        if (cancelled) return
        setSaved(row)
        return loadItems(id)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setParentFailed(true)
          fail(error, getQuoteText('ReadTemplate'))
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
      message.error(getQuoteText('KindRequired'))
      return
    }
    setSaving(true)
    try {
      const body = { ...values, remark: values.remark?.trim() || null }
      if (id) {
        await updateParent(id, body)
        setSaved({ ...values, servTypeId: values.servTypeId ?? 0, remark: body.remark ?? '' })
        itemEditor.close()
        onSaved({ ...body, id })
        message.success(ui('Message.Updated'))
      } else {
        const created = await createParent(body)
        onSaved({ ...body, id: created })
        message.success(ui('Message.Added'))
        void navigate(`/finsxs/bj-tpl-info/${created}`, { replace: true })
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
      fail(error, getQuoteText('SaveItemFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function removeItem(row: TemplateItem) {
    if (!id) return
    await inline.deleteRow(row.id, async () => {
      try {
        await removeLine(row.id)
        message.success(ui('Message.Deleted'))
        setItems((current) => current.filter((item) => item.id !== row.id))
      } catch (error) {
        fail(error, getQuoteText('DeleteItemFailed'))
      }
    })
  }

  const blocked = loading || parentFailed || !savedKindId
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => void navigate(parentPath, { replace: true })}>
              {text('BackTemplate')}
            </BackButton>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) retryParent()
                if (optionsFailed) retryOptions()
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
        <Switch
          checkedChildren={getQuoteText('SwitchOn')}
          unCheckedChildren={getQuoteText('SwitchOff')}
        />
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
        onFinish={(values) => void saveInfo(values)}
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
      retry={() => retryParent()}
      back={() => void navigate('/finsxs/bj-tpl-info')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => void navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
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
          onFinish={(values) => void saveInfo(values)}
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
