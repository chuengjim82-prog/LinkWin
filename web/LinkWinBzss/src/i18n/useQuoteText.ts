import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { formatText, type Parameters } from '@shared/i18n/common'

const texts = {
  AutoLeave: [
    '修改尚未保存，请重试或放弃修改后再离开',
    'Changes are unsaved. Retry or discard before leaving.',
    'لم تُحفظ التغييرات. أعد المحاولة أو تجاهل التغييرات قبل المغادرة.'
  ],
  AutoSaved: ['已自动保存', 'Auto-saved', 'تم الحفظ تلقائيًا'],
  AutoRetry: ['保存失败，点击重试', 'Save failed. Retry', 'فشل الحفظ، أعد المحاولة'],
  AutoOffline: ['等待网络恢复', 'Waiting for connection', 'بانتظار الاتصال'],
  AutoDirty: ['未保存', 'Unsaved', 'لم يتم الحفظ'],
  AutoUndo: ['撤销', 'Undo', 'تراجع'],
  AutoUndone: ['已撤销', 'Undone', 'تم التراجع'],
  AutoSaving: ['保存中…', 'Saving…', 'جارٍ الحفظ…'],
  InvalidPartner: [
    '客户或供应商数据异常，请重新加载',
    'Invalid customer or supplier data. Please reload.',
    'بيانات العميل أو المورد غير صالحة. يرجى إعادة التحميل.'
  ],
  PartnerLoadFailed: [
    '客户或供应商名称加载失败',
    'Could not load customer or supplier names',
    'تعذّر تحميل أسماء العملاء أو الموردين'
  ],
  ReferencesFailed: [
    '基础资料加载失败',
    'Could not load reference data',
    'تعذّر تحميل البيانات الأساسية'
  ],
  NoPurchaseQuote: ['采购报价单不存在', 'Purchase quote not found', 'عرض الشراء غير موجود'],
  NoSalesQuote: ['销售报价单不存在', 'Sales quote not found', 'عرض البيع غير موجود'],
  NoPurchaseTemplate: [
    '采购报价模板不存在',
    'Purchase template not found',
    'قالب الشراء غير موجود'
  ],
  NoSalesTemplate: ['销售报价模板不存在', 'Sales template not found', 'قالب البيع غير موجود'],
  ReadPurchase: [
    '加载采购报价单失败',
    'Could not load the purchase quote',
    'تعذّر تحميل عرض الشراء'
  ],
  ReadPurchaseTemplate: [
    '加载采购报价模板失败',
    'Could not load the purchase template',
    'تعذّر تحميل قالب الشراء'
  ],
  ReadQuote: ['加载报价单失败', 'Could not load the quote', 'تعذّر تحميل العرض'],
  ReadTemplate: ['加载报价模板失败', 'Could not load the template', 'تعذّر تحميل القالب'],
  PurchaseRequired: [
    '请完整填写供应商、报价模板和业务类型',
    'Select a supplier, quote template and business type',
    'اختر المورّد وقالب العرض ونوع النشاط'
  ],
  SalesRequired: [
    '请完整填写客户、报价模板和业务类型',
    'Select a customer, quote template and business type',
    'اختر العميل وقالب العرض ونوع النشاط'
  ],
  KindRequired: ['请选择业务类型', 'Select a business type', 'اختر نوع النشاط'],
  SaveBeforeReview: [
    '请先补全报价资料并保存，再提交审核',
    'Complete and save the quote before submitting it for review',
    'أكمل العرض واحفظه قبل إرساله للمراجعة'
  ],
  SubmitFailed: ['提交审核失败', 'Could not submit for review', 'تعذّر الإرسال للمراجعة'],
  RefreshLines: [
    '明细已提交，但同步失败，请重新加载单据',
    'Items saved. Reload the document to see the changes.',
    'حُفظت البنود. أعد تحميل المستند لعرض التغييرات.'
  ],
  SaveItemFailed: ['保存明细失败', 'Could not save the item', 'تعذّر حفظ البند'],
  DeleteItemFailed: ['删除明细失败', 'Could not delete the item', 'تعذّر حذف البند'],
  InlineUnsupported: [
    '当前列表不支持行内编辑',
    'Inline editing is unavailable for this list',
    'التعديل المباشر غير متاح في هذه القائمة'
  ],
  SavedReload: [
    '修改已保存，列表同步失败，请重新查询',
    'Changes saved. Run the search again to refresh the list.',
    'حُفظت التغييرات. أعد البحث لتحديث القائمة.'
  ],
  ListReload: [
    '列表同步失败，请重新查询',
    'Could not refresh the list. Search again.',
    'تعذّر تحديث القائمة. أعد البحث.'
  ],
  CurrencyList: ['展开币种列表', 'Show currencies', 'عرض العملات'],
  KeepInputs: [
    '基础资料加载失败，已保留填写内容',
    'Could not load reference data. Your entries have been kept.',
    'تعذّر تحميل البيانات الأساسية. تم الاحتفاظ بمدخلاتك.'
  ],
  CheckInput: ['请检查输入', 'Check your input', 'تحقق من المدخلات'],
  SelectService: ['请选择产品服务后保存', 'Select a service before saving', 'اختر خدمة قبل الحفظ'],
  LoadFeesFailed: [
    '加载收支项目失败',
    'Could not load income and expense items',
    'تعذّر تحميل بنود الإيرادات والمصروفات'
  ],
  CheckItemsFailed: [
    '检查报价明细失败',
    'Could not check quote items',
    'تعذّر التحقق من بنود العرض'
  ],
  InvalidQuote: [
    '报价单数据不完整，请放弃修改后重新查询',
    'Incomplete quote. Discard changes and search again.',
    'العرض غير مكتمل. تجاهل التعديلات وأعد البحث.'
  ],
  InvalidItemId: [
    '报价明细编号或所属单据异常，请重新加载',
    'Invalid item or parent document. Reload the quote.',
    'معرّف البند أو المستند غير صالح. أعد تحميل العرض.'
  ],
  InvalidCount: [
    '无法确认报价明细数量',
    'Could not verify the item count',
    'تعذّر التحقق من عدد البنود'
  ],
  InvalidItems: [
    '报价明细数据不完整，请放弃修改后重新打开单据',
    'Incomplete items. Discard changes and reopen the quote.',
    'بيانات البنود غير مكتملة. تجاهل التعديلات وأعد فتح العرض.'
  ],
  ServiceRequired: ['请选择产品服务', 'Select a service', 'اختر خدمة'],
  InvalidTemplate: [
    '模板数据不完整，请放弃修改后重新查询',
    'Incomplete template. Discard changes and search again.',
    'القالب غير مكتمل. تجاهل التعديلات وأعد البحث.'
  ],
  InvalidList: [
    '{name}列表格式不正确',
    'Invalid list format for {name}',
    'تنسيق قائمة {name} غير صالح'
  ],
  ReadList: ['加载{name}失败', 'Could not load {name}', 'تعذّر تحميل {name}'],
  MaxChars: [
    '{name}不能超过 {max} 个字符',
    '{name} must be at most {max} characters',
    'الحد الأقصى لحقل {name} هو {max} حرفًا'
  ],
  IntegerRequired: [
    '{name}应为有效整数',
    'Enter a valid integer for {name}',
    'أدخل عددًا صحيحًا في حقل {name}'
  ],
  DecimalRequired: [
    '{name}应为数字，最多三位小数',
    'Enter a number with up to three decimal places for {name}',
    'أدخل رقمًا بثلاث منازل عشرية كحد أقصى في حقل {name}'
  ],
  InvalidPrecision: [
    '{name}超出可保存的精度，请检查数值',
    'Check the precision of {name}',
    'تحقق من دقة قيمة {name}'
  ],
  SwitchOn: ['开', 'On', 'تشغيل'],
  SwitchOff: ['关', 'Off', 'إيقاف'],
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
  EditNote: ['编辑备注', 'Edit remarks', 'تعديل الملاحظات'],
  EditRoutes: ['编辑路线价', 'Edit route prices', 'تعديل أسعار المسارات'],
  Routes: ['{count} 条', '{count} rates', '{count} أسعار'],
  Route: ['派送路线', 'Delivery route', 'مسار التوصيل'],
  Station: ['派送站点', 'Delivery stop', 'محطة التوصيل'],
  WholeRoute: ['整条路线', 'Entire route', 'المسار بالكامل'],
  RouteHint: [
    '不选站点时，价格适用于整条路线。',
    'Leave the stop blank to price the entire route.',
    'اترك المحطة فارغة لتسعير المسار بالكامل.'
  ],
  AddRoute: ['添加路线价', 'Add route price', 'إضافة سعر مسار'],
  EditRoute: ['编辑路线', 'Edit route price', 'تعديل سعر المسار'],
  RemoveRoute: ['删除路线价', 'Remove route price', 'حذف سعر المسار'],
  InvalidRoute: [
    '请选择有效的派送路线和关联站点，并填写单价',
    'Select a valid route and optional linked stop, then enter a price.',
    'اختر مسارًا صالحًا ومحطة مرتبطة اختياريًا وأدخل السعر.'
  ],
  DuplicateRoute: [
    '同一路线和站点不能重复计价',
    'Each route and stop combination must be unique.',
    'لا يمكن تكرار السعر لنفس المسار والمحطة.'
  ],
  BatchRoute: [
    '收费方式将改为计价。以下路线价将替换所选明细的原价格。',
    'These route prices replace all pricing on the selected items.',
    'ستحل أسعار المسارات هذه محل أسعار البنود المحددة.'
  ],
  EditTiers: ['编辑阶梯价', 'Edit tiered prices', 'تعديل أسعار الشرائح'],
  EditLine: ['编辑明细', 'Edit line', 'تعديل البند'],
  DeleteLine: ['删除明细', 'Delete line', 'حذف البند'],
  EditDetails: ['编辑报价明细', 'Edit line item', 'تعديل بند العرض'],
  DeleteLines: ['批量删除明细', 'Delete selected', 'حذف البنود المحددة'],
  ConfirmDeleteLines: [
    '确认删除选中的 {count} 条报价明细？',
    'Delete the {count} selected items?',
    'هل تريد حذف البنود المحددة وعددها {count}؟'
  ],
  DeleteLinesFailed: [
    '已删除 {done} 条，剩余 {left} 条仍已勾选，请重试。',
    'Deleted {done}. The remaining {left} items are still selected for retry.',
    'تم حذف {done}. ما زال {left} من البنود محددًا لإعادة المحاولة.'
  ],
  ConfirmRemoval: ['确认删除这条明细？', 'Delete this line item?', 'هل تريد حذف هذا البند؟'],
  Missing: ['该报价明细已不存在', 'This line item no longer exists.', 'هذا البند لم يعد موجودًا.'],
  LoadFailed: ['报价资料加载失败', 'Could not load quote information', 'تعذّر تحميل بيانات العرض'],
  NoLines: ['暂无报价明细', 'No line items', 'لا توجد بنود'],
  LineHint: [
    '添加收支项目和对应的计价区间',
    'Add an income and expense item and its quantity range.',
    'أضف بند إيرادات ومصروفات ونطاق الكمية المقابل.'
  ],
  First: ['添加第一条明细', 'Add the first line item', 'إضافة أول بند'],
  Unit: ['单位', 'Unit', 'الوحدة'],
  UnitHint: ['例如：票、车、箱', 'Shipment, vehicle or container', 'مثال شحنة أو مركبة أو حاوية'],
  Fee: ['收支项目', 'Income and expense item', 'بند الإيرادات والمصروفات'],
  SelectLines: ['全选报价明细', 'Select all items', 'تحديد جميع البنود'],
  SelectLine: ['选择明细 {id}', 'Select item {id}', 'تحديد البند {id}'],
  PickLines: ['请先勾选报价明细', 'Select items first', 'حدد البنود أولاً'],
  BatchTitle: ['批量修改{field}', 'Bulk edit · {field}', 'تعديل جماعي · {field}'],
  BatchCount: ['已选 {count} 项', '{count} selected', 'تم اختيار {count}'],
  BatchActual: [
    '实报会将计价方式改为实报，单价归零并清除阶梯价和路线价。',
    'Actual cost resets the price to zero and clears all tiers and route prices.',
    'التكلفة الفعلية تصفّر السعر وتحذف الشرائح وأسعار المسارات.'
  ],
  BatchCharge: [
    '实报项将改为固定价，其他项保留原计价方式和价格。',
    'Actual-cost items switch to fixed price. Other prices stay unchanged.',
    'تتحول بنود التكلفة الفعلية إلى سعر ثابت وتبقى الأسعار الأخرى كما هي.'
  ],
  BatchFixed: [
    '收费方式将改为计价。保留原固定价，其他项单价归零并清除阶梯价和路线价。',
    'Switches to priced billing. Existing fixed prices stay, other prices reset to zero and tiers and route prices are cleared.',
    'يتحول الاحتساب إلى التسعير. تبقى الأسعار الثابتة وتصفّر الأسعار الأخرى وتحذف الشرائح وأسعار المسارات.'
  ],
  BatchTier: [
    '收费方式将改为计价。以下阶梯将替换所选项的原价格（含路线价）。',
    'Switches to priced billing. These tiers replace existing prices, tiers and route prices on all selected items.',
    'يتحول الاحتساب إلى التسعير وتحل هذه الشرائح محل الأسعار والشرائح وأسعار المسارات لجميع البنود المحددة.'
  ],
  BatchError: [
    '明细 {id} 保存失败，已保留未保存的选择，请重试。',
    'Item {id} failed. Unsaved items remain selected for retry.',
    'تعذر حفظ البند {id}. لا تزال البنود غير المحفوظة محددة لإعادة المحاولة.'
  ],
  RecMethod: ['收费方式', 'Charging method', 'طريقة احتساب الرسوم'],
  PriceMode: ['计价方式', 'Pricing method', 'طريقة التسعير'],
  TierIndex: ['序号', 'No.', 'الرقم'],
  EditTier: ['编辑阶梯', 'Edit tier', 'تعديل الشريحة'],
  AddTier: ['添加阶梯', 'Add tier', 'إضافة شريحة'],
  RemoveTier: ['删除阶梯', 'Remove tier', 'حذف الشريحة'],
  TierHint: [
    '数量含起止值，下一档从上一档的结束数量加 1 开始。',
    'Both bounds are inclusive. Each tier starts one unit after the previous one ends.',
    'يشمل النطاق الطرفين، وتبدأ كل شريحة بعد نهاية السابقة بوحدة واحدة.'
  ],
  InvalidTier: [
    '请填写连续且不重叠的数量区间',
    'Enter consecutive, non-overlapping quantity ranges',
    'أدخل نطاقات متتالية غير متداخلة'
  ],
  Tiers: ['{count} 档', '{count} tiers', '{count} شرائح'],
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
  SelectFees: [
    '选择收支项目',
    'Select income and expense items',
    'اختيار بنود الإيرادات والمصروفات'
  ],
  Scope: ['当前子类', 'Current subtype', 'النوع الفرعي الحالي'],
  Generic: ['通用', 'General', 'عام'],
  None: ['未指定', 'Unspecified', 'غير محدد'],
  Service: ['基础服务', 'Base services', 'الخدمات الأساسية'],
  InvalidFee: [
    '请先为「{name}」配置有效单位，再添加该收支项目。',
    'Set a valid unit for {name} before adding this item.',
    'حدّد وحدة صالحة لبند {name} قبل إضافته.'
  ],
  NoFees: [
    '暂无适用的收支项目，请检查产品服务组成和业务收支定义。',
    'No eligible income and expense items. Check the service components and business income and expense definitions.',
    'لا توجد بنود إيرادات ومصروفات متاحة. تحقق من مكونات الخدمة وتعريفات الإيرادات والمصروفات التشغيلية.'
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

export function getQuoteText(key: keyof typeof texts, params?: Parameters) {
  return quoteText(getLanguage())(key, params)
}
