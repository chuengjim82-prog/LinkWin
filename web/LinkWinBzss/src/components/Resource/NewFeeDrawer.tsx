import useLanguage from '@shared/i18n/useLanguage'
import { findResource } from '@/resources'
import { CatalogEditor } from './CatalogControls'
import { useFeeItemFields } from './useFeeItemFields'

function feeResource() {
  const definition = findResource('fee-items')
  if (!definition) throw new Error('缺少收支项目')
  return definition
}

const resource = feeResource()

export default function NewFeeDrawer({
  onClose,
  onCreated
}: {
  onClose: () => void
  onCreated: (id: number, name: string, active: boolean) => void
}) {
  const { reference, langCode, defaultCode } = useLanguage()
  const { fields, notice } = useFeeItemFields(resource)
  const page = reference.page(resource.path)
  return (
    <CatalogEditor
      mobileDrawer
      notice={notice}
      resource={{
        ...resource,
        title: page?.title ?? resource.title,
        fields: fields.map((field) => ({
          ...field,
          label: page?.field(field.name, field.label) ?? field.label
        }))
      }}
      editing={null}
      onCancel={onClose}
      onSaved={(id, body, keepAdding) => {
        const names = body.names
        const name =
          names && typeof names === 'object' && !Array.isArray(names)
            ? names[langCode] || names[defaultCode] || names.zh
            : null
        onCreated(id, name || '#' + id, !!body.isActived)
        if (!keepAdding) onClose()
      }}
    />
  )
}
