export type Partner = { id: number; code: string; nameCn?: string; displayName?: string }
export type Kind = 'customer' | 'supplier'
export type Page = { items: Partner[]; total: number }
