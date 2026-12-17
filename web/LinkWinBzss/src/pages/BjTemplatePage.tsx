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
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; nameCn: string }
type Serv2Type = { id: number; servKindId: number; nameCn: string; isActived: boolean }
type Serv3Name = Serv2Type & { isSale: boolean }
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
  xsBjTplId: number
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
const infoApi = '/bzss/api/finsxs/bj-tpl-infos'
const itemApi = '/bzss/api/finsxs/bj-tpl-items'
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

export function BjTemplatePage() {
  const path = '/bj-templates'
  return (
    <BjList
      purchase={false}
      template={true}
      infoApi={infoApi}
      path={path}
      editor={TemplateEditor}
    />
  )
}

function TemplateEditor({ onSaved }: { onSaved: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/bj-templates/' + id
  const addingItem = location.pathname === parentPath + '/items/new'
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
  const [itemEditing, setItemEditing] = useState<TemplateItem>()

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
        setSaved({ ...values, remark: body.remark ?? '' })
        navigate(parentPath, { replace: true })
        onSaved()
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved()
        message.success('添加成功')
        navigate(`/bj-templates/${created}`, { replace: true })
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
      xsBjTplId: id,
      remark: values.remark?.trim() || null
    }
    setSaving(true)
    try {
      if (itemEditing) {
        await api(`${itemApi}/${itemEditing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else if (addingItem) {
        await api(itemApi, { method: 'POST', body: JSON.stringify(body) })
        navigate(parentPath, { replace: true })
      }
      setItemEditing(undefined)
      message.success('保存成功')
      await loadItems(id).catch((error) => fail(error, '明细已保存，刷新列表失败'))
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
    (item) => item.isActived && item.isSale && item.servKindId === savedKindId
  )
  const blocked = loading || parentFailed || !savedKindId
  const openItem = () => navigate(parentPath + '/items/new')
  if (id && (addingItem || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description="报价资料加载失败">
          <Space>
            <Button onClick={() => navigate(parentPath, { replace: true })}>返回模板</Button>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) setRetry((n) => n + 1)
                if (optionsFailed) setOptionsRetry((n) => n + 1)
              }}
            >
              重新加载
            </Button>
          </Space>
        </Empty>
      )
    if (loading || !saved || (addingItem && !savedKindId)) return <Spin />
    if (addingItem)
      return (
        <BjItemCreatePage
          path={parentPath}
          purchase={false}
          template={true}
          kindName={kinds.find((k) => k.id === savedKindId)?.nameCn ?? savedKindId}
          name={saved?.bjName ?? ''}
          saving={saving}
          onFinish={saveItem}
          typeOptions={typeOptions}
          productOptions={productOptions}
          fees={fees}
        />
      )
  }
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
          rows={3}
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder="可选，填写适用范围或补充说明"
        />
      </Form.Item>
    </>
  )
  if (!id || editingInfo)
    return (
      <BjCreatePage<InfoValues>
        editing={editingInfo}
        title={editingInfo ? '编辑销售报价模板' : '新增销售报价模板'}
        path={editingInfo ? parentPath : '/bj-templates'}
        id="bj-templates-info"
        initialValues={saved}
        template
        form={form}
        saving={saving}
        onFinish={saveInfo}
      >
        {infoFields}
      </BjCreatePage>
    )

  return (
    <BjEditor
      title="销售报价模板"
      purchase={false}
      template={true}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.nameCn ?? savedKindId}

      items={items}
      products={products}
      types={types}
      fees={fees}
      loading={loading}
      saving={saving}
      loadFailed={parentFailed}
      blocked={blocked || saving}
      retry={() => setRetry((n) => n + 1)}
      back={() => navigate('/bj-templates')}
      openNewItem={openItem}
      setItemEditing={setItemEditing}
      removeItem={removeItem}
      editInfo={() => navigate(parentPath + '/edit')}
    >
      <Modal
        title="编辑报价明细"
        open={itemEditing !== undefined}
        width={720}
        centered
        okButtonProps={{ htmlType: 'submit', form: 'bj-template-item-form' }}
        confirmLoading={saving}
        onCancel={() => {
          if (!saving) setItemEditing(undefined)
        }}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="bj-template-item-form"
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
