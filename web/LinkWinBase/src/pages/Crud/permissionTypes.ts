import type { referenceTexts } from '@shared/i18n/reference'

type Text = ReturnType<typeof referenceTexts>['text']

export function featureTypes(text: Text) {
  return [
    { value: 1, label: text('CrudInfo.Menu') },
    { value: 2, label: text('CrudInfo.Page') },
    { value: 3, label: text('CrudInfo.Action') }
  ]
}

export function resourceTypes(text: Text) {
  return [
    { value: 1, label: text('DataInfo.Directory') },
    { value: 2, label: text('DataInfo.Resource') }
  ]
}
