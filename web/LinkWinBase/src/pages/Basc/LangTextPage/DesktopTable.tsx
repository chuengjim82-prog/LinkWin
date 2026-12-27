import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import type { Language, LangText } from '@/types/Basc/LanguageAdmin'
import MultiLangText from '@shared/components/MultiLangText'
export function useColumns(languages: Language[]): ListColumn<LangText>[] {
  const { languageName, text } = useLanguageAdmin()
  return [
    { key: 'textCode', title: text('LangText.Code'), width: 170, render: (t) => t.textCode },
    { key: 'textName', title: text('LangText.Name'), width: 170, render: (t) => t.textName },
    {
      key: 'defaultVal',
      title: text('LangText.Original'),
      width: 190,
      render: (t) => <bdi dir="ltr">{t.defaultVal}</bdi>
    },
    ...languages.map((l) => ({
      key: 'lang' + l.id,
      title: languageName(l),
      width: 200,
      render: (t: LangText) => (
        <MultiLangText
          value={{ [l.langCode]: t.translations[l.id] }}
          language={l.langCode}
          rtl={l.isFromRtl}
          empty={<Tag color="orange">{text('LangText.Untranslated')}</Tag>}
        />
      )
    })),
    { key: 'sortIndex', title: text('Language.Sort'), width: 80, render: (t) => t.sortIndex }
  ]
}
