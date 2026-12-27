import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { useServiceText, type ServiceText } from '@/i18n/serviceLanguage'
import BackButton from '@shared/components/BackButton'
import useLanguage from '@shared/i18n/useLanguage'
import EditorDrawer from '@shared/components/EditorDrawer'
import { Fragment, useState } from 'react'
import { Button, Modal, Tag, Empty, Input } from 'antd'
import {
  AppstoreOutlined,
  ToolOutlined,
  BranchesOutlined,
  QuestionCircleFilled,
  PlusOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { serv2Types, serv3Names, serv4Items } from '@/resources'
import guide from '@/components/Service/ServicesPage.module.css'
import { type Catalog } from './catalog'

export function Controls({
  onBack,
  title,
  disabled,
  searching = false,
  draft,
  setDraft,
  search,
  create
}: {
  onBack?: () => void
  title: string
  disabled: boolean
  searching?: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create: () => void
}) {
  const { ui, actionName } = useLanguage()
  const text = useServiceText()
  const auto = useAutoSearch(() => search(draft.trim()))
  const can = useFunctionAccess()
  const addButton = can('create') && (
    <Button
      type="primary"
      data-action="create"
      disabled={disabled || searching}
      icon={<PlusOutlined />}
      onClick={create}
      aria-label={actionName(ui('Button.Create'), title)}
    >
      {ui('Button.Create')}
    </Button>
  )
  return (
    <>
      {onBack && (
        <div className={guide.heading}>
          <BackButton aria-label={text('Serv1Kind.Back')} onClick={onBack}>
            {ui('Button.Back')}
          </BackButton>
          <h2>{title}</h2>
          {addButton}
        </div>
      )}
      <form
        className={guide.search}
        onSubmit={(event) => {
          event.preventDefault()
          auto.cancel()
          if (!disabled) search(draft.trim())
        }}
      >
        <Input
          allowClear
          value={draft}
          {...auto.composition}
          onChange={(event) => {
            setDraft(event.target.value)
            auto.schedule(event.target.value)
          }}
          placeholder={onBack ? ui('Form.KindSearch') : ui('Button.KeywordPlaceholder')}
          aria-label={ui('Form.KeywordNamed', { name: title })}
          disabled={disabled}
        />
        <Button
          htmlType="submit"
          disabled={disabled}
          aria-label={actionName(ui('Button.Search'), title)}
          title={ui('Button.Search')}
          icon={<SearchOutlined />}
        />
        {!onBack && addButton}
      </form>
    </>
  )
}

export const icons = {
  Serv3Name: <AppstoreOutlined />,
  Serv4Item: <ToolOutlined />,
  Serv2Type: <BranchesOutlined />
}
function getGuides(text: ServiceText) {
  return {
    [serv3Names.path]: {
      intro: text('Serv3Name.Guide1'),
      example: text('Serv3Name.Guide2'),
      details: [
        [text('Serv3Name.Guide3'), text('Serv3Name.Guide4')],
        [text('Serv3Name.Guide5'), text('Serv3Name.Guide6')]
      ],
      explanation: text('Serv3Name.Guide7'),
      heading: text('Serv3Name.Guide8'),
      steps: [
        text('Serv3Name.Guide9'),
        text('Serv3Name.Guide10'),
        text('Serv3Name.Guide11'),
        text('Serv3Name.Guide12')
      ],
      note: text('Serv3Name.Guide13')
    },
    [serv4Items.path]: {
      intro: text('Serv4Item.Guide1'),
      example: text('Serv4Item.Guide2'),
      details: [
        [text('Serv4Item.Guide3'), text('Serv4Item.Guide4')],
        [text('Serv4Item.Guide5'), text('Serv4Item.Guide6')],
        [text('Serv4Item.Guide7'), text('Serv4Item.Guide8')]
      ],
      explanation: text('Serv4Item.Guide9'),
      heading: text('Serv4Item.Guide10'),
      steps: [text('Serv4Item.Guide11'), text('Serv4Item.Guide12'), text('Serv4Item.Guide13')],
      note: text('Serv4Item.Guide14')
    },
    [serv2Types.path]: {
      intro: text('Serv2Type.Guide1'),
      example: text('Serv2Type.Guide2'),
      details: [
        [text('Serv2Type.Guide3'), text('Serv2Type.Guide4')],
        [text('Serv2Type.Guide5'), text('Serv2Type.Guide6')],
        [text('Serv2Type.Guide7'), text('Serv2Type.Guide8')]
      ],
      explanation: text('Serv2Type.Guide9'),
      heading: text('Serv2Type.Guide10'),
      steps: [text('Serv2Type.Guide11'), text('Serv2Type.Guide12'), text('Serv2Type.Guide13')],
      note: text('Serv2Type.Guide14')
    }
  }
}
export function ServiceGuide({ resource }: { resource: Catalog }) {
  const text = useServiceText()
  const content = getGuides(text)[resource.path]
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className={guide.hint}>
        <Button
          size="small"
          type="link"
          icon={<QuestionCircleFilled className={guide.actionIcon} aria-hidden="true" />}
          onClick={() => setOpen(true)}
        >
          {text(`${resource.area}.Guide`)}
        </Button>
      </span>
      <Modal
        title={text(`${resource.area}.GuideTitle`, { name: resource.title })}
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={540}
      >
        <div className={guide.body}>
          <p>{content.intro}</p>
          <section className={guide.example}>
            <h3>{content.example}</h3>
            <dl>
              {content.details.map(([label, value]) => (
                <Fragment key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </Fragment>
              ))}
            </dl>
            <p>{content.explanation}</p>
          </section>
          <h3>{content.heading}</h3>
          <ol>
            {content.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className={guide.note}>{content.note}</p>
        </div>
      </Modal>
    </>
  )
}

export function Unavailable({ back }: { back: () => void }) {
  const text = useServiceText()
  return (
    <EditorDrawer title={text('Serv3Name.Unavailable')} onCancel={back}>
      <Empty description={text('Serv3Name.Return')} />
    </EditorDrawer>
  )
}

export function ServiceStatus({ active }: { active: boolean }) {
  const text = useServiceText()
  return (
    <Tag color={active ? 'success' : 'default'} variant="filled">
      {text(active ? 'Serv1Kind.isActived' : 'Serv4Item.Disabled')}
    </Tag>
  )
}
