export const masarLabels: Record<string, [string, string, string]> = {
  Pending: ['尚未上网', 'Not online yet', 'لم يظهر بعد'],
  Confirm: [
    '已上网，请核对时间并登记',
    'Online. Verify the time and register',
    'تم الظهور، تحقق من الوقت وسجّل'
  ],
  Multiple: ['多条匹配，请人工核实', 'Multiple matches', 'نتائج متعددة'],
  MissingTime: [
    '时间或时区不明确',
    'Time or offset unknown',
    'الوقت أو المنطقة الزمنية غير معروفة'
  ],
  Invalid: ['请修正提单号', 'Correct the bill number', 'صحح رقم البوليصة'],
  Mismatch: ['提单身份不匹配', 'Bill mismatch', 'البوليصة غير مطابقة'],
  Limited: ['查询限流', 'Rate limited', 'تم تقييد الطلبات'],
  Timeout: ['查询超时', 'Timed out', 'انتهت المهلة'],
  Unauthorized: ['授权失效，已暂停', 'Authorization expired', 'انتهى التفويض'],
  Unknown: ['响应异常，已暂停', 'Unexpected response', 'استجابة غير متوقعة'],
  Unavailable: ['服务不可用', 'Unavailable', 'الخدمة غير متاحة'],
  Documents: ['请补齐附件及审核', 'Complete document review', 'استكمل مراجعة المستندات'],
  Costs: ['请核对必缴费用', 'Check required fees', 'تحقق من الرسوم المطلوبة'],
  Blocked: ['登记受阻，请核对订单', 'Check order before registration', 'تحقق من الطلب قبل التسجيل'],
  Registered: ['登记成功', 'Registered', 'تم التسجيل']
}
