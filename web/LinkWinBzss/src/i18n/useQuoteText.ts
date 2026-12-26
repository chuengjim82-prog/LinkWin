import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { formatText, type Parameters } from '@shared/i18n/common'

const texts = {
  TableEdit: ['表格编辑', 'Edit in table', 'تحرير في الجدول'],
  CardView: ['卡片视图', 'Card view', 'عرض البطاقات'],
  CurrencyHint: [
    '选择或输入币种编码',
    'Select or enter a currency code',
    'اختر رمز العملة أو أدخله'
  ],
  ChooseCurrency: ['请选择币种', 'Select a currency', 'اختر العملة'],
  InvalidCurrency: [
    '币种编码无效，请从列表中选择',
    'Invalid currency code. Choose a currency from the list.',
    'رمز العملة غير صالح، اختر عملة من القائمة'
  ],
  NoCurrencies: ['无匹配币种', 'No matching currencies', 'لا توجد عملات مطابقة'],
  SupplierName: ['供应商名称', 'Supplier name', 'اسم المورّد'],
  CustomerName: ['客户名称', 'Customer name', 'اسم العميل'],
  KindLocked: [
    '已有报价明细，业务类型不可修改',
    'The business type is locked because this quote has line items.',
    'لا يمكن تغيير نوع النشاط بعد إضافة بنود.'
  ],
  TypeHint: [
    '请选择业务子类（可选）',
    'Select a subtype (optional)',
    'اختر نوعًا فرعيًا (اختياري)'
  ],
  KindFirst: ['请先选择业务类型', 'Select a business type first', 'اختر نوع النشاط أولًا'],
  NoType: ['未设置业务子类', 'No subtype', 'لم يحدد نوع فرعي'],
  NoProduct: [
    '请编辑报价信息补选产品服务',
    'Edit the quote to select a service.',
    'عدّل العرض لاختيار الخدمة.'
  ],
  Notes: [
    '可选，填写适用范围或补充说明',
    'Optional scope or additional notes',
    'النطاق أو ملاحظات إضافية (اختياري)'
  ],
  Back: ['返回列表', 'Back to list', 'العودة للقائمة'],
  BackTemplate: ['返回模板', 'Back to template', 'العودة للقالب'],
  BackQuote: ['返回报价单', 'Back to quote', 'العودة للعرض'],
  PurchaseQuote: ['采购报价单', 'Purchase quote', 'عرض شراء'],
  SalesQuote: ['销售报价单', 'Sales quote', 'عرض مبيعات'],
  PurchaseTemplate: ['采购报价模板', 'Purchase quote template', 'قالب عرض شراء'],
  SalesTemplate: ['销售报价模板', 'Sales quote template', 'قالب عرض مبيعات'],
  Billing: ['结算', 'Settlement', 'التسوية'],
  EditInfo: ['编辑报价信息', 'Edit quote', 'تعديل العرض'],
  Review: ['提交审核', 'Submit for review', 'إرسال للمراجعة'],
  Lines: ['报价明细', 'Line items', 'بنود العرض'],
  LineCount: ['{count} 项', '{count} items', '{count} بند'],
  AddLine: ['新增报价明细', 'Add line item', 'إضافة بند'],
  EditLine: ['编辑明细', 'Edit line', 'تعديل البند'],
  DeleteLine: ['删除明细', 'Delete line', 'حذف البند'],
  EditDetails: ['编辑报价明细', 'Edit line item', 'تعديل بند العرض'],
  ConfirmRemoval: ['确认删除这条明细？', 'Delete this line item?', 'هل تريد حذف هذا البند؟'],
  Missing: ['该报价明细已不存在', 'This line item no longer exists.', 'هذا البند لم يعد موجودًا.'],
  LoadFailed: ['报价资料加载失败', 'Could not load quote information', 'تعذّر تحميل بيانات العرض'],
  NoLines: ['暂无报价明细', 'No line items', 'لا توجد بنود'],
  LineHint: [
    '添加费用项目和对应的计价区间',
    'Add a fee and its quantity range.',
    'أضف رسومًا ونطاق الكمية المقابل.'
  ],
  First: ['添加第一条明细', 'Add the first line item', 'إضافة أول بند'],
  Unit: ['单位', 'Unit', 'الوحدة'],
  UnitHint: ['例如：票、车、箱', 'Shipment, vehicle or container', 'مثال شحنة أو مركبة أو حاوية'],
  Fee: ['费用项目', 'Fee', 'بند الرسوم'],
  Quantity: ['数量', 'Quantity', 'الكمية'],
  From: ['数量从', 'Min. quantity', 'الكمية من'],
  To: ['数量至', 'Max. quantity', 'الكمية إلى'],
  UnitPrice: ['单价', 'Unit price', 'سعر الوحدة'],
  Money: ['币种', 'Currency', 'العملة'],
  TaxRate: ['税率', 'Tax rate', 'نسبة الضريبة'],
  WithTax: ['含税', 'Tax included', 'شامل الضريبة'],
  WithoutTax: ['未含税', 'Tax excluded', 'غير شامل للضريبة'],
  PaidFor: ['代缴', 'Paid on behalf', 'دفع بالنيابة'],
  NotPaidFor: ['非代缴', 'Direct payment', 'دفع مباشر'],
  Services: ['服务与费用', 'Services and fees', 'الخدمات والرسوم'],
  Pricing: ['计价与税费', 'Pricing and tax', 'الأسعار والضرائب'],
  PriceNote: ['可选，填写计价说明', 'Optional pricing notes', 'ملاحظات التسعير (اختياري)'],
  SelectFees: ['选择费用项目', 'Select fees', 'اختيار بنود الرسوم'],
  Scope: ['当前子类', 'Current subtype', 'النوع الفرعي الحالي'],
  Generic: ['通用', 'General', 'عام'],
  None: ['未指定', 'Unspecified', 'غير محدد'],
  Service: ['基础服务', 'Base services', 'الخدمات الأساسية'],
  InvalidFee: [
    '请先为「{name}」配置有效单位，再添加该费用。',
    'Set a valid unit for {name} before adding this fee.',
    'حدّد وحدة صالحة لبند {name} قبل إضافته.'
  ],
  NoFees: [
    '暂无适用的费用项目，请检查产品服务组成及业务收支项目配置。',
    'No eligible fees. Check the service and fee settings.',
    'لا توجد رسوم متاحة. تحقق من إعدادات الخدمات والرسوم.'
  ],
  ChooseProduct: [
    '请先编辑报价信息，补选产品服务。',
    'Edit the quote to select a service first.',
    'عدّل العرض لاختيار الخدمة أولًا.'
  ],
  Reopen: ['加载失败，重新打开重试', 'Reopen to retry', 'أعد الفتح للمحاولة مجددًا'],
  All: ['全部', 'All', 'الكل'],
  Draft: ['草稿', 'Draft', 'مسودة'],
  Pending: ['待审核', 'Pending review', 'بانتظار المراجعة'],
  Enabled: ['启用', 'Enabled', 'مفعّل'],
  Disabled: ['停用', 'Disabled', 'متوقف'],
  TemplateStatus: ['模板状态', 'Template status', 'حالة القالب'],
  QuoteStatus: ['报价状态', 'Quote status', 'حالة العرض'],
  TemplateCode: ['模板单号', 'Template no.', 'رقم القالب'],
  TemplateName: ['模板名称', 'Template name', 'اسم القالب'],
  QuoteCode: ['报价单号', 'Quote no.', 'رقم العرض'],
  QuoteName: ['报价名称', 'Quote name', 'اسم العرض'],
  Created: ['创建日期', 'Created', 'تاريخ الإنشاء'],
  Creator: ['创建人', 'Created by', 'أنشأه'],
  QuoteDate: ['报价日期', 'Quote date', 'تاريخ العرض'],
  Validity: ['有效期', 'Validity', 'الصلاحية'],
  Range: ['至', 'to', 'إلى'],
  CodeHint: [
    '请输入{name}，多个单号用逗号、空格或换行分隔',
    '{name} — separate numbers with commas, spaces or line breaks',
    '{name}، افصل الأرقام بفاصلة أو مسافة أو سطر جديد'
  ],
  CodeLimit: [
    '{name}去重后最多可查询 {max} 个，当前有 {count} 个',
    '{name} accepts up to {max} distinct numbers. You entered {count}.',
    'الحد الأقصى للحقل {name} هو {max} رقمًا مختلفًا. أدخلت {count}.'
  ],
  Supplier: ['供应商', 'Supplier', 'المورّد'],
  Customer: ['客户', 'Customer', 'العميل'],
  Kind: ['业务类型', 'Business type', 'نوع النشاط'],
  Type: ['业务子类', 'Subtype', 'النوع الفرعي'],
  Product: ['产品服务', 'Service', 'الخدمة'],
  Required: ['待补选', 'Not selected', 'لم يتم الاختيار'],
  Template: ['报价模板', 'Quote template', 'قالب العرض'],
  Settlement: ['结算类型', 'Settlement', 'نوع التسوية'],
  Currency: ['结算币种', 'Currency', 'عملة التسوية'],
  Remark: ['备注', 'Remarks', 'ملاحظات'],
  Details: ['查看明细', 'View details', 'عرض التفاصيل'],
  Loading: ['加载中…', 'Loading…', 'جارٍ التحميل…'],
  NoMatch: ['暂无匹配项', 'No matches', 'لا توجد نتائج مطابقة'],
  Retry: ['加载失败，重试', 'Retry loading', 'إعادة محاولة التحميل'],
  SavePending: ['保存中', 'Saving', 'جارٍ الحفظ'],
  Unsaved: ['未保存的修改', 'Unsaved changes', 'تغييرات غير محفوظة'],
  Ticket: ['票结', 'Per shipment', 'لكل شحنة'],
  Week: ['周结', 'Weekly', 'أسبوعيًا'],
  Month: ['月结', 'Monthly', 'شهريًا'],
  PurchaseTemplates: ['采购报价模板', 'Purchase quote templates', 'قوالب عروض الشراء'],
  SalesTemplates: ['销售报价模板', 'Sales quote templates', 'قوالب عروض المبيعات'],
  PurchaseQuotes: ['采购报价管理', 'Purchase quotes', 'عروض الشراء'],
  SalesQuotes: ['销售报价管理', 'Sales quotes', 'عروض المبيعات']
} as const

function quoteText({ base, t }: ReturnType<typeof useLanguage>) {
  const index = base === 'ar' ? 2 : base === 'en' ? 1 : 0
  return (key: keyof typeof texts, params?: Parameters) =>
    formatText(t('Page.Quote', key, texts[key][index]), params)
}

export default function useQuoteText() {
  return quoteText(useLanguage())
}

export function getQuoteText() {
  return quoteText(getLanguage())
}
