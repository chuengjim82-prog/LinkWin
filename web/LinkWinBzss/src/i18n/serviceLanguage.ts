import { useMemo } from 'react'
import { statusTexts } from './statusTexts'
import type { ServiceStatusFields } from '@/types/Base/Serv6Status'
import useLanguage from '@shared/i18n/useLanguage'
import { formatText, type Parameters } from '@shared/i18n/common'
import {
  serv1Kinds,
  serv2Types,
  serv3Names,
  serv4Items,
  type ResourceDef,
  type ResourceFormDef
} from '@/resources'
const texts = {
  'FeeItemX.Usage': ['用途', 'Usage', 'الاستخدام'],
  'FeeItemX.FeeStatus': ['费用状态', 'Fee status', 'حالة الرسوم'],
  'FeeItemX.Unavailable': ['不可用', 'Unavailable', 'غير متاح'],
  'FeeItemX.Added': ['已新增{count}项费用', 'Fees added: {count}', 'الرسوم المضافة: {count}'],
  'FeeItemX.SortRange': [
    '请输入 0 至 255 的整数',
    'Enter an integer from 0 to 255',
    'أدخل عددًا صحيحًا من 0 إلى 255'
  ],
  'Serv3Name.PartTitle': ['产品服务组成', 'Product components', 'مكونات المنتج'],
  'Serv3Name.Sequence': ['执行顺序', 'Execution order', 'ترتيب التنفيذ'],
  'Serv3Name.Added': [
    '已添加 {count} 项基础服务',
    'Basic services added: {count}',
    'عدد الخدمات الأساسية المضافة: {count}'
  ],
  'Serv3Name.AddFailed': ['添加失败', 'Could not add services', 'تعذرت إضافة الخدمات'],
  'Serv3Name.AddParts': ['新增产品服务组成', 'Add product components', 'إضافة مكونات المنتج'],
  'Serv3Name.AddCount': ['添加（{count}）', 'Add ({count})', 'إضافة ({count})'],
  'Serv3Name.Add': ['添加', 'Add', 'إضافة'],
  'Serv3Name.Instructions': [
    '为「{name}」勾选基础服务。新项目按下方顺序追加到已有组成之后。',
    'Select basic services for “{name}”. They will be added after existing components in the order shown.',
    'اختر الخدمات الأساسية للمنتج «{name}». ستُضاف بعد المكونات الحالية بالترتيب الموضح.'
  ],
  'Serv3Name.NewPart': ['新增组成', 'Add components', 'إضافة مكونات'],
  'Serv3Name.EmptyParts': [
    '暂无组成，点击「新增组成」添加基础服务',
    'No components yet. Select Add components to add basic services.',
    'لا توجد مكونات بعد. اختر إضافة مكونات لإضافة خدمات أساسية.'
  ],
  'Serv3Name.EnableFirst': [
    '请先在当前业务类型下添加并启用基础服务',
    'Add and enable basic services for this business type first.',
    'أضف الخدمات الأساسية لهذا النوع من النشاط وفعّلها أولًا.'
  ],
  'Serv3Name.NoMore': [
    '当前业务类型下暂无可添加的基础服务。',
    'No more basic services available for this business type.',
    'لا توجد خدمات أساسية أخرى يمكن إضافتها لهذا النوع من النشاط.'
  ],
  'Serv3Name.InvalidList': [
    '服务目录格式不正确',
    'Invalid service catalog format',
    'تنسيق دليل الخدمات غير صالح'
  ],
  'Serv3Name.ChangedList': [
    '服务目录已发生变化，请重新加载',
    'The service catalog changed. Reload the list.',
    'تغير دليل الخدمات. أعد تحميل القائمة.'
  ],
  'Serv3Name.IncompleteList': [
    '服务目录不完整',
    'The service catalog is incomplete.',
    'دليل الخدمات غير مكتمل.'
  ],
  'Serv3Name.Unclassified': ['未分类', 'Uncategorized', 'غير مصنف'],
  'Serv3Name.LoadFailed': ['{name}加载失败', 'Could not load {name}', 'تعذر تحميل {name}'],
  'Serv3Name.MissingTarget': [
    '目标{name}已不可用，请刷新后重试',
    '{name} unavailable. Refresh and retry.',
    'لم يعد {name} متاحًا. حدّث الصفحة وحاول مجددًا.'
  ],
  'Serv3Name.NoEntries': ['暂无{name}', 'No entries for {name}', 'لا توجد سجلات لـ{name}'],
  'Serv3Name.NoServices': [
    '当前业务类型暂无{name}',
    'No entries for {name} under this business type',
    'لا توجد سجلات لـ{name} ضمن نوع النشاط الحالي'
  ],
  'Serv3Name.WrongService': [
    '{name}所属基础服务不匹配，请检查服务端筛选',
    'Unexpected basic service for {name}. Check the server filter.',
    'الخدمة الأساسية غير مطابقة لـ{name}. تحقق من عامل تصفية الخادم.'
  ],
  'FeeItem.Removed': ['已移除收支项目', 'Item removed', 'تمت إزالة البند'],
  'FeeItem.EmptyKind': [
    '该业务类型暂无收支项目',
    'No income and expense items for this business type',
    'لا توجد بنود إيرادات ومصروفات لهذا النوع'
  ],
  'FeeItemX.AllTypes': statusTexts['Serv6Status.AllTypes'],
  'FeeItemX.EmptyService': [
    '该基础服务暂无收支项目',
    'No income and expense items for this service',
    'لا توجد بنود إيرادات ومصروفات لهذه الخدمة'
  ],
  'FeeItemX.EmptyUnassigned': [
    '暂无未指定基础服务的收支项目',
    'No income and expense items without a service',
    'لا توجد بنود إيرادات ومصروفات دون خدمة أساسية'
  ],
  'FeeItem.NoOptions': [
    '当前业务子类没有可关联的收支项目',
    'No items available to link to this subtype',
    'لا توجد بنود متاحة للربط بهذا النوع الفرعي'
  ],
  'FeeItem.Select': [
    '请选择收支项目',
    'Select an income and expense item',
    'اختر بند إيرادات ومصروفات'
  ],
  'FeeItem.Search': [
    '搜索收支项目',
    'Search income and expense items',
    'ابحث في بنود الإيرادات والمصروفات'
  ],
  'FeeItem.MenuTitle': ['收支项目', 'Income and Expense Items', 'بنود الإيرادات والمصروفات'],
  'FeeItemX.isCommon': ['通用', 'All subtypes', 'جميع الأنواع الفرعية'],
  'FeeItemX.SelectTypes': [
    '请至少选择一个业务子类',
    'Select at least one business subtype',
    'اختر نوعًا فرعيًا واحدًا على الأقل'
  ],
  'FeeItemX.RemovedType': [
    '该业务子类已不可用，请刷新后重试',
    'A subtype is unavailable. Refresh and try again.',
    'نوع فرعي غير متاح. حدّث الصفحة وحاول مجددًا.'
  ],
  'FeeItemX.Remove': [
    '确认从「{kind}」移除「{name}」？适用范围为{scope}。',
    'Remove {name} from {kind} for {scope}?',
    'هل تريد إزالة {name} من {kind} للنطاق {scope}؟'
  ],
  'FeeItemX.Title': [
    '业务收支定义',
    'Business Income and Expense Definitions',
    'تعريفات الإيرادات والمصروفات التشغيلية'
  ],
  'Serv5Attn.Title': ['业务附件定义', 'Business attachment definitions', 'تعريفات مرفقات الأعمال'],
  'Serv5Attn.servKindId': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv5Attn.attnType': ['附件编码', 'Attachment code', 'رمز المرفق'],
  'Serv5Attn.names': ['附件名称', 'Attachment name', 'اسم المرفق'],
  'Serv5Attn.fileType': ['文件类型', 'File type', 'نوع الملف'],
  'Serv5Attn.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv5Attn.neExtract': ['提取内容', 'Extract content', 'استخراج المحتوى'],
  'Serv5Attn.ocrAction': ['识别分类编码', 'OCR category code', 'رمز فئة التعرف'],
  'Serv5Attn.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Serv5Attn.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv4ItemAttn.AllTypes': statusTexts['Serv6Status.AllTypes'],
  'Serv4ItemAttn.servTypeId': ['业务子类', 'Business subtype', 'النوع الفرعي للنشاط'],
  'Serv4ItemAttn.servAttnId': ['业务附件', 'Business attachment', 'مرفق النشاط'],
  'Serv4ItemAttn.Title': ['产品服务附件', 'Service attachment', 'مرفق الخدمة'],
  'Serv4ItemAttn.Label': ['附件', 'Attachments', 'المرفقات'],
  'Serv4ItemAttn.servItemId': ['基础服务', 'Basic service', 'الخدمة الأساسية'],
  'Serv4ItemAttn.servStatusId': ['上传状态', 'Upload stage', 'مرحلة الرفع'],
  'Serv4ItemAttn.General': ['通用', 'General', 'عام'],
  'Serv4ItemAttn.EmptyKind': [
    '该业务类型暂无附件',
    'No attachments for this business type',
    'لا توجد مرفقات لهذا النشاط'
  ],
  'Serv4ItemAttn.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv4ItemAttn.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv4ItemAttn.attnType': ['附件类型', 'Attachment type', 'نوع المرفق'],
  'Serv4ItemAttn.names': ['附件名称', 'Attachment name', 'اسم المرفق'],
  'Serv4ItemAttn.fileType': ['文件类型', 'File type', 'نوع الملف'],
  'Serv4ItemAttn.isNeedful': ['是否必须', 'Required', 'إلزامي'],
  'Serv4ItemAttn.neAudit': ['需要审核', 'Review required', 'يتطلب مراجعة'],
  'Serv4ItemAttn.ocrAction': ['识别分类编码', 'OCR category code', 'رمز فئة التعرف'],
  'Serv4ItemAttn.neExtract': ['提取内容', 'Extract content', 'استخراج المحتوى'],
  'Serv4ItemAttn.NoMatch': ['未找到匹配的附件', 'No matching attachments', 'لا توجد مرفقات مطابقة'],
  'Serv4ItemAttn.Empty': [
    '该基础服务暂无附件',
    'No attachments for this service',
    'لا توجد مرفقات لهذه الخدمة'
  ],
  'Serv4ItemCost.Title': ['产品服务费用', 'Service fee', 'رسوم الخدمة'],
  'Serv4ItemCost.General': ['通用', 'General', 'عام'],
  'Serv4ItemCost.EmptyKind': [
    '该业务类型暂无费用',
    'No fees for this business type',
    'لا توجد رسوم لهذا النشاط'
  ],
  'Serv4ItemCost.BatchPay': [
    '本次勾选项目共用',
    'Applies to all selected fees',
    'ينطبق على جميع الرسوم المحددة'
  ],
  'Serv4ItemCost.Label': ['费用', 'Fees', 'الرسوم'],
  'Serv4ItemCost.servItemId': ['基础服务', 'Basic service', 'الخدمة الأساسية'],
  'Serv4ItemCost.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv4ItemCost.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv4ItemCost.feeItemId': ['收支项目', 'Income and expense item', 'بند الإيرادات والمصروفات'],
  'Serv4ItemCost.payType': ['缴费类型', 'Payment type', 'نوع الدفع'],
  'Serv6Status.Order': statusTexts['Serv6Status.Order'],
  'Serv6Status.Container': statusTexts['Serv6Status.Container'],
  'Serv4ItemCost.servStatusId': ['缴费业务状态', 'Payment stage', 'مرحلة الدفع'],
  'Serv4ItemCost.Unrestricted': ['不限定', 'Any stage', 'أي مرحلة'],
  'Serv4ItemCost.StatusRetry': [
    '状态加载失败，点击重试',
    'Could not load stages. Click to retry.',
    'تعذر تحميل المراحل. انقر لإعادة المحاولة.'
  ],
  'Serv4ItemCost.isRequired': ['是否必缴', 'Mandatory payment', 'الدفع إلزامي'],
  'Serv4ItemCost.Required': ['必缴', 'Mandatory', 'إلزامي'],
  'Serv4ItemCost.Optional': ['非必缴', 'Optional', 'اختياري'],
  'Serv4ItemCost.Search': [
    '搜索收支项目名称',
    'Search by income and expense item name',
    'ابحث باسم بند الإيرادات والمصروفات'
  ],
  'Serv4ItemCost.NoItem': [
    '未找到匹配的收支项目',
    'No matching income and expense items',
    'لا توجد بنود إيرادات ومصروفات مطابقة'
  ],
  'Serv4ItemCost.Invalid': [
    '收支项目列表格式不正确',
    'Invalid income and expense item list',
    'تنسيق قائمة بنود الإيرادات والمصروفات غير صالح'
  ],
  'Serv4ItemCost.Incomplete': [
    '收支项目列表不完整',
    'Incomplete income and expense item list',
    'قائمة بنود الإيرادات والمصروفات غير مكتملة'
  ],
  'Serv4ItemCost.Failed': [
    '收支项目加载失败',
    'Could not load income and expense items',
    'تعذر تحميل بنود الإيرادات والمصروفات'
  ],
  'Serv4ItemCost.NoMatch': [
    '未找到匹配的费用',
    'No matching income and expense items',
    'لا توجد بنود إيرادات ومصروفات مطابقة'
  ],
  'Serv4ItemCost.Empty': [
    '该基础服务暂无费用',
    'No fees for this service',
    'لا توجد رسوم لهذه الخدمة'
  ],
  'Services.Title': ['业务服务定义', 'Business Service Definitions', 'تعريفات خدمات الأعمال'],
  'Serv1Kind.Title': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv1Kind.code': ['编码', 'Code', 'الرمز'],
  'Serv1Kind.names': ['名称', 'Name', 'الاسم'],
  'Serv1Kind.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv1Kind.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Serv1Kind.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv1Kind.Manage': ['管理业务类型', 'Manage business types', 'إدارة أنواع النشاط'],
  'Serv1Kind.ManageButton': ['管理', 'Manage', 'إدارة'],
  'Serv1Kind.Back': ['返回产品服务', 'Back to products', 'العودة إلى المنتجات'],
  'Serv1Kind.Invalid': [
    '业务类型列表格式不正确',
    'Invalid business type list',
    'تنسيق قائمة أنواع النشاط غير صالح'
  ],
  'Serv1Kind.Changed': [
    '业务类型已发生变化，请重新加载',
    'Business types changed. Reload the list.',
    'تغيرت أنواع النشاط. أعد تحميل القائمة.'
  ],
  'Serv1Kind.Incomplete': [
    '业务类型列表不完整',
    'The business type list is incomplete.',
    'قائمة أنواع النشاط غير مكتملة.'
  ],
  'Serv1Kind.Missing': [
    '目标类别已不可用，请刷新后重试',
    'Business type unavailable. Refresh and try again.',
    'نوع النشاط غير متاح. حدّث الصفحة وحاول مجددًا.'
  ],
  'Serv1Kind.Failed': [
    '业务类型加载失败',
    'Could not load business types',
    'تعذر تحميل أنواع النشاط'
  ],
  'Serv1Kind.Retry': ['加载失败，重试', 'Load failed. Retry', 'تعذر التحميل. أعد المحاولة'],
  'Serv1Kind.None': ['暂无业务类型', 'No business types yet', 'لا توجد أنواع نشاط بعد'],
  'Serv1Kind.NoMatch': [
    '未找到匹配的类别',
    'No matching business types',
    'لا توجد أنواع نشاط مطابقة'
  ],
  'Serv1Kind.Choose': ['请先选择业务类型', 'Select a business type first', 'اختر نوع النشاط أولًا'],
  'Serv1Kind.Search': [
    '搜索{name}名称或编码',
    'Search {name} by name or code',
    'ابحث عن {name} بالاسم أو الرمز'
  ],
  'Serv1Kind.NotFound': [
    '未找到匹配的{name}',
    'No matches for {name}',
    'لا توجد نتائج مطابقة لـ{name}'
  ],
  'Serv2Type.detailType': ['订单明细类型', 'Order detail type', 'نوع تفاصيل الطلب'],
  'Serv2Type.DetailUnavailable': [
    '请检查订单明细类型选项',
    'Check the order detail options',
    'تحقق من خيارات تفاصيل الطلب'
  ],
  'Serv2Type.Title': ['业务子类', 'Business subtype', 'النوع الفرعي'],
  'Serv2Type.servKindId': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv2Type.code': ['编码', 'Code', 'الرمز'],
  'Serv2Type.names': ['名称', 'Name', 'الاسم'],
  'Serv2Type.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv2Type.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Serv2Type.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv2Type.Guide': ['配置说明', 'Setup guide', 'دليل الإعداد'],
  'Serv2Type.GuideTitle': ['{name}配置说明', 'Setup guide for {name}', 'دليل إعداد {name}'],
  'Serv2Type.Empty': ['暂无业务子类', 'No business subtypes yet', 'لا توجد أنواع فرعية بعد'],
  'Serv2Type.Guide1': [
    '业务子类用于细分同一业务类型下的业务。下单时，业务子类和产品服务可以独立选择。',
    'Subtypes divide a business type into groups. Choose the subtype and product independently on each order.',
    'تقسم الأنواع الفرعية النشاط إلى مجموعات. اختر النوع الفرعي والمنتج بشكل مستقل لكل طلب.'
  ],
  'Serv2Type.Guide2': [
    '以海运的两种运输方式为例',
    'Example: two modes of ocean freight',
    'مثال على طريقتين للشحن البحري'
  ],
  'Serv2Type.Guide3': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv2Type.Guide4': ['海运', 'Ocean freight', 'الشحن البحري'],
  'Serv2Type.Guide5': ['业务子类', 'Business subtype', 'النوع الفرعي'],
  'Serv2Type.Guide6': ['集装箱、散装船', 'Container, bulk carrier', 'حاويات، سفينة بضائع سائبة'],
  'Serv2Type.Guide7': ['可共用的产品', 'Shared product', 'منتج مشترك'],
  'Serv2Type.Guide8': [
    '清关派送（清派）',
    'Customs clearance and delivery',
    'التخليص الجمركي والتوصيل'
  ],
  'Serv2Type.Guide9': [
    '选择集装箱或散装船时，都可以选择清派，无需分别创建两个清派产品。',
    'Both subtypes can use the same clearance and delivery product.',
    'يمكن للنوعين الفرعيين استخدام منتج التخليص والتوصيل نفسه.'
  ],
  'Serv2Type.Guide10': ['如何新增业务子类', 'Add a business subtype', 'إضافة نوع فرعي'],
  'Serv2Type.Guide11': [
    '在顶部选择「海运」，进入「业务子类」，搜索要添加的子类型。',
    'Select Ocean freight at the top and search for the subtype under Business subtype.',
    'اختر الشحن البحري في الأعلى وابحث عن النوع المطلوب في النوع الفرعي.'
  ],
  'Serv2Type.Guide12': [
    '点击「新增」，确认业务类型，填写编码、中文名和英文名。',
    'Select Add, check the business type, and enter the code and names in Chinese and English.',
    'اختر إضافة وتحقق من نوع النشاط وأدخل الرمز والاسم بالصينية والإنجليزية.'
  ],
  'Serv2Type.Guide13': [
    '按需设置排序，打开「启用」后保存。每个子类型分别保存一条记录。',
    'Set the order if needed, enable the subtype and save. Save each subtype separately.',
    'اضبط الترتيب حسب الحاجة ثم فعّل النوع الفرعي واحفظ. احفظ كل نوع فرعي على حدة.'
  ],
  'Serv2Type.Guide14': [
    '如果要配置清关、派送等操作，请到「基础服务」中维护。',
    'Manage operations such as clearance and delivery under Basic service.',
    'أدر عمليات مثل التخليص والتوصيل في الخدمة الأساسية.'
  ],
  'Serv3Name.Title': ['产品服务', 'Product', 'المنتج'],
  'Serv3Name.servKindId': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv3Name.code': ['编码', 'Code', 'الرمز'],
  'Serv3Name.names': ['名称', 'Name', 'الاسم'],
  'Serv3Name.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv3Name.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Serv3Name.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv3Name.Guide': ['配置说明', 'Setup guide', 'دليل الإعداد'],
  'Serv3Name.GuideTitle': ['{name}配置说明', 'Setup guide for {name}', 'دليل إعداد {name}'],
  'Serv3Name.Empty': ['暂无产品服务', 'No products yet', 'لا توجد منتجات بعد'],
  'Serv3Name.isSale': ['销售', 'Sales', 'المبيعات'],
  'Serv3Name.isBuy': ['采购', 'Purchasing', 'المشتريات'],
  'Serv3Name.Usage': ['用途', 'Usage', 'الاستخدام'],
  'Serv3Name.Unset': ['未设置', 'Not set', 'غير محدد'],
  'Serv3Name.Category': ['服务分类', 'Service category', 'فئة الخدمة'],
  'Serv3Name.Mismatch': [
    '服务类型所属类别不匹配，请检查服务端筛选',
    'Unexpected business type. Check the server filter.',
    'نوع النشاط غير مطابق. تحقق من عامل تصفية الخادم.'
  ],
  'Serv3Name.Failed': ['列表加载失败', 'Could not load the list', 'تعذر تحميل القائمة'],
  'Serv3Name.NoMatch': [
    '未找到匹配的记录',
    'No matching records',
    'لم يتم العثور على سجلات مطابقة'
  ],
  'Serv3Name.Unavailable': ['记录不可用', 'Record unavailable', 'السجل غير متاح'],
  'Serv3Name.Return': [
    '当前列表中找不到这条记录，请返回后重新选择。',
    'Record not found in this list. Go back and select another record.',
    'السجل غير موجود في القائمة. ارجع واختر سجلًا آخر.'
  ],
  'Serv3Name.Parts': ['组成', 'Components', 'المكونات'],
  'Serv3Name.Composition': ['服务组成', 'Included services', 'الخدمات المضمنة'],
  'Serv3Name.Adjust': ['调整', 'Adjust', 'تعديل'],
  'Serv3Name.NotSelected': ['暂未选择', 'None selected', 'لم يتم الاختيار'],
  'Serv3Name.WrongProduct': [
    '服务归属不匹配，请刷新后重试',
    'Service does not match. Refresh and retry.',
    'الخدمة غير مطابقة. حدّث الصفحة وحاول مجددًا.'
  ],
  'Serv3Name.Guide1': [
    '产品服务用于报价和下单。每个产品可以由一项或多项基础服务组成。',
    'Products are used in quotes and orders. Each product can include one or more basic services.',
    'تُستخدم المنتجات في عروض الأسعار والطلبات. يمكن أن يضم المنتج خدمة أساسية واحدة أو أكثر.'
  ],
  'Serv3Name.Guide2': [
    '以海运清派为例',
    'Example: ocean freight clearance and delivery',
    'مثال على التخليص والتوصيل للشحن البحري'
  ],
  'Serv3Name.Guide3': ['产品服务', 'Product', 'المنتج'],
  'Serv3Name.Guide4': [
    '清关派送（清派）',
    'Customs clearance and delivery',
    'التخليص الجمركي والتوصيل'
  ],
  'Serv3Name.Guide5': ['服务组成', 'Included services', 'الخدمات المضمنة'],
  'Serv3Name.Guide6': [
    '① 清关 → ② 派送',
    '① Customs clearance → ② Delivery',
    '① التخليص الجمركي ثم ② التوصيل'
  ],
  'Serv3Name.Guide7': [
    '集装箱和散装船都能使用同一个清派产品，只需建一次。',
    'Use the same product for container and bulk shipments. Create it once.',
    'أنشئ المنتج مرة واحدة واستخدمه لشحن الحاويات والبضائع السائبة.'
  ],
  'Serv3Name.Guide8': [
    '如何配置清派产品',
    'Set up clearance and delivery',
    'إعداد منتج التخليص والتوصيل'
  ],
  'Serv3Name.Guide9': [
    '选择「海运」，在「基础服务」中确认清关和派送已启用。',
    'Select Ocean freight. Under Basic service, check that Customs clearance and Delivery are enabled.',
    'اختر الشحن البحري وتأكد من تفعيل التخليص الجمركي والتوصيل في الخدمة الأساسية.'
  ],
  'Serv3Name.Guide10': [
    '回到「产品服务」，点击「新增」，填写编码和名称，按用途打开「销售」或「采购」。',
    'Under Product, select Add. Enter a code and name, then enable Sales or Purchasing as needed.',
    'في المنتج، اختر إضافة وأدخل الرمز والاسم ثم فعّل المبيعات أو المشتريات حسب الحاجة.'
  ],
  'Serv3Name.Guide11': [
    '点击「服务组成」右侧的「调整」，勾选清关和派送后保存。',
    'Select Adjust next to Included services, check Customs clearance and Delivery, then save.',
    'اختر تعديل بجانب الخدمات المضمنة، وحدد التخليص الجمركي والتوصيل ثم احفظ.'
  ],
  'Serv3Name.Guide12': [
    '点击产品卡片上的「组成」，确认清关排在派送之前。执行顺序按数字从小到大排列。',
    'Open Components on the product card. Check that clearance comes before delivery. Services run in ascending order.',
    'افتح المكونات في بطاقة المنتج. تأكد من أن التخليص يسبق التوصيل. تُنفذ الخدمات بترتيب تصاعدي.'
  ],
  'Serv3Name.Guide13': [
    '如果只卖清关，也要为该产品配置一项基础服务「清关」。',
    'For a clearance-only product, include Customs clearance as its sole service.',
    'إذا كان المنتج للتخليص فقط، فأضف التخليص الجمركي وحده.'
  ],
  'Serv4Item.Title': ['基础服务', 'Basic service', 'الخدمة الأساسية'],
  'Serv4Item.servKindId': ['业务类型', 'Business type', 'نوع النشاط'],
  'Serv4Item.code': ['编码', 'Code', 'الرمز'],
  'Serv4Item.names': ['名称', 'Name', 'الاسم'],
  'Serv4Item.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Serv4Item.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Serv4Item.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Serv4Item.Guide': ['配置说明', 'Setup guide', 'دليل الإعداد'],
  'Serv4Item.GuideTitle': ['{name}配置说明', 'Setup guide for {name}', 'دليل إعداد {name}'],
  'Serv4Item.Empty': ['暂无基础服务', 'No basic services yet', 'لا توجد خدمات أساسية بعد'],
  'Serv4Item.None': [
    '当前业务类型暂无可用的基础服务',
    'No basic services available for this business type',
    'لا توجد خدمات أساسية متاحة لهذا النوع من النشاط'
  ],
  'Serv4Item.Disabled': ['停用', 'Disabled', 'معطّل'],
  'Serv4Item.Unavailable': [
    '不可用服务 #{id}',
    'Unavailable service #{id}',
    'خدمة غير متاحة رقم {id}'
  ],
  'Serv4Item.Guide1': [
    '基础服务是产品中的具体操作。同一业务类型下，多个产品可以复用同一项基础服务。',
    'Basic services are the operations in a product. Products of the same business type can share services.',
    'الخدمات الأساسية هي العمليات التي يتضمنها المنتج. يمكن لمنتجات نوع النشاط نفسه مشاركة الخدمات.'
  ],
  'Serv4Item.Guide2': [
    '以海运清关为例',
    'Example: ocean freight customs clearance',
    'مثال على التخليص الجمركي للشحن البحري'
  ],
  'Serv4Item.Guide3': ['基础服务', 'Basic service', 'الخدمة الأساسية'],
  'Serv4Item.Guide4': ['清关', 'Customs clearance', 'التخليص الجمركي'],
  'Serv4Item.Guide5': ['单项产品', 'Single-service product', 'منتج بخدمة واحدة'],
  'Serv4Item.Guide6': ['清关 → 只需清关', 'Clearance only', 'التخليص فقط'],
  'Serv4Item.Guide7': ['组合产品', 'Combined product', 'منتج مركّب'],
  'Serv4Item.Guide8': ['清派 → 清关、派送', 'Clearance and delivery', 'التخليص والتوصيل'],
  'Serv4Item.Guide9': [
    '两个产品都用到清关，只需在「基础服务」中建一次。',
    'Both products use clearance. Create it just once under Basic service.',
    'يستخدم المنتجان التخليص. أنشئه مرة واحدة في الخدمة الأساسية.'
  ],
  'Serv4Item.Guide10': [
    '如何添加并复用基础服务',
    'Add and reuse a basic service',
    'إضافة خدمة أساسية وإعادة استخدامها'
  ],
  'Serv4Item.Guide11': [
    '选择「海运」，搜索「清关」。如果已有这项服务，确认它已启用即可。',
    'Select Ocean freight and search for Customs clearance. If it exists, check that it is enabled.',
    'اختر الشحن البحري وابحث عن التخليص الجمركي. إذا وجدته فتأكد من تفعيله.'
  ],
  'Serv4Item.Guide12': [
    '如果没有，点击「新增」，填写编码、中文名和英文名，打开「启用」后保存。',
    'Otherwise select Add, enter the code and names in Chinese and English, enable the service and save.',
    'وإلا فاختر إضافة وأدخل الرمز والاسم بالصينية والإنجليزية ثم فعّل الخدمة واحفظ.'
  ],
  'Serv4Item.Guide13': [
    '切换到「产品服务」，点击目标产品的「组成」，再点击「新增组成」，勾选清关并添加。',
    'Under Product, open Components, add a component and select Customs clearance.',
    'في المنتج، افتح المكونات وأضف مكونًا واختر التخليص الجمركي.'
  ],
  'Serv4Item.Guide14': [
    '基础服务的「排序」控制列表顺序。产品内各项服务的执行顺序在「组成」中调整。',
    'Order controls the service list. Set the execution order for each product under Components.',
    'يتحكم الترتيب في عرض القائمة. اضبط ترتيب التنفيذ لكل منتج في المكونات.'
  ]
} as const
type Key = keyof typeof texts
export type ServiceText = (key: Key, params?: Parameters) => string
function known(key: string): key is Key {
  return Object.hasOwn(texts, key)
}

export function useServiceText() {
  const { base, t } = useLanguage()
  return useMemo(() => {
    const index = base === 'ar' ? 2 : base === 'en' ? 1 : 0
    const text: ServiceText = (key, params) => {
      const [area, code] = key.split('.')
      return formatText(t('Page.' + area, code, texts[key][index]), params)
    }
    return text
  }, [base, t])
}
export function useServiceStatusName() {
  const { langCode, defaultCode } = useLanguage()
  const text = useServiceText()
  return (row: ServiceStatusFields) => {
    if (row.servStatusId == null) return text('Serv4ItemCost.Unrestricted')
    const names = row.servStatusNames
    return (
      names?.[langCode] ||
      names?.[defaultCode] ||
      names?.zh ||
      row.servStatusDisplayName ||
      row.servStatusCode ||
      '#' + row.servStatusId
    )
  }
}

export function useServiceCatalog() {
  const text = useServiceText()
  return useMemo(() => {
    function field(area: string, name: string, label: string) {
      const key = area + '.' + name
      return known(key) ? text(key) : label
    }
    function form(
      area: 'Serv1Kind' | 'Serv2Type' | 'Serv3Name' | 'Serv4Item',
      resource: ResourceFormDef
    ) {
      return {
        ...resource,
        title: text(`${area}.Title`),
        fields: resource.fields.map((f) => ({ ...f, label: field(area, f.name, f.label) }))
      }
    }
    function catalog(area: 'Serv2Type' | 'Serv3Name' | 'Serv4Item', resource: typeof serv3Names) {
      return {
        ...form(area, resource),
        area,
        columns: resource.columns.map((c) => ({ ...c, title: field(area, c.dataIndex, c.title) }))
      }
    }
    return {
      text,
      kind: form('Serv1Kind', serv1Kinds),
      catalogs: [
        catalog('Serv3Name', serv3Names),
        catalog('Serv4Item', serv4Items),
        catalog('Serv2Type', serv2Types)
      ]
    }
  }, [text])
}

export function useRelatedResource(
  area: 'Serv4ItemAttn' | 'Serv5Attn' | 'Serv4ItemCost',
  resource: ResourceDef
) {
  const text = useServiceText()
  return useMemo(() => {
    function label(name: string, fallback: string) {
      const key = area + '.' + name
      return known(key) ? text(key) : fallback
    }
    return {
      ...resource,
      title: text(`${area}.Title`),
      fields: resource.fields.map((field) => ({ ...field, label: label(field.name, field.label) })),
      columns: resource.columns.map((column) => ({
        ...column,
        title: label(column.dataIndex, column.title)
      }))
    }
  }, [area, resource, text])
}
