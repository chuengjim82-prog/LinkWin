import useLanguage from '@shared/i18n/useLanguage'
const labels = {
  noCompany: [
    '暂无可用结算主体，请先维护公司或保存为未启用',
    'Add an active company or save as not activated',
    'أضف شركة نشطة أو احفظ الحساب دون تفعيل'
  ],
  statusi: ['账户状态', 'Account status', 'حالة الحساب'],
  inactive: ['未启用', 'Not activated', 'غير مفعّل'],
  normal: ['正常', 'Active', 'نشط'],
  frozen: ['冻结', 'Frozen', 'مجمّد'],
  disabled: ['停用', 'Disabled', 'معطّل'],
  closed: ['销户', 'Closed', 'مغلق'],
  companyId: ['结算主体', 'Settlement company', 'شركة التسوية'],
  openDate: ['开账日期', 'Opening date', 'تاريخ الافتتاح'],
  frozenAmount: ['冻结金额', 'Frozen amount', 'المبلغ المجمّد'],
  lastBankDate: ['最后银行流水日期', 'Last bank transaction', 'آخر معاملة بنكية'],
  lastPostingTime: ['最后资金入账时间', 'Last posting', 'آخر ترحيل'],
  lastReconcileDate: ['最近对账日期', 'Last reconciliation date', 'تاريخ آخر مطابقة'],
  externalApproval: ['需要外部付款审核', 'External approval required', 'مطلوب اعتماد خارجي للدفع'],
  externalMode: ['外部付款审核方式', 'External approval method', 'طريقة اعتماد الدفع الخارجي'],
  Title: ['资金账户', 'Fund accounts', 'حسابات الأموال'],
  App: ['财务系统', 'Finance', 'النظام المالي'],
  Create: ['新增资金账户', 'Add fund account', 'إضافة حساب'],
  Edit: ['编辑资金账户', 'Edit fund account', 'تعديل حساب'],
  shortName: ['账户简称', 'Short name', 'الاسم المختصر'],
  accountType: ['账户类型', 'Account type', 'نوع الحساب'],
  accountName: ['账户名称', 'Account name', 'اسم الحساب'],
  accountNum: ['账户账号', 'Account number', 'رقم الحساب'],
  accountBank: ['开户银行', 'Bank', 'البنك'],
  countryId: ['国家地区', 'Country or region', 'الدولة أو المنطقة'],
  currency: ['币种', 'Currency', 'العملة'],
  allowMinus: ['允许负数', 'Allow negative balance', 'السماح بالرصيد السالب'],
  makerId: ['制单人', 'Preparer', 'المعد'],
  approverId: ['审核人', 'Approver', 'المعتمد'],
  reconcilerId: ['对账人', 'Reconciler', 'مسؤول المطابقة'],
  openAmount: ['开账余额', 'Opening balance', 'الرصيد الافتتاحي'],
  calcAmount: ['计算余额', 'Calculated balance', 'الرصيد المحسوب'],
  tranAmount: ['流水余额', 'Transaction balance', 'رصيد المعاملات'],
  remark: ['备注', 'Notes', 'ملاحظات'],
  invalid: [
    '账户类型、审核模式、国家、币种或人员无效，请重新选择',
    'Select valid types, country, currency and users',
    'اختر أنواعًا ودولة وعملة ومستخدمين صالحين'
  ]
} as const
export function useFundText() {
  const { base, t } = useLanguage()
  return (key: keyof typeof labels) =>
    t('Page.AccountFund', key, labels[key][base === 'ar' ? 2 : base === 'en' ? 1 : 0])
}
