import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useMemo, useState } from 'react'
import { crudRelationNames, loadCrudRelationOptions, type CrudRelationKind } from './crudRelation'

export function useCrudRelationOptions(kind: CrudRelationKind, active: boolean, version?: object) {
  const { reference, ui } = useLanguage()
  const text = kind === 'dataInfoId' ? reference.text : undefined
  const [retry, setRetry] = useState(0)
  const request = useMemo(
    () => ({ kind, active, version, retry, text, reference }),
    [kind, active, version, retry, text, reference]
  )
  const [result, setResult] = useState<{
    request: object
    options: Awaited<ReturnType<typeof loadCrudRelationOptions>>
    failed: boolean
  }>()
  const current = result?.request === request ? result : undefined
  const loading = active && !current
  useEffect(() => {
    if (!request.active) return
    let cancelled = false
    loadCrudRelationOptions(request.kind, request.text)
      .then((options) => {
        if (!cancelled) setResult({ request, options, failed: false })
      })
      .catch(() => {
        if (!cancelled) setResult({ request, options: [], failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [request])
  const options = current?.options ?? []
  const optionsById = useMemo(
    () => new Map(current?.options.map((item) => [item.id, item])),
    [current]
  )
  const name = reference.text(crudRelationNames[kind])
  return {
    options,
    loading,
    failed: current?.failed ?? false,
    retry: () => setRetry((count) => count + 1),
    label: (id: number | null | undefined, format: 'name' | 'title' = 'title') => {
      if (id == null) return ''
      const option = optionsById.get(id)
      if (text && format === 'name') {
        if (option) return option.name || text('CrudInfo.ResourceUnnamed')
        if (loading) return text('AppsMenu.Loading')
        return text(current?.failed ? 'CrudInfo.ResourceFailed' : 'AppsMenu.Missing')
      }
      if (option) return option.title
      if (text)
        return text(
          loading
            ? 'CrudInfo.ResourceLoading'
            : current?.failed
              ? 'CrudInfo.ResourceError'
              : 'CrudInfo.ResourceGone',
          { id }
        )
      return ui(
        loading ? 'Form.LinkLoading' : current?.failed ? 'Form.LinkFailed' : 'Form.LinkGone',
        { name, id }
      )
    }
  }
}
