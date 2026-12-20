type CompanyNames = { nameCn?: unknown; nameEn?: unknown; nameLc?: unknown }

export function partnerNames(row: CompanyNames, language: string) {
  const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const cn = clean(row.nameCn)
  const en = clean(row.nameEn)
  const local = clean(row.nameLc)
  // 本地名没有语言标记，仅在包含阿拉伯文字母时作为阿语首选，保留其余登记名称。
  const arabic = Array.from(local).some(
    (char) => /\p{Script=Arabic}/u.test(char) && /\p{Letter}/u.test(char)
  )
  const ordered =
    language === 'zh'
      ? [cn, en, local]
      : language === 'ar'
        ? arabic
          ? [local, en, cn]
          : [en, cn, local]
        : [en, local, cn]
  return [...new Set(ordered.filter(Boolean))]
}
