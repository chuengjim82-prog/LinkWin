import { columnKeys } from './DesktopTable'
import { primaryKeys } from './MobileCards'
import layoutStyles from './index.module.css'
import BackButton from '@shared/components/BackButton'
import BjServiceFields from '@/components/Quote/BjServiceFields'
import BjInfoDrawer from '@/components/Quote/BjInfoDrawer'
import { canUseTemplate, infoApi, saveQuoteRow } from '@/api/FinsCg/BjInfo'
import type { PurchaseQuote as Quote, QuoteInfoValues as InfoValues } from '@/types/FinsCg/BjInfo'
import { currencyOption } from '@/components/Quote/quoteOptions'
import QuoteTable from '@/components/Quote/QuoteTable'
import ItemTable from '@/components/Quote/ItemTable'
import OptionsRetry from '@/components/Quote/OptionsRetry'
import SaveGuard from '@/components/Quote/SaveGuard'
import BjEditor from '@/components/Quote/BjEditor'
import { BjItemSheet } from '@/components/Quote/BjItemFields'
import BjCreatePage from '@/components/Quote/BjCreatePage'
import BjList from '@/components/Quote/BjList'
import { Button, Empty, Form, Input, Select, Space, Spin } from 'antd'
import { dateText, useQuoteEditor } from './useQuoteEditor'
import { quoteFeeScope } from '@/components/Quote/useQuoteFees'

export default function BjInfoPage() {
  const path = '/finscg/bj-info'
  return (
    <BjList<Quote>
      layout={{ columnKeys, primaryKeys, cardClass: layoutStyles.card }}
      inline={{ Table: QuoteTable, save: saveQuoteRow }}
      purchase={true}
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
  const partner = saved?.supplierId ? partners.items.get(saved.supplierId) : undefined
  const templateRow = templates.find((row) => row.id === saved?.cgBjTplId)
  return (
    saved && (
      <>
        <span>
          {text('Supplier')} <b>{partner?.nameCn || saved.supplierId}</b>
        </span>
        <span>
          {text('Template')} <b>{templateRow?.bjName || templateRow?.bjCode || saved.cgBjTplId}</b>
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
            <bdi dir="ltr">{dateText(saved.quoDate)}</bdi>
          </b>
        </span>
        <span>
          {text('Validity')}{' '}
          <b>
            <bdi dir="ltr">{dateText(saved.begDate)}</bdi> {text('Range')}{' '}
            <bdi dir="ltr">{dateText(saved.endDate)}</bdi>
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
    form,
    saved,
    savedKindId,
    loading,
    saving,
    formSave,
    reviewTask,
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
    inline,
    retryParent,
    retryOptions,
    refreshCode,
    saveInfo,
    submitReview,
    saveItem,
    removeItem,
    blocked
  } = state
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed)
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
  // 基础资料晚到或失败时，原表单继续挂载，只重新请求选项。
  const optionsNotice = optionsFailed && <OptionsRetry onRetry={retryOptions} />
  const infoFields = (
    <>
      {optionsNotice}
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
        label={text('SupplierName')}
        name="supplierId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Supplier') }) }]}
      >
        <Select<number>
          {...partners.props}
          placeholder={ui('Form.SelectNamed', { name: text('Supplier') })}
          onChange={(value) => refreshCode(value, form.getFieldsValue().servKindId)}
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
        name="cgBjTplId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Template') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Template') })}
          showSearch
          optionFilterProp="label"
          options={templates.map((item) => ({
            disabled: !canUseTemplate(item, items.length > 0 ? savedKindId : undefined),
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
            refreshCode(form.getFieldsValue().supplierId, template.servKindId)
          }}
        />
      </Form.Item>
      <BjServiceFields
        products={products.filter((p) => p.isBuy)}
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
        onKindChange={(value) => refreshCode(form.getFieldsValue().supplierId, value)}
      />
      <Form.Item
        label={text('Currency')}
        name="currency"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Currency') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Currency') })}
          options={currencies.map(currencyOption)}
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
      <>
        <SaveGuard editor={inline} form={formSave} />
        <BjCreatePage<InfoValues>
          twoColumn
          title={actionName(ui('Button.Create'), text('PurchaseQuote'))}
          path="/finscg/bj-info"
          id="cg-bj-quotes-info"
          initialValues={saved}
          form={form}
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
      title={text('PurchaseQuote')}
      purchase={true}
      template={false}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
      extra={quoteFacts(state)}
      review={saved?.statusi === 1 ? submitReview : undefined}
      reviewing={!!reviewTask}
      guard={<SaveGuard editor={inline} form={formSave} pending={reviewTask} />}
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
      retry={retryParent}
      back={() => void navigate('/finscg/bj-info')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => void navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('PurchaseQuote'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="cg-bj-quotes-info"
          form={form}
          initialValues={
            saved && {
              ...saved,
              quoDate: dateText(saved.quoDate),
              begDate: dateText(saved.begDate),
              endDate: dateText(saved.endDate)
            }
          }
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
            kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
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
