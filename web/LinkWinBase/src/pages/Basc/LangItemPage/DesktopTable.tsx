import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import type { LangItem } from '@/types/Basc/LangItem'
import type { Language } from '@/types/Basc/LanguageAdmin'
import MultiLangText from '@shared/components/MultiLangText'
export function useColumns(languages: Language[]): ListColumn<LangItem>[] {
  const { languageName, text } = useLanguageAdmin()
  return [
    { key: 'textCode', title: text('LangItem.Code'), width: 170, render: (t) => t.textCode },
    { key: 'textName', title: text('LangItem.Name'), width: 170, render: (t) => t.textName },
    {
      key: 'defaultVal',
      title: text('LangItem.Original'),
      width: 190,
      render: (t) => <bdi dir="ltr">{t.defaultVal}</bdi>
    },
    ...languages.map((l) => ({
      key: 'lang' + l.id,
      title: languageName(l),
      width: 200,
      render: (t: LangItem) => (
        <MultiLangText
          value={{ [l.langCode]: t.translations[l.id] }}
          language={l.langCode}
          rtl={l.isFromRtl}
          empty={<Tag color="orange">{text('LangItem.Untranslated')}</Tag>}
        />
      )
    })),
    { key: 'sortIndex', title: text('Language.Sort'), width: 80, render: (t) => t.sortIndex }
  ]
}
