import { useState } from 'react'
import { Alert, Button } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import Command, { type Edit } from './Command'
import OrderCosts, { useCostOptions } from './OrderCosts'
import type { Detail, Options } from './model'
import useSeaText from './useSeaText'
import css from './Editor.module.css'
import styles from './OrderCosts.module.css'

type Props = {
  d: Detail
  o: Options
  busy: boolean
  productChanged: boolean
  onSaved: () => void
}

export default function EditorCosts({ d, o, busy, productChanged, onSaved }: Props) {
  const { tr } = useSeaText()
  const dictionary = useCostOptions()
  const [edit, setEdit] = useState<Edit>()
  if (productChanged)
    return (
      <Alert
        type="warning"
        showIcon
        title={tr(
          'SaveBeforeCosts',
          '产品服务或业务子类已变更，请先保存修改再办理费用。',
          'Save changes to the service or business subtype before handling fees.',
          'احفظ تغييرات الخدمة أو النوع الفرعي للنشاط قبل معالجة الرسوم.'
        )}
      />
    )
  return (
    <section className={`${css.list} ${styles.editorCosts}`}>
      <OrderCosts
        hint={tr(
          'CostSaveHint',
          '费用操作即时保存。新增货柜请先保存订单，再为该柜录费。',
          'Fee changes are saved immediately. Save new containers before adding their fees.',
          'تُحفظ تغييرات الرسوم فورًا. احفظ الحاويات الجديدة قبل إضافة رسومها.'
        )}
        d={d}
        o={o}
        dictionary={dictionary}
        reviewing
        edit={setEdit}
        add={
          <Button
            type="default"
            icon={<PlusOutlined aria-hidden />}
            disabled={busy || !dictionary.payTypes.length}
            onClick={() => setEdit({ action: 'fee', payTypes: dictionary.payTypes })}
          >
            {tr('NewPayment', '新增付款申请', 'New payment request', 'طلب دفع جديد')}
          </Button>
        }
      />
      {edit && (
        <Command
          edit={edit}
          d={d}
          o={o}
          close={() => setEdit(undefined)}
          saved={() => {
            setEdit(undefined)
            onSaved()
          }}
        />
      )}
    </section>
  )
}
