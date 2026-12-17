import BjEditor from './BjEditor'
import { BjItemFields, BjItemCreatePage, type ItemValues } from './BjItemFields'
import BjCreatePage from './BjCreatePage'
import create from './BjCreatePage.module.css'
import BjList from './BjList'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Modal, Select, Space, Spin, Switch, message } from 'antd'
import { api } from '@/api'
import view from './CgBjTemplatePage.module.css'
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; nameCn: string }
type Serv2Type = { id: number; servKindId: number; nameCn: string; isActived: boolean }
type Serv3Name = Serv2Type & { isBuy: boolean }
type FeeItem = { id: number; nameCn: string }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  remark?: string
  isActived: boolean
}
type TemplateItem = {
  id: number
  cgBjTplId: number
  servTypeId: number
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

function TemplateEditor({ onSaved }: { onSaved: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const [saved, setSaved] = useState<InfoValues>()
  const templatePath = '/cg-bj-templates/' + id
  const addingItem = location.pathname === templatePath + '/items/new'
  const openNewItem = () => navigate(templatePath + '/items/new')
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
  const [itemEditing, setItemEditing] = useState<TemplateItem>()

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
        setSaved({ ...values, remark: body.remark ?? '' })
        navigate(templatePath, { replace: true })
        onSaved()
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved()
        message.success('添加成功')
        navigate(`/cg-bj-templates/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues) {
    if (saving || !id || !values.servTypeId || !values.servNameId || !values.feeItemId) return
    const body = {
      ...values,
      cgBjTplId: id,
      remark: values.remark?.trim() || null
    }
    setSaving(true)
    try {
      if (itemEditing) {
        await api(`${itemApi}/${itemEditing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else if (addingItem) {
        await api(itemApi, { method: 'POST', body: JSON.stringify(body) })
        message.success('报价明细已保存')
        await loadItems(id).catch((error) => fail(error, '明细已保存，刷新列表失败'))
        navigate(templatePath, { replace: true })
        return
      }
      setItemEditing(undefined)
      message.success('保存成功')
      await loadItems(id)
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
      message.success('删除成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const typeOptions = types.filter((item) => item.isActived && item.servKindId === savedKindId)
  const productOptions = products.filter(
    (item) => item.isActived && item.isBuy && item.servKindId === savedKindId
  )
  const back = () => navigate('/cg-bj-templates')
  const kindName = kinds.find((k) => k.id === savedKindId)?.nameCn ?? savedKindId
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
      <Form.Item
        label="业务类型"
        extra={editingInfo && items.length > 0 ? '已有报价明细，业务类型不可修改' : undefined}
        name="servKindId"
        rules={[{ required: true, message: '请选择业务类型' }]}
      >
        <Select
          disabled={loading || items.length > 0}
          placeholder="请选择业务类型"
          options={kinds.map((item) => ({ value: item.id, label: item.nameCn }))}
          showSearch
          optionFilterProp="label"
        />
      </Form.Item>
      <Form.Item className={create.toggle} label="启用" name="isActived" valuePropName="checked">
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
  if (id && (addingItem || editingInfo)) {
    if (loadFailed || optionsFailed)
      return (
        <Empty className={view.empty} description="报价资料加载失败">
          <Space>
            <Button onClick={() => navigate(templatePath, { replace: true })}>返回模板</Button>
            <Button type="primary" onClick={() => setRetry((n) => n + 1)}>
              重新加载
            </Button>
          </Space>
        </Empty>
      )
    if (!saved || loading) return <Spin className={view.empty} />
    if (addingItem)
      return (
        <BjItemCreatePage
          path={templatePath}
          purchase
          template
          kindName={kindName}
          name={saved.bjName}
          saving={saving}
          onFinish={saveItem}
          typeOptions={typeOptions}
          productOptions={productOptions}
          fees={fees}
        />
      )
  }
  if (!id || editingInfo)
    return (
      <BjCreatePage<InfoValues>
        editing={editingInfo}
        title={editingInfo ? '编辑采购报价模板' : '新增采购报价模板'}
        path={editingInfo ? templatePath : '/cg-bj-templates'}
        purchase
        template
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
      openNewItem={openNewItem}
      setItemEditing={setItemEditing}
      removeItem={removeItem}
      editInfo={() => navigate(templatePath + '/edit')}
    >
      <Modal
        title="编辑报价明细"
        open={itemEditing !== undefined}
        width={720}
        centered
        okButtonProps={{ htmlType: 'submit', form: 'cg-bj-template-item-form' }}
        confirmLoading={saving}
        onCancel={() => {
          if (!saving) setItemEditing(undefined)
        }}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="cg-bj-template-item-form"
          key={itemEditing?.id}
          initialValues={itemEditing}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          colon={false}
          onFinish={(values) => void saveItem(values)}
        >
          <div className={styles.grid}>
            <BjItemFields typeOptions={typeOptions} productOptions={productOptions} fees={fees} />
          </div>
        </Form>
      </Modal>
    </BjEditor>
  )
}
