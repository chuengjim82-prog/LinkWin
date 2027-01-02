import useLanguage from '@shared/i18n/useLanguage'
const labels: Record<string, string[]> = {
  page: ['消息管理', 'Message management', 'إدارة الرسائل'],
  app: ['所属应用', 'Application', 'التطبيق'],
  global: ['所有应用可读', 'Across all apps', 'جميع التطبيقات'],
  kind: ['消息类型', 'Type', 'النوع'],
  priority: ['优先级', 'Priority', 'الأولوية'],
  title: ['消息标题', 'Title', 'العنوان'],
  content: ['消息内容', 'Message', 'المحتوى'],
  biz: ['业务单号', 'Reference', 'رقم المعاملة'],
  sender: ['发送人', 'Sender', 'المرسل'],
  time: ['发送时间', 'Sent', 'وقت الإرسال'],
  count: ['接收人数', 'Recipients', 'المستلمون'],
  read: ['已读', 'Read', 'مقروء'],
  unread: ['未读', 'Unread', 'غير مقروء'],
  handled: ['已处理', 'Handled', 'تمت المعالجة'],
  removed: ['已删除', 'Deleted', 'محذوف'],
  no: ['否', 'No', 'لا'],
  details: ['查看详情', 'Details', 'التفاصيل'],
  receivers: ['接收明细', 'Recipients', 'تفاصيل الاستلام'],
  receiver: ['接收人', 'Recipient', 'المستلم'],
  start: ['开始日期', 'Start date', 'من'],
  end: ['结束日期', 'End date', 'إلى'],
  search: ['查询', 'Search', 'بحث'],
  reset: ['重置', 'Reset', 'إعادة ضبط'],
  keyword: [
    '标题、正文、编码或单号',
    'Title, text, code or reference',
    'العنوان أو النص أو الرمز أو الرقم'
  ],
  code: ['消息编码', 'Code', 'الرمز'],
  valid: ['有效期', 'Validity', 'الصلاحية'],
  forever: ['长期有效', 'No expiry', 'بلا انتهاء'],
  error: ['加载失败，请重试', 'Could not load. Retry.', 'تعذر التحميل، أعد المحاولة'],
  retry: ['重试', 'Retry', 'إعادة المحاولة'],
  type1: ['系统', 'System', 'النظام'],
  type2: ['业务', 'Business', 'الأعمال'],
  type3: ['待办', 'To-do', 'المهام'],
  type4: ['预警', 'Alert', 'تنبيه'],
  type5: ['公告', 'Announcement', 'إعلان'],
  p1: ['普通', 'Normal', 'عادية'],
  p2: ['重要', 'Important', 'مهمة'],
  p3: ['紧急', 'Urgent', 'عاجلة'],
  publish: ['发布公告', 'Publish announcement', 'نشر إعلان'],
  notify: ['发送通知', 'Send notification', 'إرسال إشعار'],
  send: ['确认发送', 'Confirm send', 'تأكيد الإرسال'],
  preview: ['预览', 'Preview', 'معاينة'],
  back: ['返回编辑', 'Edit', 'تعديل'],
  sent: ['发送成功', 'Sent', 'تم الإرسال'],
  users: ['指定用户', 'Users', 'المستخدمون'],
  roles: ['功能角色', 'Roles', 'الأدوار'],
  departments: ['部门', 'Departments', 'الأقسام'],
  all: ['全部有效用户', 'All active users', 'جميع المستخدمين النشطين'],
  pick: ['指定接收人', 'Select recipients', 'اختيار المستلمين'],
  required: [
    '请至少选择一个用户、角色或部门',
    'Select a user, role or department',
    'اختر مستخدماً أو دوراً أو قسماً'
  ],
  scope: ['接收范围', 'Audience', 'المستلمون'],
  hint: [
    '按所选应用的有效授权去重发送，部门仅含直属成员。',
    'Eligible recipients receive one copy. Departments include direct members only.',
    'تصل نسخة واحدة لكل مستلم مؤهل. تشمل الأقسام الأعضاء المباشرين فقط.'
  ],
  broadcast: [
    '将向所选范围内的全部有效用户发送。',
    'This will reach every active user in scope.',
    'سيتم الإرسال لجميع المستخدمين النشطين ضمن النطاق.'
  ],
  select: ['输入名称搜索', 'Search by name', 'البحث بالاسم'],
  failed: ['发送未确认，可重试', 'Delivery unconfirmed. Retry.', 'لم يتأكد الإرسال، أعد المحاولة']
}
export function useText() {
  const { base, t } = useLanguage()
  return (key: string) =>
    t('Msg.Manage', key, labels[key]?.[base === 'ar' ? 2 : base === 'en' ? 1 : 0] ?? key)
}
export type Text = ReturnType<typeof useText>
export function options(text: Text, key: string, n: number) {
  return Array.from({ length: n }, (_, i) => ({ value: i + 1, label: text(key + (i + 1)) }))
}
