import { Alert } from 'antd'
import useSeaText from './useSeaText'

export default function ReturnNotice({ action: a }: { action: string }) {
  const { tr } = useSeaText()
  return (
    <>
      {a === 'rollback' && (
        <Alert
          type="warning"
          title={tr(
            'RollbackInfo',
            '将撤销最近一次状态变更。单柜操作只退该柜，整单申报将一起退回。保留登记值，退回待上网后暂停自动查询。',
            'Undo the last status change for the affected container or the entire declaration. Registration values are retained. Returning to pending MASAR pauses polling.',
            'سيتم التراجع عن آخر تغيير للحاوية المعنية أو البيان بأكمله مع حفظ بيانات التسجيل وإيقاف الاستعلام التلقائي عند العودة إلى انتظار مسار.'
          )}
        />
      )}
      {a === 'returnDocs' && (
        <Alert
          type="info"
          title={tr(
            'ReturnDocsInfo',
            '订单将退回「待确认」，保留已上传的文件和逐项审核结果。补齐资料后可重新提交审核。',
            'The order will return to pending confirmation. Uploaded files and individual reviews will be kept. You can resubmit after updating the documents.',
            'سيعود الطلب إلى حالة انتظار التأكيد مع الاحتفاظ بالملفات المرفوعة ونتائج مراجعتها. يمكن إعادة تقديمه بعد استكمال المستندات.'
          )}
        />
      )}
    </>
  )
}
