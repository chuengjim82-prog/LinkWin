type Localized = { names?: Record<string, string>; displayName?: string }

export type LocationRow = {
  country: Localized & { id: number; code2: string; code3: string }
  city: { id: number; countryId: number; names: Record<string, string> }
}
export type LocationKind = keyof LocationRow
