export const statusTexts = {
  'OrderStatus.Expand': ['展开', 'Expand', 'توسيع'],
  'OrderStatus.Collapse': ['收起', 'Collapse', 'طي'],
  'OrderStatus.Name': ['状态名称', 'Status name', 'اسم الحالة'],
  'OrderStatus.Code': ['状态码', 'Status code', 'رمز الحالة'],
  'OrderStatus.Value': ['状态值', 'Status value', 'قيمة الحالة'],
  'OrderStatus.Level': ['状态层级', 'Status level', 'مستوى الحالة'],
  'OrderStatus.Short': ['层级', 'Level', 'المستوى'],
  'OrderStatus.One': ['一级', 'L1', '١'],
  'OrderStatus.Two': ['二级', 'L2', '٢'],
  'OrderStatus.AllLevels': ['全部状态层级', 'All status levels', 'كل مستويات الحالة'],
  'OrderStatus.Management': ['一级（管理状态）', 'Level 1 (management)', 'المستوى الأول (إداري)'],
  'OrderStatus.Business': ['二级（业务状态）', 'Level 2 (business)', 'المستوى الثاني (تشغيلي)'],
  'OrderStatus.Object': ['操作对象', 'Applies to', 'ينطبق على'],
  'OrderStatus.Order': ['订单', 'Order', 'الطلب'],
  'OrderStatus.Container': ['集装箱', 'Container', 'الحاوية'],
  'OrderStatus.Kind': ['业务类型', 'Business type', 'نوع النشاط'],
  'OrderStatus.Type': ['业务子类', 'Business subtype', 'النوع الفرعي للنشاط'],
  'OrderStatus.Parent': ['上级状态', 'Parent status', 'الحالة الرئيسية'],
  'OrderStatus.NextY': ['下一状态 Y', 'Next status (Y)', 'الحالة التالية (Y)'],
  'OrderStatus.NextN': ['下一状态 N', 'Next status (N)', 'الحالة التالية (N)'],
  'OrderStatus.CanCancel': ['可否取消', 'Allow cancellation', 'السماح بالإلغاء'],
  'OrderStatus.Sort': ['排序', 'Sort order', 'ترتيب العرض'],
  'OrderStatus.Visible': ['显示', 'Visible', 'ظاهر'],
  'OrderStatus.Finished': ['结束状态', 'Final status', 'حالة نهائية'],
  'OrderStatus.Remark': ['备注', 'Remarks', 'ملاحظات'],
  'OrderStatus.Edit': ['编辑订单状态', 'Edit order status', 'تعديل حالة الطلب'],
  'OrderStatus.Create': ['新增订单状态', 'Add order status', 'إضافة حالة طلب'],
  'OrderStatus.AllKinds': ['全部业务类型', 'All business types', 'كل أنواع النشاط'],
  'OrderStatus.AllTypes': ['全部业务子类', 'All business subtypes', 'كل الأنواع الفرعية للنشاط'],
  'OrderStatus.ChooseKind': [
    '请先选择业务类型',
    'Select a business type first',
    'اختر نوع النشاط أولًا'
  ],
  'OrderStatus.EnterValue': [
    '请输入正整数',
    'Enter a positive integer',
    'أدخل عددًا صحيحًا موجبًا'
  ],
  'OrderStatus.Positive': ['正整数', 'Positive integer', 'عدد صحيح موجب'],
  'OrderStatus.CodeRule': [
    '状态码仅支持字母、数字、点、下划线和短横线',
    'Use only English letters, digits, dots, underscores and hyphens',
    'استخدم الحروف الإنجليزية والأرقام والنقاط والشرطات السفلية والواصلات فقط'
  ],
  'OrderStatus.Example': ['例如 Sea.Review', 'Example Sea.Review', 'مثال Sea.Review'],
  'OrderStatus.NoTransition': ['不流转', 'No transition', 'بدون انتقال'],
  'OrderStatus.NameInput': ['状态名', 'Status name', 'اسم الحالة'],
  'OrderStatus.Appearance': ['显示与排序', 'Display and sorting', 'العرض والترتيب'],
  'OrderStatus.Color': ['显示颜色', 'Display color', 'لون العرض'],
  'OrderStatus.ChooseColor': [
    '选择颜色或输入色值',
    'Choose a color or enter a value',
    'اختر لونًا أو أدخل قيمته'
  ],
  'OrderStatus.AllBusiness': ['全部业务', 'All types', 'كل الأنشطة'],
  'OrderStatus.AllSubtypes': ['全部子类', 'All subtypes', 'كل الأنواع الفرعية'],
  'OrderStatus.ParentShort': ['上级', 'Parent', 'الحالة الرئيسية'],
  'OrderStatus.CancelAllowed': ['可取消', 'Can cancel', 'يمكن الإلغاء'],
  'OrderStatus.CancelDenied': ['不可取消', 'Cannot cancel', 'لا يمكن الإلغاء'],
  'OrderStatus.Hidden': ['隐藏', 'Hidden', 'مخفي'],
  'OrderStatus.NotFinished': ['非结束状态', 'Not final', 'حالة غير نهائية'],
  'OrderStatus.LoadFailed': [
    '加载业务类型失败，请重试',
    'Could not load business types. Try again.',
    'تعذر تحميل أنواع النشاط. أعد المحاولة.'
  ],
  'ServiceStatus.Title': ['产品服务状态', 'Product service statuses', 'حالات خدمات المنتجات'],
  'ServiceStatus.Business': ['业务状态', 'Business status', 'الحالة التشغيلية'],
  'ServiceStatus.NoMatch': ['未找到匹配的状态', 'No matching statuses', 'لا توجد حالات مطابقة'],
  'ServiceStatus.Empty': [
    '该基础服务暂无状态',
    'This service has no statuses',
    'لا توجد حالات لهذه الخدمة الأساسية'
  ],
  'ServiceStatus.Link': ['产品服务状态 {name}', 'Service status {name}', 'حالة الخدمة {name}'],
  'ServiceStatus.Unlink': [
    '确认解除与「{name}」的关联？',
    'Remove the link to “{name}”?',
    'هل تريد إلغاء الربط مع «{name}»؟'
  ],
  'ServiceStatus.LoadFailed': [
    '状态加载失败，请重试',
    'Could not load statuses. Try again.',
    'تعذر تحميل الحالات. أعد المحاولة.'
  ],
  'ServiceStatus.Edit': [
    '编辑产品服务状态',
    'Edit product service status',
    'تعديل حالة خدمة المنتج'
  ],
  'ServiceStatus.Create': [
    '新增产品服务状态',
    'Add product service status',
    'إضافة حالة لخدمة المنتج'
  ],
  'ServiceStatus.Service': ['基础服务', 'Base service', 'الخدمة الأساسية'],
  'ServiceStatus.Choose': ['请选择业务状态', 'Select a business status', 'اختر حالة تشغيلية'],
  'ServiceStatus.NoOptions': [
    '当前基础服务没有可关联的业务状态',
    'No business statuses are available to link to this service.',
    'لا توجد حالات تشغيلية متاحة للربط بهذه الخدمة.'
  ],
  'ServiceStatus.Hint': [
    '可选择适用于当前业务类型且尚未关联的二级业务状态。',
    'Choose an unlinked level 2 status that applies to this business type.',
    'اختر حالة تشغيلية غير مرتبطة من المستوى الثاني تنطبق على هذا النوع من النشاط.'
  ],
  'ServiceStatus.SubtypeFailed': [
    '业务子类加载失败，请重试',
    'Could not load business subtypes. Try again.',
    'تعذر تحميل الأنواع الفرعية للنشاط. أعد المحاولة.'
  ],
  'ServiceStatus.Unlinked': ['已解除状态关联', 'Status link removed', 'تم إلغاء ربط الحالة'],
  'ServiceStatus.Mismatch': [
    '状态所属基础服务不匹配，请重试',
    'The status belongs to another service. Try again.',
    'الحالة مرتبطة بخدمة أخرى. أعد المحاولة.'
  ]
} as const
