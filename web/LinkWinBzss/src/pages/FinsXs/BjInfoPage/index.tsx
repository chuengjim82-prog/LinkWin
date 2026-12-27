import { columnKeys } from './DesktopTable'
import { primaryKeys } from './MobileCards'
import layoutStyles from './index.module.css'
import BackButton from '@shared/components/BackButton'
import BjServiceFields from '@/components/Quote/BjServiceFields'
import BjInfoDrawer from '@/components/Quote/BjInfoDrawer'
import ItemTable from '@/components/Quote/ItemTable'
import SaveGuard from '@/components/Quote/SaveGuard'
import BjEditor from '@/components/Quote/BjEditor'
import { BjItemSheet } from '@/components/Quote/BjItemFields'
import BjCreatePage from '@/components/Quote/BjCreatePage'
import BjList from '@/components/Quote/BjList'
import { Button, Empty, Form, Input, Select, Space, Spin } from 'antd'
import type { InfoValues } from '@/types/FinsXs/BjInfo'
import { infoApi } from '@/api/FinsXs/BjInfo'
import { useQuoteEditor } from './useQuoteEditor'
import { quoteFeeScope } from '@/components/Quote/useQuoteFees'

export default function BjInfoPage() {
  const path = '/finsxs/bj-info'
  return (
    <BjList
      layout={{ columnKeys, primaryKeys, cardClass: layoutStyles.card }}
      purchase={false}
      template={false}
      infoApi={infoApi}
      path={path}
      editor={QuoteEditor}
    />
  )
}

function quoteFacts({
  text,
  settTypes,
  saved,
  partners,
  templates
}: ReturnType<typeof useQuoteEditor>) {
  const partner = saved?.customerId ? partners.items.get(saved.customerId) : undefined
  const templateRow = templates.find((row) => row.id === saved?.xsBjTplId)
  return (
    saved && (
      <>
        <span>
          {text('Customer')} <b>{partner?.nameCn || saved.customerId}</b>
        </span>
        <span>
          {text('Template')} <b>{templateRow?.bjName || templateRow?.bjCode || saved.xsBjTplId}</b>
        </span>
        <span>
          {text('Billing')}{' '}
          <b>
            {settTypes.find((s) => s.value === saved.settType)?.label ?? saved.settType} ·{' '}
            {saved.currency}
          </b>
        </span>
        <span>
          {text('QuoteDate')}{' '}
          <b>
            <bdi dir="ltr">{saved.quoDate}</bdi>
          </b>
        </span>
        <span>
          {text('Validity')}{' '}
          <b>
            <bdi dir="ltr">{saved.begDate}</bdi> {text('Range')}{' '}
            <bdi dir="ltr">{saved.endDate}</bdi>
          </b>
        </span>
      </>
    )
  )
}
function QuoteEditor(props: Parameters<typeof useQuoteEditor>[0]) {
  const state = useQuoteEditor(props)
  const {
    text,
    ui,
    actionName,
    settTypes,
    navigate,
    id,
    parentPath,
    optionsFailed,
    parentFailed,
    retryParent,
    retryOptions,
    form,
    saved,
    savedKindId,
    loading,
    saving,
    editingInfo,
    kinds,
    partners,
    currencies,
    templates,
    types,
    products,
    fees,
    items,
    itemEditor,
    itemEditing,
    reviewTask,
    inline,
    refreshCode,
    saveInfo,
    submitReview,
    saveItem,
    removeItem,
    blocked
  } = state
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => void navigate(parentPath, { replace: true })}>
              {text('BackQuote')}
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
        label={text('QuoteCode')}
        name="bjCode"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('QuoteCode') })
          }
        ]}
      >
        <Input
          maxLength={50}
          allowClear
          autoComplete="off"
          placeholder={ui('Form.Enter', { name: text('QuoteCode') })}
        />
      </Form.Item>
      <Form.Item
        label={text('QuoteName')}
        name="bjName"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('QuoteName') })
          }
        ]}
      >
        <Input
          maxLength={250}
          allowClear
          placeholder={ui('Form.Enter', { name: text('QuoteName') })}
        />
      </Form.Item>
      <Form.Item
        label={text('CustomerName')}
        name="customerId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Customer') }) }]}
      >
        <Select
          {...partners.props}
          placeholder={ui('Form.SelectNamed', { name: text('Customer') })}
          onChange={(value: number) => refreshCode(value, form.getFieldsValue().servKindId)}
        />
      </Form.Item>
      <Form.Item
        label={text('Settlement')}
        name="settType"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Settlement') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Settlement') })}
          options={settTypes}
        />
      </Form.Item>
      <Form.Item
        label={text('Template')}
        name="xsBjTplId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Template') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Template') })}
          showSearch
          optionFilterProp="label"
          options={templates.map((item) => ({
            disabled: items.length > 0 && item.servKindId !== savedKindId,
            value: item.id,
            label: item.bjName || item.bjCode
          }))}
          onChange={(value) => {
            const template = templates.find((item) => item.id === value)
            if (!template) return
            form.setFieldsValue({
              servKindId: template.servKindId,
              servTypeId: template.servTypeId || undefined,
              servNameId: template.servNameId || null
            })
            refreshCode(form.getFieldsValue().customerId, template.servKindId)
          }}
        />
      </Form.Item>
      <BjServiceFields
        products={products.filter((p) => p.isSale)}
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
        onKindChange={(value) => refreshCode(form.getFieldsValue().customerId, value)}
      />
      <Form.Item
        label={text('Currency')}
        name="currency"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Currency') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Currency') })}
          options={currencies.map((item) => ({
            value: item.code,
            label: item.displayName ? `${item.code} - ${item.displayName}` : item.code
          }))}
        />
      </Form.Item>
      <Form.Item label={ui('Form.Status')} name="statuss">
        <Input disabled />
      </Form.Item>
      <Form.Item name="statusi" hidden>
        <Input />
      </Form.Item>
      <Form.Item
        label={text('QuoteDate')}
        name="quoDate"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('QuoteDate') }) }]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item
        label={ui('Form.StartDate')}
        name="begDate"
        rules={[
          { required: true, message: ui('Form.SelectNamed', { name: ui('Form.StartDate') }) }
        ]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item
        label={ui('Form.EndDate')}
        name="endDate"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: ui('Form.EndDate') }) }]}
      >
        <Input type="date" />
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
        title={actionName(ui('Button.Create'), text('SalesQuote'))}
        path="/finsxs/bj-info"
        id="bj-quotes-info"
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
      title={text('SalesQuote')}
      purchase={false}
      template={false}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
      extra={quoteFacts(state)}
      review={saved?.statusi === 1 ? submitReview : undefined}
      reviewing={!!reviewTask}
      guard={<SaveGuard editor={inline} pending={reviewTask} />}
      switchView={inline.run}
      itemTable={
        <ItemTable
          key={[saved?.servTypeId, saved?.servNameId].join('-')}
          blocked={blocked || saving || !!reviewTask}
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
      saving={saving || !!reviewTask || inline.deletingId != null}
      loadFailed={parentFailed}
      blocked={blocked || saving || !!reviewTask || inline.deletingId != null}
      retry={() => retryParent()}
      back={() => void navigate('/finsxs/bj-info')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => void navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('SalesQuote'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="bj-quotes-info"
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
