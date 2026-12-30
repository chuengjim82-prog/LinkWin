import type { ServiceItem } from '@/types/Base/ServiceCatalog'

export function typeLabel(type: ServiceItem) {
  if (type.id === 0) return `${type.servKindDisplayName} / ${type.displayName}`
  return `${type.servKindDisplayName} / ${type.displayName}（${type.code}）`
}
