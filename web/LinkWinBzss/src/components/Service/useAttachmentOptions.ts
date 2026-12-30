import { useEffect, useMemo, useState } from 'react'
import { message } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { useServiceText } from '@/i18n/serviceLanguage'
import { loadAttachmentOptions } from '@/api/Base/Serv5Attn'
import type { ResourceDef } from '@/resources'
import type { AttachmentOption } from '@/types/Base/Serv5Attn'

export function useAttachmentOptions(resource: ResourceDef) {
  const text = useServiceText()
  const { langCode, defaultCode, ui } = useLanguage()
  const [lists, setLists] = useState<Record<string, AttachmentOption[] | undefined>>({})
  const definition = resource.key === 'serv5-attns'
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadAttachmentOptions(definition, signal)
      .then((rows) => {
        if (!signal.aborted) setLists(rows)
      })
      .catch((e: unknown) => {
        if (!signal.aborted)
          message.error(e instanceof Error ? e.message : ui('Message.LoadFailed'))
      })
    return () => controller.abort()
  }, [definition, ui])
  const options = useMemo(
    () => ({
      ...resource,
      fields: resource.fields.map((field) => {
        const rows = lists[field.name]
        if (!rows) return field
        const options = rows.map((row) => {
          const name =
            row.names?.[langCode] || row.names?.[defaultCode] || row.names?.zh || row.displayName
          const code = row.attnType || row.code
          return {
            value: row.id,
            label: [code, name].filter(Boolean).join(' · ') || '#' + row.id,
            ...(row.servKindId ? { servKindId: row.servKindId } : {}),
            disabled: row.isActived === false
          }
        })
        if (field.name !== 'servAttnId')
          options.unshift({ value: 0, label: text('Serv4ItemAttn.General'), disabled: false })
        return { ...field, options }
      })
    }),
    [resource, lists, text, langCode, defaultCode]
  )
  return { resource: options, definitions: lists.servAttnId }
}
