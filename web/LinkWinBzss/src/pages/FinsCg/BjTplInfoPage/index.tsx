import type { Kind, Serv3Name } from '@/types/Common/Quote'
import { loadKinds, loadFees, loadTypes, loadProducts } from '@/api/Common/Quote'
import {
  loadParent,
  createParent,
  removeLine,
  infoApi,
  itemApi,
  saveTemplateRow,
  saveTemplateItemRow,
  templateInput,
  templateItemInput,
  updateTemplate
} from '@/api/FinsCg/BjTplInfo'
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
import { loadPurchaseItems, savePurchaseItems } from '@/api/FinsCg/BjItem'
import type {
  PurchaseTemplate as Template,
  PurchaseTemplateItem as TemplateItem
} from '@/types/FinsCg/BjTplInfo'
import TemplateTable from '@/components/Quote/TemplateTable'
import ItemTable from '@/components/Quote/ItemTable'
import OptionsRetry from '@/components/Quote/OptionsRetry'
import SaveGuard from '@/components/Quote/SaveGuard'
import useInlineEdit from '@/components/Quote/useInlineEdit'
import useFormSave from '@/components/Quote/useFormSave'
import useBjItemEditor from '@/components/Quote/useBjItemEditor'
import editor from '@shared/components/EditorDrawer.module.css'
import BjEditor from '@/components/Quote/BjEditor'
import { BjItemSheet, type ItemValues } from '@/components/Quote/BjItemFields'
import BjCreatePage from '@/components/Quote/BjCreatePage'
import BjList from '@/components/Quote/BjList'
import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Space, Spin, Switch, message } from 'antd'
import view from '@/components/Quote/CgBjTemplatePage.module.css'

type InfoValues = {
  bjCode: string
  bjName: string
  servKindId?: number
  servTypeId?: number
  servNameId?: number | null
  isActived: boolean
  remark?: string
}
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

export default function BjTplInfoPage() {
  const path = '/finscg/bj-tpl-info'
  return (
    <BjList<Template>
      layout={{ columnKeys, primaryKeys, cardClass: layoutStyles.card }}
      inline={{ Table: TemplateTable, save: saveTemplateRow }}
      purchase={true}
      template={true}
      infoApi={infoApi}
      path={path}
      editor={TemplateEditor}
    />
  )
}

function TemplateEditor({
  onLoaded,
  onSaved
}: {
  onLoaded: (row: Template) => void
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const text = useQuoteText()
  const { ui, actionName } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[3]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const [saved, setSaved] = useState<InfoValues>()
  const templatePath = '/finscg/bj-tpl-info/' + id
  const [optionsState, setOptionsState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [optionsRetry, setOptionsRetry] = useState(0)
  const savedKindId = saved?.servKindId
  const editingInfo = location.pathname === templatePath + '/edit'
  const [loadFailed, setLoadFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  function retryParent() {
    setLoadFailed(false)
    setOptionsState('loading')
    setLoading(!!id)
    setRetry((n) => n + 1)
  }
  function retryOptions() {
    setOptionsState('loading')
    setOptionsRetry((n) => n + 1)
  }
  const [loading, setLoading] = useState(!!id)
  const { saving, pending: formSave, submit } = useFormSave()
  const [kinds, setKinds] = useState<Kind[]>([])
  const [types, setTypes] = useState<Serv2Type[]>([])
  const [products, setProducts] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<TemplateItem[]>([])
  const itemEditor = useBjItemEditor(templatePath, items)
  const itemEditing = itemEditor.row
  const reportOptionsError = useEffectEvent((error: unknown) => {
    if (id && !itemEditor.active && !editingInfo) fail(error, getQuoteText('ReferencesFailed'))
  })
  const inline = useInlineEdit<TemplateItem>(async (row, original) => {
    if (!id) throw new Error(getQuoteText('NoPurchaseTemplate'))
    const updated = await saveTemplateItemRow(id, row, original)
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  useEffect(() => {
    let cancelled = false
    void Promise.all([loadKinds(), loadTypes(), loadProducts(), loadFees()])
      .then(([kindRows, typeRows, productRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setTypes(typeRows)
        setProducts(productRows)
        setFees(feeRows)
        setOptionsState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setOptionsState('failed')
        reportOptionsError(error)
      })
    return () => {
      cancelled = true
    }
  }, [retry, optionsRetry])

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    void loadParent(id, signal)
      .then(async (row) => {
        if (signal.aborted) return
        if (row?.id !== id) throw new Error(getQuoteText('NoPurchaseTemplate'))
        onLoaded(row)
        setSaved({ ...row, remark: row.remark ?? '' })
        const lines = await loadPurchaseItems(itemApi, 'cgBjTplId', id, signal)
        if (!signal.aborted) setItems(lines)
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          setLoadFailed(true)
          fail(error, getQuoteText('ReadPurchaseTemplate'))
        }
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [id, retry, onLoaded])

  async function saveInfo(values: InfoValues) {
    const { servKindId } = values
    if (!servKindId) {
      message.error(getQuoteText('KindRequired'))
      return
    }
    await submit(
      async () => {
        const body = templateInput({ ...values, servKindId }, saved)
        if (id) {
          await updateTemplate(id, body)
          setSaved({ ...values, servTypeId: values.servTypeId ?? 0, remark: body.remark ?? '' })
          onSaved({ ...body, id })
          message.success(ui('Message.Updated'))
          return itemEditor.close
        } else {
          const created = await createParent(body)
          onSaved({ ...body, id: created })
          message.success(ui('Message.Added'))
          return () => void navigate(`/finscg/bj-tpl-info/${created}`, { replace: true })
        }
      },
      (error) => fail(error, ui('Message.SaveFailed'))
    )
  }

  async function saveItem(values: ItemValues[], keepAdding: boolean) {
    if (saving || !id || !values.length) return
    const rows = values.map((line) => templateItemInput(id, line, itemEditing))
    await submit(
      async () => {
        const next = await savePurchaseItems(itemApi, 'cgBjTplId', id, items, itemEditing, rows)
        if (!next) {
          setLoadFailed(true)
          message.warning(getQuoteText('RefreshLines'))
          return itemEditor.close
        }
        setItems(next)
        message.success(ui('Message.Saved'))
        return () => itemEditor.finish(keepAdding)
      },
      (error) => fail(error, getQuoteText('SaveItemFailed'))
    )
  }

  async function removeItem(row: TemplateItem) {
    if (!id) return
    await inline.deleteRow(row.id, async () => {
      try {
        await removeLine(row.id)
        setItems((current) => current.filter((item) => item.id !== row.id))
        message.success(ui('Message.Deleted'))
      } catch (error) {
        fail(error, getQuoteText('DeleteItemFailed'))
      }
    })
  }

  const back = () => navigate('/finscg/bj-tpl-info')
  const kindName = kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId
  const blocked = loading || loadFailed || !savedKindId

  const optionsFailed = optionsState === 'failed'
  // 基础资料晚到或失败时，原表单继续挂载，只重新请求选项。
  const optionsNotice = optionsFailed && <OptionsRetry onRetry={retryOptions} />
  const infoFields = (
    <>
      {optionsNotice}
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
        products={products.filter((p) => p.isBuy)}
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
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder={text('Notes')}
        />
      </Form.Item>
    </>
  )
  if (id && (itemEditor.active || editingInfo)) {
    if (loadFailed)
      return (
        <Empty className={view.empty} description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => void navigate(templatePath, { replace: true })}>
              {text('BackTemplate')}
            </BackButton>
            <Button type="primary" onClick={() => retryParent()}>
              {ui('Button.Reload')}
            </Button>
          </Space>
        </Empty>
      )
    if (!saved || loading) return <Spin className={view.empty} />
    if (itemEditor.missing)
      return (
        <Empty description={text('Missing')}>
          <BackButton onClick={itemEditor.close}>{ui('Button.Back')}</BackButton>
        </Empty>
      )
  }
  if (!id)
    return (
      <>
        <SaveGuard editor={inline} form={formSave} />
        <BjCreatePage<InfoValues>
          twoColumn
          title={actionName(ui('Button.Create'), text('PurchaseTemplate'))}
          path="/finscg/bj-tpl-info"
          id="purchase-template-info"
          initialValues={saved ?? { isActived: true }}
          saving={saving}
          onFinish={(values) => void saveInfo(values)}
        >
          {infoFields}
        </BjCreatePage>
      </>
    )

  const scope = quoteFeeScope(saved, true, fees)
  return (
    <BjEditor
      title={text('PurchaseTemplate')}
      purchase={true}
      template={true}
      saved={saved}
      kindName={kindName}
      guard={<SaveGuard editor={inline} form={formSave} />}
      switchView={inline.run}
      itemTable={
        <ItemTable
          key={[saved?.servTypeId, saved?.servNameId].join('-')}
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
      loadFailed={loadFailed}
      blocked={blocked || saving || inline.deletingId != null}
      retry={() => retryParent()}
      back={() => void back()}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() =>
        void navigate(templatePath + '/edit', { state: { quoteParent: templatePath } })
      }
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('PurchaseTemplate'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="purchase-template-info"
          initialValues={saved}
          onFinish={(values) => void saveInfo(values)}
        >
          {infoFields}
        </BjInfoDrawer>
      ) : (
        itemEditor.active && (
          <BjItemSheet
            purchase={true}
            kindId={scope.kindId}
            typeId={scope.typeId}
            key={itemEditing?.id ? 'edit-' + itemEditing.id : 'new-' + itemEditor.session}
            continuing={!itemEditing && itemEditor.session > 0}
            row={itemEditing}
            back={itemEditor.close}
            kindName={kindName}
            name={saved?.bjName ?? ''}
            saving={saving}
            onFinish={saveItem}
            optionsNotice={optionsNotice}
            productId={scope.productId}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
