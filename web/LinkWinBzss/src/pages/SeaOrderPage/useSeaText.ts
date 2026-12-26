import useLanguage from '@shared/i18n/useLanguage'
import { actions, labels } from './model'
import type { Field } from './listColumns'

const translations: Partial<Record<Field, [string, string]>> = {
  OrderNo: ['Order no.', 'رقم الطلب'],
  CustomerName: ['Customer', 'العميل'],
  ServTypeName: ['Subtype', 'النوع الفرعي'],
  ServName: ['Service', 'الخدمة'],
  WaybillNo: ['Bill of lading', 'بوليصة الشحن'],
  InvoiceNo: ['Invoice no.', 'رقم الفاتورة'],
  Vessel: ['Vessel', 'السفينة'],
  VoyageNo: ['Voyage', 'الرحلة'],
  ETA: ['ETA', 'الوصول المتوقع'],
  Progress: ['Released / total', 'المفسوح / الإجمالي'],
  SignedCount: ['Signed for', 'تم الاستلام'],
  PendingReturnCount: ['Pending returns', 'بانتظار الإعادة'],
  ReturnedPortCount: ['Port returns', 'المرتجع إلى الميناء'],
  ClosedCount: ['Closed', 'مغلقة'],
  OrderStatus: ['Order status', 'حالة الطلب'],
  OrderStage: ['Order stage', 'مرحلة الطلب'],
  ConsigneeName: ['Consignee', 'المرسل إليه'],
  CustomsPortId: ['Customs port', 'منفذ التخليص'],
  ArrivedAt: ['Actual arrival', 'الوصول الفعلي'],
  DocumentCount: ['Document types', 'أنواع المستندات'],
  DeadlineAt: ['Filing deadline', 'مهلة التقديم'],
  OrderDate: ['Order date', 'تاريخ الطلب'],
  ContainerNo: ['Container no.', 'رقم الحاوية'],
  SizeType: ['Type', 'النوع'],
  ContainerStatus: ['Container status', 'حالة الحاوية'],
  UpdateTime: ['Last updated', 'آخر تحديث'],
  SupplierId: ['Supplier', 'المورّد'],
  PickupDriver: ['Pickup driver', 'سائق الاستلام'],
  PickupPlate: ['Pickup plate', 'لوحة الاستلام'],
  DeliveryDriver: ['Delivery driver', 'سائق التوصيل'],
  DeliveryPlate: ['Delivery plate', 'لوحة التوصيل'],
  DeliveryAddress: ['Delivery address', 'عنوان التوصيل'],
  LastReturnDay: ['Return by', 'آخر موعد للإعادة'],
  SignedTime: ['Signed at', 'وقت الاستلام'],
  ReturnedTime: ['Returned at', 'وقت الإعادة'],
  CloseReason: ['Reason for closing', 'سبب الإغلاق']
}

export default function useSeaText() {
  const language = useLanguage()
  const { base, t } = language
  function tr(code: string, zh: string, en: string, ar: string) {
    return t('Order.Sea', code, base === 'ar' ? ar : base === 'en' ? en : zh)
  }
  function label(key: Field) {
    const translated = translations[key]
    return translated ? tr(key, labels[key], ...translated) : labels[key]
  }
  function actionLabel(action: string) {
    return action === 'returnDocs'
      ? tr('ReturnDocs', actions[action], 'Return for upload', 'إرجاع لرفع المستندات')
      : actions[action]
  }
  return { ...language, tr, label, actionLabel }
}
