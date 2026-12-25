const bucketKinds = ['Local', 'Aliyun', 'Tencent'] as const
export type BucketKind = (typeof bucketKinds)[number]
export function bucketKindOptions(text: (key: `Bucket.${BucketKind}`) => string) {
  return bucketKinds.map((value) => ({ value, label: text(`Bucket.${value}`) }))
}

export function formatUtcLocal(value: string | undefined, locale = 'zh-CN') {
  if (!value) return ''
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
  const date = new Date(hasZone ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(locale)
}

export function formatSize(size?: number) {
  if (size == null) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

export function textBytes(value: string) {
  let size = 0
  for (const char of value.trim()) size += char.charCodeAt(0) <= 0x7f ? 1 : 2
  return size
}
