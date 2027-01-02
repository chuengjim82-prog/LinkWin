export function settlementMode(status: number | undefined, rights: readonly string[]) {
  if ((status === 1 || status === 4) && rights.includes('edit')) return 'edit'
  if (status === 2 && rights.includes('approve')) return 'review'
  return 'view'
}
