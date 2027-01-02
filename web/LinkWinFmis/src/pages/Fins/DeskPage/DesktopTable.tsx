export function columns(history: boolean, allowed: boolean) {
  return [
    ['orderNo', 180],
    ['company', 155],
    ['issueReason', 240],
    ...(!history && allowed ? [['followUp', 90] as const] : []),
    [history ? 'issueNote' : 'lastNote', 260],
    ['handledBy', 135],
    ['handledAt', 180]
  ] as const
}
