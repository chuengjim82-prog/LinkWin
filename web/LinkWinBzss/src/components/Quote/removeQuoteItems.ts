import { message } from 'antd'
import type { Dispatch, SetStateAction } from 'react'
import { getLanguage } from '@shared/i18n/useLanguage'
import { getQuoteText } from '@/i18n/useQuoteText'
import type { InlineEdit } from './useInlineEdit'

export default async function removeQuoteItems<T extends { id: number }>(
  input: T | T[],
  editor: InlineEdit<T>,
  remove: (id: number) => Promise<void>,
  setItems: Dispatch<SetStateAction<T[]>>
) {
  const rows = Array.isArray(input) ? input : [input]
  if (!rows.length || editor.batchTask) return
  await editor.deleteRow(rows[0].id, async () => {
    const removeSelected = async () => {
      let done = 0
      try {
        for (const row of rows) {
          await remove(row.id)
          setItems((current) => current.filter((item) => item.id !== row.id))
          done++
        }
        message.success(getLanguage().ui('Message.Deleted'))
        return true
      } catch (error) {
        message.error(
          Array.isArray(input)
            ? getQuoteText('DeleteLinesFailed', { done, left: rows.length - done })
            : error instanceof Error
              ? error.message
              : getQuoteText('DeleteItemFailed')
        )
        return false
      }
    }
    if (Array.isArray(input)) await editor.trackBatch(removeSelected)
    else await removeSelected()
  })
}
