import type { ServiceItem } from '@/types/Base/ServiceCatalog'

export function typeLabel(type: ServiceItem) {
  return `${type.servKindDisplayName} / ${type.displayName}（${type.code}）`
}
