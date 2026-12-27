import useLanguage from '@shared/i18n/useLanguage'
const labels = {
  providers: ['AI 服务商', 'AI providers', 'مزودو الذكاء الاصطناعي'],
  providerCode: ['服务商编码', 'Provider code', 'رمز المزود'],
  display: ['显示名称', 'Display name', 'الاسم المعروض'],
  protocol: ['接口协议', 'Protocol', 'البروتوكول'],
  url: ['服务地址', 'Base URL', 'عنوان الخدمة'],
  timeout: ['超时（秒）', 'Timeout (seconds)', 'المهلة بالثواني'],
  check: ['测试连接', 'Test connection', 'اختبار الاتصال'],
  tested: ['模型列表连接成功', 'Model list available', 'تم الاتصال بقائمة النماذج'],
  keyTip: [
    '密钥仅用于服务端调用。留空保留原密钥，修改地址时须重新输入。测试连接只查询模型列表。',
    'Leave blank to keep the key. Changing the URL requires a new key. Tests only list models.',
    'اتركه فارغاً للاحتفاظ بالمفتاح. أدخله عند تغيير العنوان. الاختبار يطلب قائمة النماذج فقط.'
  ],
  temperature: ['温度', 'Temperature', 'درجة الحرارة'],
  tokens: ['最大输出 Token', 'Maximum output tokens', 'الحد الأقصى لرموز الإخراج'],
  thinking: ['关闭深度思考', 'Disable thinking', 'تعطيل التفكير'],
  extra: ['扩展参数（JSON）', 'Extra parameters (JSON)', 'معلمات إضافية (JSON)'],
  providerSearch: ['编码、名称、服务地址', 'Code, name or URL', 'الرمز أو الاسم أو العنوان'],
  pendingReview: ['待审核', 'Pending review', 'بانتظار المراجعة'],
  profile: ['识别方案管理', 'Recognition profiles', 'ملفات التعرف'],
  profileCode: ['方案编码', 'Profile code', 'رمز الملف'],
  ocrAction: ['识别分类编码', 'OCR category', 'فئة التعرف'],
  actionCode: ['处理程序', 'Handler', 'المعالج'],
  matchRule: ['匹配规则', 'Match rules', 'قواعد المطابقة'],
  ocrCheckRule: ['校验规则', 'Validation rules', 'قواعد التحقق'],
  ocrPrompt: ['补充提示词', 'Additional instructions', 'تعليمات إضافية'],
  isDefault: ['默认方案', 'Default profile', 'الملف الافتراضي'],
  version: ['版本', 'Version', 'الإصدار'],
  priority: ['优先级', 'Priority', 'الأولوية'],
  profileName: ['方案名称', 'Profile name', 'اسم الملف'],
  profileTip: [
    '保存会发布新版本。请编辑最新版本，默认方案使用空匹配规则 {}。',
    'Saving publishes a version. Edit the latest version. Use {} for defaults.',
    'ينشر الحفظ إصداراً. عدّل أحدث إصدار واستخدم {} للملف الافتراضي.'
  ],
  matchType: ['匹配方式及依据', 'Match and reason', 'الاختيار والسبب'],
  profileRemark: ['备注', 'Remarks', 'ملاحظات'],
  model: ['AI 模型管理', 'AI models', 'نماذج الذكاء الاصطناعي'],
  price: ['AI模型价格', 'AI model pricing', 'أسعار نماذج الذكاء الاصطناعي'],
  record: ['AI识别记录', 'AI recognition history', 'سجل التعرف بالذكاء الاصطناعي'],
  usage: ['AI 费用统计', 'AI costs', 'تكاليف الذكاء الاصطناعي'],
  code: ['模型编码', 'Model code', 'رمز النموذج'],
  provider: ['服务商', 'Provider', 'المزود'],
  modelName: ['模型名称', 'Model name', 'اسم النموذج'],
  currency: ['币种', 'Currency', 'العملة'],
  enabled: ['已启用', 'Enabled', 'مفعل'],
  disabled: ['已停用', 'Disabled', 'معطل'],
  createTime: ['创建时间', 'Created', 'وقت الإنشاء'],
  status: ['状态', 'Status', 'الحالة'],
  maxInputTokens: ['输入上限 (Token)', 'Input limit (tokens)', 'حد الإدخال'],
  inputPrice: ['输入单价 / 百万', 'Input / million', 'سعر الإدخال لكل مليون'],
  outputPrice: ['输出单价 / 百万', 'Output / million', 'سعر الإخراج لكل مليون'],
  appId: ['应用 ID', 'App ID', 'معرف التطبيق'],
  businessId: ['业务 ID', 'Business ID', 'معرف السجل'],
  attnType: ['单据类型', 'Document type', 'نوع المستند'],
  sourceType: ['业务来源', 'Source', 'المصدر'],
  creatorNic: ['创建人', 'Creator', 'المنشئ'],
  attemptCount: ['尝试次数', 'Attempts', 'المحاولات'],
  errorCode: ['错误代码', 'Error code', 'رمز الخطأ'],
  queued: ['排队中', 'Queued', 'في الانتظار'],
  processing: ['识别中', 'Processing', 'قيد المعالجة'],
  success: ['识别成功', 'Recognized', 'تم التعرف'],
  failed: ['失败', 'Failed', 'فشل'],
  applied: ['已采用', 'Applied', 'تم الاعتماد'],
  invalid: ['已失效', 'Invalidated', 'غير صالح'],
  detail: ['查看详情', 'Details', 'التفاصيل'],
  result: ['识别结果', 'Result', 'النتيجة'],
  validation: ['校验信息', 'Validation', 'التحقق'],
  recognitionId: ['任务 ID', 'Task ID', 'معرف المهمة'],
  attemptNo: ['调用序号', 'Attempt', 'رقم المحاولة'],
  inputTokens: ['输入 Token', 'Input tokens', 'رموز الإدخال'],
  outputTokens: ['输出 Token', 'Output tokens', 'رموز الإخراج'],
  totalTokens: ['合计 Token', 'Total tokens', 'إجمالي الرموز'],
  totalAmount: ['预估费用', 'Estimated cost', 'التكلفة التقديرية'],
  durationMs: ['耗时 (ms)', 'Duration (ms)', 'المدة (مللي ثانية)'],
  pending: ['结果未知', 'Unknown', 'غير معروف'],
  ok: ['成功', 'Success', 'نجاح'],
  calls: ['调用次数', 'Calls', 'الاستدعاءات'],
  unpriced: ['费用待核对', 'Unpriced', 'غير مسعّر'],
  unit: [
    '按每百万 Token 计价。输入量决定整次请求的价格档位。',
    'Prices are per million tokens. Input size selects the tier for the entire call.',
    'الأسعار لكل مليون رمز. يحدد حجم الإدخال شريحة الطلب بالكامل.'
  ],
  month: ['月份', 'Month', 'الشهر'],
  deletePrice: [
    '确认删除此价格档？历史费用不受影响。',
    'Delete this tier? Past charges are unchanged.',
    'حذف هذه الشريحة؟ لن تتغير التكاليف السابقة.'
  ],
  keyword: ['模型名称、服务商或编码', 'Model, provider or code', 'النموذج أو المزود أو الرمز'],
  findRecord: [
    '任务、业务 ID、单据类型或创建人',
    'Task, business ID, document or creator',
    'المهمة أو رقم السجل أو المستند أو المنشئ'
  ],
  findUsage: [
    '任务 ID、模型、服务商或单据类型',
    'Task ID, model, provider or document',
    'رقم المهمة أو النموذج أو المزود أو المستند'
  ],
  modelTip: [
    '编码与单据路由关联。新模型请先配置价格，再启用。',
    'Codes are used for routing. Set prices before enabling a new model.',
    'يُستخدم الرمز للتوجيه. عيّن الأسعار قبل التفعيل.'
  ],
  none: ['暂无调用', 'No calls', 'لا توجد استدعاءات']
}
export type Label = keyof typeof labels
export function useAiText() {
  const { t, base, ui, timeZone } = useLanguage()
  const lang = base === 'ar' ? 2 : base === 'en' ? 1 : 0
  const text = (key: Label) => t('Page.OcrAi', key, labels[key][lang])
  const statuses = [
    text('queued'),
    text('processing'),
    text('success'),
    text('failed'),
    text('applied')
  ]
  return { text, ui, statuses, base, timeZone }
}
export function amount(n: number | null) {
  return n == null ? '—' : n.toFixed(8).replace(/(\.\d{2,}?)0+$/, '$1')
}
