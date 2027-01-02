import { getLanguage } from '@shared/i18n/useLanguage'
import { formatText, type Parameters } from '@shared/i18n/common'
const texts = {
  ReturnedDocuments: [
    '有文件审核未通过，请退回资料上传',
    'Some files failed review. Return the order for document upload.',
    'لم تجتز بعض الملفات المراجعة. يرجى إعادة الطلب لرفع المستندات.'
  ],
  DetailConflict: [
    '已有明细与所选业务子类不符，请先处理明细并保存。',
    'Existing details are incompatible with this subtype. Review and save the details first.',
    'التفاصيل الحالية لا تتوافق مع النوع الفرعي. راجع التفاصيل واحفظها أولاً.'
  ],
  InvalidOptions: ['海运订单选项数据格式不正确', 'Invalid order options', 'خيارات الطلب غير صالحة'],
  InvalidOrder: [
    '订单详情与当前订单不匹配或数据不完整，请重新读取。',
    'The order data is incomplete or mismatched. Reload it.',
    'بيانات الطلب غير مكتملة أو غير متطابقة. أعد تحميلها.'
  ],
  InvalidList: ['海运订单列表数据格式不正确', 'Invalid order list', 'قائمة الطلبات غير صالحة'],
  MissingId: [
    '海运订单记录缺少有效的订单或货柜编号',
    'Missing or invalid order or container number',
    'رقم الطلب أو الحاوية مفقود أو غير صالح'
  ],
  Duplicates: [
    '列表中存在重复的订单或货柜记录，请重新查询。',
    'Duplicate orders or containers. Search again.',
    'توجد طلبات أو حاويات مكررة. أعد البحث.'
  ],
  MissingBox: [
    '该货柜已不在当前订单中，请重新查询后再操作。',
    'This container is no longer on the order. Search again.',
    'لم تعد الحاوية ضمن الطلب. أعد البحث.'
  ],
  Reading: ['正在读取订单…', 'Loading order…', 'جارٍ تحميل الطلب…'],
  ReadOnly: [
    '当前状态不可编辑',
    'Editing is unavailable in this status',
    'لا يمكن التعديل في هذه الحالة'
  ],
  List: ['返回列表', 'Back to list', 'العودة إلى القائمة'],
  PdfError: [
    '无法识别 PDF 文件，请检查附件内容',
    'Invalid PDF. Check the attachment.',
    'ملف PDF غير صالح. تحقق من المرفق.'
  ],
  ReadAttachment: [
    '附件读取失败，请重试',
    'Could not open the attachment. Try again.',
    'تعذّر فتح المرفق. أعد المحاولة.'
  ],
  DownloadError: [
    '附件下载失败，请重试',
    'Download failed. Try again.',
    'تعذّر التنزيل. أعد المحاولة.'
  ],
  ImageError: [
    '图片加载失败，请检查文件格式或重新上传',
    'Check the image format or upload it again.',
    'تحقق من صيغة الصورة أو أعد رفعها.'
  ],
  Changed: [
    '订单附件已变更，请重新打开订单后再操作',
    'Attachments have changed. Reopen the order.',
    'تغيرت المرفقات. أعد فتح الطلب.'
  ],
  InUse: [
    '该文件仍被其他附件引用，无法删除',
    'This file is still used by another attachment.',
    'الملف مستخدم في مرفق آخر ولا يمكن حذفه.'
  ],
  Supplement: ['补传', 'Add missing file', 'استكمال الرفع'],
  Replace: ['重新上传', 'Replace file', 'إعادة الرفع'],
  Upload: ['上传', 'Upload', 'رفع'],
  EmptyFile: ['请选择非空文件', 'Select a nonempty file', 'اختر ملفًا غير فارغ'],
  MissingFileId: [
    '文件服务未返回有效的文件编号',
    'The file service did not return a valid file ID',
    'لم تُرجع خدمة الملفات معرّفًا صالحًا'
  ],
  UploadedFile: ['订单附件已上传', 'Attachment uploaded', 'تم رفع المرفق'],
  RemovedFile: [
    '附件已删除，可重新上传',
    'File deleted. You can upload it again.',
    'تم حذف الملف. يمكنك رفعه مجددًا.'
  ],
  Unconfirmed: [
    '文件已删除，订单附件状态未确认，请重新打开订单核对并重试',
    'File deleted. Reopen the order to verify the attachment status before retrying.',
    'تم حذف الملف. أعد فتح الطلب للتحقق من حالة المرفق قبل إعادة المحاولة.'
  ],
  Failed: ['操作失败，请重试', 'Operation failed. Try again.', 'تعذّرت العملية. أعد المحاولة.'],
  Pending: ['待审核', 'Pending review', 'بانتظار المراجعة'],
  Passed: ['审核通过', 'Approved', 'تمت الموافقة'],
  Returned: ['已退回', 'Returned', 'أُعيد'],
  Attachments: ['订单附件', 'Order attachments', 'مرفقات الطلب'],
  Uploaded: ['已上传', 'Uploaded', 'تم الرفع'],
  SaveNow: [
    '附件操作即时保存',
    'Attachment changes are saved immediately',
    'تُحفظ تغييرات المرفقات فورًا'
  ],
  ProductChanged: [
    '产品服务或业务子类已变更，请先保存修改再操作附件',
    'Save changes to the service or business subtype before editing attachments.',
    'احفظ تغييرات الخدمة أو النوع الفرعي للنشاط قبل تعديل المرفقات.'
  ],
  EmptyAttachments: [
    '当前阶段暂无附件',
    'No attachments at this stage',
    'لا توجد مرفقات في هذه المرحلة'
  ],
  Required: ['必传', 'Required', 'إلزامي'],
  Optional: ['选传', 'Optional', 'اختياري'],
  AwaitingFile: ['待上传', 'Not uploaded', 'بانتظار الرفع'],
  Review: ['审核', 'Review', 'مراجعة'],
  EditInBox: ['请在货柜中操作', 'Manage in the container', 'عدّل ضمن الحاوية'],
  Referenced: ['已引用', 'In use', 'مستخدم'],
  DeleteQuestion: [
    '确认删除已上传的文件？',
    'Delete the uploaded file?',
    'هل تريد حذف الملف المرفوع؟'
  ],
  DeleteBody: [
    '文件将从文件服务删除，保留此附件项，可重新上传。',
    'The file will be deleted from storage. You can upload a replacement here.',
    'سيُحذف الملف من التخزين. يمكنك رفع بديل هنا.'
  ],
  ConfirmDelete: ['确认删除', 'Confirm deletion', 'تأكيد الحذف'],
  Cancel: ['取消', 'Cancel', 'إلغاء'],
  Delete: ['删除', 'Delete', 'حذف'],
  SelectDocument: ['请选择订单资料', 'Select an order document', 'اختر مستند الطلب'],
  Yes: ['是', 'Yes', 'نعم'],
  No: ['否', 'No', 'لا'],
  SelectFile: ['请选择文件', 'Select a file', 'اختر ملفًا'],
  SelectBox: ['凭证必须选择货柜', 'Select a container for this receipt', 'اختر حاوية لهذا الإيصال'],
  DeclarationScope: [
    '报关单属于整票，无需选择货柜',
    'The declaration covers the entire shipment. Clear the container selection.',
    'يشمل البيان كامل الشحنة. أزل تحديد الحاوية.'
  ],
  CommandSaved: ['{action}已保存', 'Saved: {action}', 'تم الحفظ: {action}'],
  MissingDocument: [
    '订单附件清单中没有{name}',
    'Missing attachment: {name}',
    'المرفق غير موجود: {name}'
  ],
  SetupFees: [
    '请先配置收支项目',
    'Configure income and expense items first',
    'أعدّ بنود الإيرادات والمصروفات أولًا'
  ],
  FashaHint: [
    '仅登记已在 Fasha 提交的申报，请先上传整票报关单。',
    'Upload the shipment declaration first. Record only declarations submitted in Fasha.',
    'ارفع بيان الشحنة أولًا. سجّل فقط البيانات المقدمة في Fasha.'
  ],
  CompleteDocs: [
    '请补齐必需资料：{names}',
    'Provide the required documents: {names}',
    'أكمل المستندات المطلوبة: {names}'
  ],
  CheckDocs: [
    '请核对本单资料后再通过审核。',
    'Check the order documents before approving.',
    'تحقق من مستندات الطلب قبل الموافقة.'
  ],
  MasarHint: [
    '暂按 MASAR 获取时间后 24 小时提醒。',
    'Reminder 24 hours after receipt of MASAR.',
    'التذكير بعد 24 ساعة من استلام MASAR.'
  ],
  SignFirst: [
    '请先在该柜上传签收凭证。',
    'Upload the delivery receipt for this container first.',
    'ارفع إيصال التسليم لهذه الحاوية أولًا.'
  ],
  ReturnFirst: [
    '请先在该柜上传还柜凭证。',
    'Upload the return receipt for this container first.',
    'ارفع إيصال إعادة الحاوية أولًا.'
  ],
  ReturnWarning: [
    '请核对退港费用。确认后将异常终止此柜。',
    'Check port return fees. Confirming closes this container as an exception.',
    'تحقق من رسوم الإعادة إلى الميناء. سيؤدي التأكيد إلى إغلاق الحاوية كحالة استثنائية.'
  ],
  MoreContainers: [
    '同一通知另含货柜（可多选，共用本次登记内容）',
    'Other containers on this notice (same details apply)',
    'حاويات أخرى في الإشعار نفسه (تنطبق نفس البيانات)'
  ],
  CurrentOnly: [
    '默认仅操作当前柜',
    'Current container only by default',
    'الحاوية الحالية فقط افتراضيًا'
  ],
  VerifyList: ['请核对完整清单', 'Verify the full list', 'تحقق من القائمة كاملة'],
  CheckedBoxes: [
    '已核对全部 {count} 柜（{all}），仅操作 {selected}，其余柜转待处理',
    'I checked all {count} containers ({all}). Process only {selected} and mark the rest pending.',
    'تحققت من جميع الحاويات وعددها {count} ({all}). عالج {selected} فقط واترك الباقي قيد الانتظار.'
  ],
  OrderInfo: ['订单信息', 'Order information', 'بيانات الطلب'],
  Bill: ['提单信息', 'Bill of lading', 'بوليصة الشحن'],
  Invoice: ['发票信息', 'Invoice information', 'بيانات الفاتورة'],
  Boxes: ['货柜明细', 'Containers', 'تفاصيل الحاويات'],
  Products: ['商品明细', 'Goods', 'تفاصيل البضائع'],
  AddFirst: [
    '提交审核前请至少添加一条{name}',
    'Add at least one entry to {name} before review',
    'أضف بندًا واحدًا على الأقل إلى {name} قبل المراجعة'
  ],
  RowError: ['第 {row} 行{text}', 'Row {row}: {text}', 'الصف {row}: {text}'],
  Select: ['请选择{name}', 'Select {name}', 'اختر {name}'],
  Enter: ['请填写{name}', 'Enter {name}', 'أدخل {name}'],
  CurrencyLength: [
    '币种须为三位字母代码',
    'Use a three-letter currency code',
    'أدخل رمز العملة من ثلاثة أحرف'
  ],
  CurrencyError: [
    '币种校验失败，请重试',
    'Could not verify the currency. Try again.',
    'تعذّر التحقق من العملة. أعد المحاولة.'
  ],
  DuplicateBox: ['柜号重复', 'Duplicate container number', 'رقم الحاوية مكرر'],
  PartyMismatch: [
    '发票出口商与提单发货人不一致，请核对后再提交审核',
    'The invoice exporter and bill of lading shipper must match before submission.',
    'يجب أن يتطابق اسم المصدّر في الفاتورة مع اسم الشاحن في بوليصة الشحن قبل الإرسال.'
  ],
  CheckShipper: [
    '与提单发货人「{name}」不一致',
    'Differs from the shipper on the bill of lading “{name}”',
    'لا يتطابق مع الشاحن في بوليصة الشحن «{name}»'
  ],
  CheckExporter: [
    '与发票出口商「{name}」不一致',
    'Differs from the exporter on the invoice “{name}”',
    'لا يتطابق مع المصدّر في الفاتورة «{name}»'
  ],
  CurrencyMismatch: [
    '商品币种与发票不一致',
    'Goods and invoice currencies differ',
    'عملة البضائع لا تطابق عملة الفاتورة'
  ],
  PendingLines: [
    '{count} 行商品待分柜',
    '{count} goods lines need a container',
    'عدد بنود البضائع بانتظار التوزيع: {count}'
  ],
  CompareBill: [
    '货柜{name}与提单待核对',
    'Check container {name} against the bill',
    'طابق {name} للحاوية مع البوليصة'
  ],
  MissingAmount: ['商品金额待补充', 'Missing goods amounts', 'مبالغ البضائع غير مكتملة'],
  Difference: ['发票与商品差额 {amount}', 'Invoice difference: {amount}', 'فرق الفاتورة: {amount}'],
  Pieces: ['件', 'pcs', 'قطعة'],
  RequireGoods: ['请填写商品名称', 'Enter a goods name', 'أدخل اسم البضاعة'],
  RequireBox: ['请填写柜号', 'Enter a container number', 'أدخل رقم الحاوية'],
  VatHint: [
    '未登记税号，可手动填写',
    'No tax ID on file. Enter it manually.',
    'الرقم الضريبي غير مسجل. أدخله يدويًا.'
  ],
  Input: ['请输入', 'Enter a value', 'أدخل قيمة'],
  NoSplit: ['无需分柜', 'No allocation needed', 'لا يتطلب التوزيع'],
  AwaitingSplit: ['待分柜', 'Unassigned', 'بانتظار التوزيع'],
  New: ['新增', 'Add ', 'إضافة '],
  Edit: ['编辑', 'Edit', 'تعديل'],
  Container: ['货柜', 'Container', 'حاوية'],
  Goods: ['商品', 'Goods', 'بضائع'],
  Reassign: [
    '请先重新分配该柜的商品',
    'Reassign this container’s goods first',
    'أعد توزيع بضائع الحاوية أولًا'
  ],
  HasEntries: [
    '该柜已有附件或费用',
    'This container has attachments or fees',
    'للحاوية مرفقات أو رسوم'
  ],
  Bulk: [
    '散装船无需分柜',
    'No container allocation for bulk cargo',
    'لا تتطلب البضائع السائبة توزيعًا على الحاويات'
  ],
  GoodsSum: ['商品合计', 'Goods total', 'إجمالي البضائع'],
  Sequence: ['序号', 'No.', 'الرقم'],
  Remove: ['移除', 'Remove', 'إزالة'],
  RemoveLine: ['移除此行{name}？', 'Remove this {name} row?', 'هل تريد إزالة هذا الصف من {name}؟'],
  MissingRequired: [
    '提交审核前请上传必传附件：{names}',
    'Upload required attachments before review: {names}',
    'ارفع المرفقات الإلزامية قبل المراجعة: {names}'
  ],
  DiscardQuestion: [
    '放弃未保存的修改？',
    'Discard unsaved changes?',
    'هل تريد تجاهل التغييرات غير المحفوظة؟'
  ],
  Discard: ['放弃修改', 'Discard', 'تجاهل'],
  Continue: ['继续编辑', 'Keep editing', 'متابعة التعديل'],
  Check: ['资料核对', 'Check details', 'تدقيق البيانات'],
  NoDifferences: ['当前已填资料未发现差异', 'No differences found', 'لم تُكتشف فروق'],
  BackToEdit: ['返回编辑', 'Back to editing', 'العودة للتعديل'],
  Submitted: ['海运订单已提交审核', 'Order submitted for review', 'تم إرسال الطلب للمراجعة'],
  Saved: ['海运订单已保存', 'Order saved', 'تم حفظ الطلب'],
  SaveFailed: ['保存失败，请重试', 'Could not save. Try again.', 'تعذّر الحفظ. أعد المحاولة.'],
  ReadOnlyInfo: [
    '执行中的订单的委托信息只读，可补充提单、发票、货柜和商品。',
    'While in progress, booking details are read-only. You can update the bill, invoice, containers and goods.',
    'أثناء التنفيذ تكون بيانات التكليف للقراءة فقط. يمكنك تعديل البوليصة والفاتورة والحاويات والبضائع.'
  ],
  SetupCustomer: [
    '请先在客户管理中添加并启用客户',
    'Add and enable a customer first',
    'أضف عميلًا وفعّله أولًا'
  ],
  NewOrder: ['新增海运订单', 'New sea order', 'طلب شحن بحري جديد'],
  SaveOrder: ['保存订单', 'Save order', 'حفظ الطلب'],
  BackDetails: ['返回详情', 'Back to details', 'العودة للتفاصيل'],
  NoCustomer: ['未选择客户', 'No customer selected', 'لم يتم تحديد عميل'],
  NoEntry: ['待录入', 'Not entered', 'بانتظار الإدخال'],
  Documents: ['订单资料', 'Order documents', 'مستندات الطلب'],
  SavedRefreshError: [
    '修改已保存，读取最新订单失败。请重新读取后继续编辑。',
    'Changes saved. Reload the order before editing again.',
    'حُفظت التغييرات. أعد تحميل الطلب قبل متابعة التعديل.'
  ],
  Reload: ['重新读取', 'Reload', 'إعادة التحميل'],
  Unsaved: ['未保存', 'Unsaved', 'غير محفوظ'],
  BeforeSubmit: ['提交前检查', 'Check before submitting', 'التحقق قبل الإرسال'],
  SaveChanges: ['保存修改', 'Save changes', 'حفظ التغييرات'],
  Submit: ['提交审核', 'Submit for review', 'إرسال للمراجعة'],
  CheckCount: ['{count} 项待核对', '{count} to check', 'عدد البنود المطلوب تدقيقها: {count}'],
  Booking: ['委托信息', 'Booking details', 'بيانات التكليف'],
  Plan: ['业务安排', 'Service details', 'ترتيبات الخدمة'],
  BillVoyage: ['提单与航次', 'Bill of lading and voyage', 'بوليصة الشحن والرحلة'],
  BillPorts: ['港口与清关', 'Ports and customs clearance', 'الموانئ والتخليص الجمركي'],
  BillSchedule: ['船期时间', 'Vessel schedule', 'جدول مواعيد السفينة'],
  Cargo: ['货量', 'Cargo quantities', 'كميات الشحنة'],
  Parties: ['收发货人', 'Shipper and consignee', 'الشاحن والمرسل إليه'],
  AmountAndRemark: ['金额与备注', 'Amount and remarks', 'المبلغ والملاحظات'],
  PrintWindow: [
    '请允许打开签收单打印窗口',
    'Allow pop-ups to print the receipt',
    'اسمح بالنوافذ المنبثقة لطباعة الإيصال'
  ],
  ReceiptTitle: ['海运签收单', 'Delivery receipt', 'إيصال التسليم البحري'],
  Snapshot: ['无变更快照', 'No change snapshot', 'لا توجد لقطة للتغييرات'],
  EmptyRecord: ['尚未录入', 'Not entered yet', 'لم يُسجّل بعد'],
  BookingTab: ['委托', 'Booking', 'التكليف'],
  BillTab: ['提单与申报', 'Bill and declaration', 'البوليصة والبيان'],
  EditBill: ['编辑提单', 'Edit bill', 'تعديل البوليصة'],
  AddBill: ['录入提单', 'Add bill', 'إضافة بوليصة'],
  UploadDeclaration: ['上传报关单', 'Upload declaration', 'رفع البيان'],
  InvoiceTab: ['商业发票', 'Commercial invoice', 'الفاتورة التجارية'],
  EditInvoice: ['编辑发票', 'Edit invoice', 'تعديل الفاتورة'],
  AddInvoice: ['录入发票', 'Add invoice', 'إضافة فاتورة'],
  AddGoods: ['新增商品', 'Add goods', 'إضافة بضائع'],
  AddContainer: ['新增货柜', 'Add container', 'إضافة حاوية'],
  LockNotice: [
    '请核对柜清单，再按通知逐柜操作。首次操作后锁定清单。',
    'Verify the container list before processing each notice. The first operation locks it.',
    'تحقق من قائمة الحاويات قبل تنفيذ الإشعارات. تُقفل القائمة بعد أول عملية.'
  ],
  Reschedule: ['改约 / 换车', 'Reschedule / change truck', 'تغيير الموعد أو الشاحنة'],
  Dispatch: ['出场派送', 'Dispatch from yard', 'الإرسال من الساحة'],
  Print: ['打印签收单', 'Print receipt', 'طباعة الإيصال'],
  UploadDelivery: ['上传签收凭证', 'Upload delivery receipt', 'رفع إيصال التسليم'],
  UploadReturn: ['上传还柜凭证', 'Upload return receipt', 'رفع إيصال إعادة الحاوية'],
  AddFee: ['录费', 'Add fee', 'إضافة رسوم'],
  RequiredDocs: ['审核必需资料', 'Required for review', 'مطلوب للمراجعة'],
  Extracted: ['已提取', 'Extracted', 'تم الاستخراج'],
  WaitingExtract: ['待提取', 'Pending extraction', 'بانتظار الاستخراج'],
  History: ['操作轨迹', 'Activity history', 'سجل العمليات'],
  Reference: ['参考项目', 'Suggested items', 'البنود المقترحة'],
  ClearDeliver: ['清关派送', 'Clearance and delivery', 'تخليص وتوصيل'],
  ClearOnly: ['仅清关', 'Clearance only', 'تخليص فقط'],
  Waybill: ['提单', 'Bill', 'البوليصة'],
  InvoiceTitle: ['发票', 'Invoice', 'الفاتورة'],
  Data: ['资料', 'Documents', 'مستندات'],
  OrderCosts: ['订单费用', 'Order fees', 'رسوم الطلب'],
  ReviewPassed: ['已通过', 'Approved', 'مقبول'],
  Costs: ['费用', 'Fees', 'الرسوم'],
  DeliveryHeading: ['海运派送签收单 / Delivery Receipt', 'Delivery receipt', 'إيصال التسليم'],
  DeliveryFooter: [
    '收货人签字 / Signature ____________________     日期 / Date ______________',
    'Signature ____________________     Date ______________',
    'توقيع المستلم ____________________     التاريخ ______________'
  ],
  Receive: ['应收', 'Receivable', 'مستحقات لنا'],
  Pay: ['应付', 'Payable', 'مستحقات علينا'],
  SelfPickup: ['客户自提', 'Customer pickup', 'استلام العميل'],
  Arrange: ['我方约车', 'We arrange transport', 'نرتب النقل'],
  OwnClearance: ['我方清关', 'In-house clearance', 'تخليص داخلي'],
  Outsource: ['仅外包清关', 'Outsource clearance only', 'إسناد التخليص فقط'],
  OutsourceAll: ['第三方整段操作', 'Third-party handling', 'تنفيذ طرف ثالث بالكامل'],
  Approve: ['通过', 'Approve', 'موافقة'],
  Reject: ['退回', 'Return', 'إرجاع'],
  BoxCsv: ['海运货柜.csv', 'containers.csv', 'الحاويات.csv'],
  OrderCsv: ['海运订单.csv', 'sea-orders.csv', 'الطلبات-البحرية.csv']
} as const
export function seaText(key: keyof typeof texts, params?: Parameters) {
  const { base, t } = getLanguage()
  const index = base === 'ar' ? 2 : base === 'en' ? 1 : 0
  return formatText(t('Order.Sea', key, texts[key][index]), params)
}
