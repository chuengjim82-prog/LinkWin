import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/components/useFeeName'
import BjServiceFields, { type Serv2Type } from './BjServiceFields'
import BjInfoDrawer from './BjInfoDrawer'
import { saveBjItems } from '@/api/bjItems'
import useBjItemEditor from './useBjItemEditor'
import editor from '@shared/components/EditorDrawer.module.css'
import BjEditor from './BjEditor'
import { BjItemSheet, type ItemValues } from './BjItemFields'
import BjCreatePage from './BjCreatePage'
import BjList from './BjList'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Space, Spin, Switch, message } from 'antd'
import { api } from '@/api'
import view from './CgBjTemplatePage.module.css'
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; displayName: string }
type Serv3Name = Serv2Type & { isBuy: boolean }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  remark?: string
  isActived: boolean
}
type TemplateItem = {
  id: number
  cgBjTplId: number
  servNameId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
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
  isActived: boolean
  remark?: string
}
const infoApi = '/bzss/api/finscg/bj-tpl-infos'
const itemApi = '/bzss/api/finscg/bj-tpl-items'
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

export function CgBjTemplatePage() {
  const path = '/cg-bj-templates'
  return (
    <BjList purchase={true} template={true} infoApi={infoApi} path={path} editor={TemplateEditor} />
  )
}

function TemplateEditor({
  onSaved
}: {
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const { ui } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const [saved, setSaved] = useState<InfoValues>()
  const templatePath = '/cg-bj-templates/' + id
  const [optionsFailed, setOptionsFailed] = useState(false)
  const savedKindId = saved?.servKindId
  const editingInfo = location.pathname === templatePath + '/edit'
  const [loadFailed, setLoadFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [kinds, setKinds] = useState<Kind[]>([])
  const [types, setTypes] = useState<Serv2Type[]>([])
  const [products, setProducts] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<TemplateItem[]>([])
  const itemEditor = useBjItemEditor(templatePath, items)
  const itemEditing = itemEditor.row

  const loadItems = useCallback(async (templateId: number) => {
    setItems(await loadAll<TemplateItem>(itemApi, { cgBjTplId: String(templateId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    setOptionsFailed(false)
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Serv2Type>('/bzss/api/base/serv2-type'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/base/fee-item')
    ])
      .then(([kindRows, typeRows, productRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setTypes(typeRows)
        setProducts(productRows)
        setFees(feeRows)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setOptionsFailed(true)
        fail(error, '基础资料加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [retry])

  useEffect(() => {
    if (!id) return
    setLoadFailed(false)
    let cancelled = false
    setLoading(true)
    void api<Template>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        setSaved(row)
        return loadItems(id)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadFailed(true)
          fail(error, '加载采购报价模板失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, loadItems, retry])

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
        navigate(`/cg-bj-templates/${created}`, { replace: true })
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
      cgBjTplId: id,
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
    try {
      await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
      message.success(ui('Message.Deleted'))
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const productOptions = products.filter(
    (item) => item.isActived && item.isBuy && item.servKindId === savedKindId
  )
  const back = () => navigate('/cg-bj-templates')
  const kindName = kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId
  const blocked = loading || loadFailed || !savedKindId
  const infoFields = (
    <>
      <Form.Item
        label="模板单号"
        name="bjCode"
        rules={[{ required: true, whitespace: true, message: '请输入模板单号' }]}
      >
        <Input maxLength={50} allowClear autoComplete="off" placeholder="请输入模板单号" />
      </Form.Item>
      <Form.Item
        label="模板名称"
        name="bjName"
        rules={[{ required: true, whitespace: true, message: '请输入模板名称' }]}
      >
        <Input maxLength={250} allowClear placeholder="请输入模板名称" />
      </Form.Item>
      <BjServiceFields kinds={kinds} types={types} loading={loading} locked={items.length > 0} />
      <Form.Item
        className={editor.toggle}
        label={ui('Button.Enable')}
        name="isActived"
        valuePropName="checked"
      >
        <Switch checkedChildren="开" unCheckedChildren="关" />
      </Form.Item>
      <Form.Item className={styles.wide} label="备注" name="remark">
        <Input.TextArea
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder="可选，填写适用范围或补充说明"
        />
      </Form.Item>
    </>
  )
  if (id && (itemEditor.active || editingInfo)) {
    if (loadFailed || optionsFailed)
      return (
        <Empty className={view.empty} description="报价资料加载失败">
          <Space>
            <BackButton onClick={() => navigate(templatePath, { replace: true })}>
              返回模板
            </BackButton>
            <Button type="primary" onClick={() => setRetry((n) => n + 1)}>
              {ui('Button.Reload')}
            </Button>
          </Space>
        </Empty>
      )
    if (!saved || loading) return <Spin className={view.empty} />
    if (itemEditor.missing)
      return (
        <Empty description="该报价明细已不存在">
          <BackButton onClick={itemEditor.close}>{ui('Button.Back')}</BackButton>
        </Empty>
      )
  }
  if (!id)
    return (
      <BjCreatePage<InfoValues>
        title="新增采购报价模板"
        path="/cg-bj-templates"
        id="purchase-template-info"
        initialValues={saved ?? { isActived: true }}
        saving={saving}
        onFinish={saveInfo}
      >
        {infoFields}
      </BjCreatePage>
    )

  return (
    <BjEditor
      title="采购报价模板"
      purchase={true}
      template={true}
      saved={saved}
      kindName={kindName}

      items={items}
      products={products}
      types={types}
      fees={fees}
      loading={loading}
      saving={saving}
      loadFailed={loadFailed}
      blocked={blocked || saving}
      retry={() => setRetry((n) => n + 1)}
      back={back}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => navigate(templatePath + '/edit', { state: { quoteParent: templatePath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          title="编辑采购报价模板"
          onCancel={itemEditor.close}
          saving={saving}
          id="purchase-template-info"
          initialValues={saved}
          onFinish={saveInfo}
        >
          {infoFields}
        </BjInfoDrawer>
      ) : (
        itemEditor.active && (
          <BjItemSheet
            purchase={true}
            kindId={savedKindId ?? 0}
            typeId={saved?.servTypeId ?? 0}
            key={itemEditing?.id ? 'edit-' + itemEditing.id : 'new-' + itemEditor.session}
            continuing={!itemEditing && itemEditor.session > 0}
            row={itemEditing}
            back={itemEditor.close}
            kindName={kindName}
            name={saved?.bjName ?? ''}
            saving={saving}
            onFinish={saveItem}
            productOptions={productOptions}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
