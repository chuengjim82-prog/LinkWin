import { employeeColumns as base } from '@/components/Organization/employeeColumns'
import type { Directory } from '@/types/Auth/Organization'
import type { OrgText } from '@/components/Organization/model'

export function employeeColumns(data: Directory, scope: Set<number> | null, text: OrgText) {
  return base(data, scope, text)
}
