export const optionFee = {
  'Options.Title': ['选项管理', 'Option management', 'إدارة الخيارات'],
  'Options.Kind': ['选项类别', 'option category', 'فئة خيارات'],
  'Options.Item': ['选项项目', 'option', 'خيار'],
  'Options.KindName': ['类别名称', 'Category name', 'اسم الفئة'],
  'Options.ItemName': ['项目名称', 'Option name', 'اسم الخيار'],
  'Options.KindCode': ['类别编码', 'Category code', 'رمز الفئة'],
  'Options.ItemCode': ['项编码', 'Option code', 'رمز الخيار'],
  'Options.Code': ['编码', 'Code', 'الرمز'],
  'Options.App': ['所属应用', 'Application', 'التطبيق'],
  'Options.Category': ['所属类别', 'Category', 'الفئة'],
  'Options.Public': ['公共', 'Shared', 'مشترك'],
  'Options.Back': ['返回类别', 'Back to categories', 'العودة إلى الفئات'],
  'Options.View': ['查看项目', 'View options', 'عرض الخيارات'],
  'Options.Choose': ['请选择选项类别', 'Select an option category', 'اختر فئة خيارات'],
  'Options.Failed': [
    '类别加载失败，请重新展开',
    'Could not load categories. Reopen the list to retry.',
    'تعذر تحميل الفئات. أعد فتح القائمة للمحاولة مجددًا.'
  ],
  'Options.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Options.remark': ['备注', 'Remarks', 'ملاحظات'],
  'FeeUnit.Title': ['费用单位', 'Fee unit', 'وحدة الرسوم'],
  'FeeUnit.Tab': ['费用单位', 'Fee units', 'وحدات الرسوم'],
  'FeeUnit.Manage': ['费用单位管理', 'Manage fee units', 'إدارة وحدات الرسوم'],
  'FeeUnit.names': ['单位名称', 'Unit name', 'اسم الوحدة'],
  'FeeUnit.sortIndex': ['排序', 'Order', 'الترتيب'],
  'FeeUnit.remark': ['备注', 'Remarks', 'ملاحظات'],
  'FeeUnit.isActived': ['启用', 'Enabled', 'مفعّل'],
  'FeeUnit.Unavailable': ['单位不可用', 'Unit unavailable', 'الوحدة غير متاحة'],
  'FeeUnit.Failed': ['费用单位加载失败', 'Could not load fee units', 'تعذر تحميل وحدات الرسوم'],
  'FeeUnit.Disabled': ['{name}（停用）', '{name} (disabled)', '{name} (معطّلة)'],
  'FeeUnit.Empty': ['暂无费用单位', 'No fee units yet', 'لا توجد وحدات رسوم بعد'],
  'FeeUnit.Hint': [
    '填写中文名称，可按需添加译文',
    'Enter the Chinese name and add translations as needed.',
    'أدخل الاسم بالصينية وأضف الترجمات حسب الحاجة.'
  ],
  'FeeUnit.First': ['添加第一条费用单位', 'Add the first fee unit', 'أضف أول وحدة رسوم'],
  'FeeUnit.None': ['暂无可用费用单位', 'No fee units available', 'لا توجد وحدات رسوم متاحة'],
  'FeeUnit.Reselect': ['请重新选择费用单位', 'Select another fee unit', 'اختر وحدة رسوم أخرى'],
  'FeeItem.Title': ['收支项目', 'Income and expense item', 'بند الإيرادات والمصروفات'],
  'FeeItem.Tab': ['收支项目', 'Income and Expense Items', 'بنود الإيرادات والمصروفات'],
  'FeeItem.Manage': [
    '收支项目管理',
    'Manage income and expense items',
    'إدارة بنود الإيرادات والمصروفات'
  ],
  'FeeItem.names': ['项目名称', 'Item name', 'اسم البند'],
  'FeeItem.feeUnitId': ['费用单位', 'Fee unit', 'وحدة الرسوم'],
  'FeeItem.suppType': ['收费对象', 'Billed party', 'الجهة المفوترة'],
  'FeeItem.isReimb': ['实报实销', 'At actual cost', 'حسب التكلفة الفعلية'],
  'FeeItem.isSale': ['销售', 'Sales', 'المبيعات'],
  'FeeItem.isBuy': ['采购', 'Purchasing', 'المشتريات'],
  'FeeItem.sortIndex': ['排序', 'Order', 'الترتيب'],
  'FeeItem.remark': ['备注', 'Remarks', 'ملاحظات'],
  'FeeItem.isActived': ['启用', 'Enabled', 'مفعّل'],
  'FeeItem.Empty': [
    '暂无收支项目',
    'No income and expense items yet',
    'لا توجد بنود إيرادات ومصروفات بعد'
  ],
  'FeeItem.Hint': [
    '填写项目名称并选择费用单位',
    'Enter an item name and select a fee unit.',
    'أدخل اسم البند واختر وحدة الرسوم.'
  ],
  'FeeItem.First': [
    '添加第一条收支项目',
    'Add the first income and expense item',
    'أضف أول بند إيرادات ومصروفات'
  ],
  'FeeItem.Supplier': ['供应商类别', 'Supplier type', 'نوع المورد'],
  'FeeItem.SelectSupplier': ['请选择供应商类别', 'Select a supplier type', 'اختر نوع المورد'],
  'FeeItem.NoSupplier': [
    '未找到匹配的供应商类别',
    'No matching supplier types',
    'لم يتم العثور على أنواع موردين مطابقة'
  ],
  'FeeItem.SupplierChanged': [
    '供应商类别已发生变化，请重新打开',
    'Supplier types changed. Reopen the list.',
    'تغيرت أنواع الموردين. أعد فتح القائمة.'
  ],
  'FeeItem.SupplierFailed': [
    '供应商类别加载失败',
    'Could not load supplier types',
    'تعذر تحميل أنواع الموردين'
  ]
} as const
