export const bucketKindOptions = [
  { value: 'Local', label: '本地' },
  { value: 'Aliyun', label: '阿里云' },
  { value: 'Tencent', label: '腾讯云' }
] as const

export type BucketKind = (typeof bucketKindOptions)[number]['value']

export function bucketKindLabel(kind?: string) {
  return bucketKindOptions.find((item) => item.value === kind)?.label ?? kind ?? ''
}

export function formatUtcLocal(value?: string) {
  if (!value) return ''
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
  const date = new Date(hasZone ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('zh-CN')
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
