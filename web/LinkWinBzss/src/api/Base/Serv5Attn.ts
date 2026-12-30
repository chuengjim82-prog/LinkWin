import type { AttachmentOption } from '@/types/Base/Serv5Attn'
import { loadAll } from '@/api/Common/LoadAll'

export const attachmentApiRoot = '/bzss/api'

export async function loadAttachmentOptions(definitions: boolean, signal: AbortSignal) {
  const list = (path: string) =>
    loadAll<AttachmentOption>(attachmentApiRoot + '/base/' + path, {}, signal)
  if (definitions) return { servKindId: await list('serv1-kind') }
  const [servAttnId, servTypeId] = await Promise.all([list('serv5-attn'), list('serv2-type')])
  return { servAttnId, servTypeId }
}
