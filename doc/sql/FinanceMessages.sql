USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRAN;
DECLARE @uid int,@nic varchar(50),@now datetime=SYSUTCDATETIME();
SELECT TOP(1) @uid=Id,@nic=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id;
DECLARE @messages TABLE(Code int PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @messages VALUES
(52103,N'账户不可用或可用余额不足',N'Account inactive or insufficient available funds',N'الحساب غير نشط أو الرصيد المتاح غير كاف'),
(52106,N'请选择不同的目标账户',N'Select a different target account',N'اختر حسابا آخر'),
(52107,N'无权操作该账户或账户未启用',N'Check the assigned operator and account status',N'تحقق من الموظف وحالة الحساب'),
(52108,N'重复请求的内容不一致',N'Request content changed',N'تغيرت بيانات الطلب'),
(52109,N'请核对目标账户、币种及到账金额',N'Check target account, currency and amount',N'تحقق من الحساب والعملة والمبلغ'),
(52110,N'收支项目不可用',N'Inactive cash category',N'بند غير نشط'),
(52202,N'公司财务设置不可用',N'Company settings are inactive',N'إعدادات الشركة غير نشطة'),
(52203,N'请同步有效供应商后重试',N'Sync the active supplier first',N'زامن المورد النشط أولا'),
(52204,N'本方向存在核销、对账或付款占用，不能反确认',N'Clear allocations, statements and payments before reopening',N'عالج التسويات والكشوف والمدفوعات قبل إعادة الفتح'),
(52205,N'存在未冲销的旧确认版本',N'Reverse the earlier version first',N'اعكس الإصدار السابق أولا'),
(52206,N'缺少有效往来方或币种',N'Missing active party or currency',N'الطرف أو العملة غير متاح'),
(52207,N'来源明细与金额不符',N'Bill lines do not match totals',N'البنود لا تطابق الإجمالي'),
(52208,N'同一付款存在多笔候选费用',N'Multiple candidates for one payment',N'توجد عدة بنود لنفس الدفعة'),
(52301,N'检查公司权限、日期和凭证',N'Check company access, date and evidence',N'تحقق من صلاحية الشركة والتاريخ والإثبات'),
(52302,N'请稍后重试',N'Please retry shortly',N'أعد المحاولة لاحقا'),
(52303,N'请求内容已变更',N'Request content changed',N'تغيرت بيانات الطلب'),
(52305,N'付款金额无效',N'Invalid payment amount',N'مبلغ الدفع غير صحيح'),
(52306,N'应付余额不足或存在已付待核验',N'Insufficient payable balance or payment pending review',N'الرصيد غير كاف أو الدفع قيد المراجعة'),
(52307,N'请先完成供应商对账',N'Check supplier reconciliation and advance permission',N'تحقق من مطابقة المورد وصلاحية الدفع المسبق'),
(52308,N'未允许预付',N'Advance not permitted',N'الدفع المسبق غير مسموح'),
(52309,N'请核对供应商和币种',N'Check supplier and currency',N'تحقق من المورد والعملة'),
(52310,N'付款单不可用',N'Payment order unavailable',N'أمر الدفع غير متاح'),
(52311,N'当前付款单不能直接取消',N'Cannot cancel this payment order directly',N'لا يمكن إلغاء أمر الدفع مباشرة'),
(52312,N'制单人不能自审或可审批余额不足',N'Self approval or invalid amount',N'اعتماد ذاتي أو مبلغ غير صالح'),
(52313,N'请核对收款账户',N'Check the beneficiary account',N'تحقق من حساب المستفيد'),
(52314,N'资金账户余额不足或不可用',N'Insufficient balance or account unavailable',N'الرصيد غير كاف أو الحساب غير متاح'),
(52315,N'冻结记录不可释放',N'Cannot release this reserve',N'لا يمكن تحرير الحجز'),
(52316,N'超出应付金额',N'Amount exceeds the outstanding balance',N'المبلغ يتجاوز الرصيد المستحق'),
(52317,N'请核对垫付员工、费用及冻结金额',N'Check employee, fee and reserved funds',N'تحقق من الموظف والرسوم والمبلغ المحجوز'),
(52318,N'请核对出纳、冻结记录和可执行金额',N'Check cashier, reserve and available amount',N'تحقق من أمين الصندوق والحجز والرصيد'),
(52319,N'应付已占用',N'Payable already allocated',N'تم تخصيص المبلغ المستحق'),
(52320,N'业务费用已变更',N'Order fee changed',N'تغيرت رسوم الطلب'),
(52321,N'请核对客户和收款金额',N'Check customer and receipt amount',N'تحقق من العميل ومبلغ القبض'),
(52322,N'收款账户无效',N'Invalid receiving account',N'حساب الاستلام غير صالح'),
(52323,N'款项已认领或客户无效',N'Already claimed or invalid customer',N'تم تحديد العميل مسبقا أو العميل غير صالح'),
(52324,N'请核对两端金额',N'Check both amounts',N'تحقق من المبلغين'),
(52325,N'往来明细余额不足或已占用',N'Insufficient or reserved balance',N'الرصيد غير كاف أو محجوز'),
(52326,N'请核对关联单位、可用金额和币种',N'Check the linked parties, available amount and currencies',N'تحقق من الأطراف والرصيد والعملات'),
(52327,N'核销记录不可撤销',N'Cannot reverse this allocation',N'لا يمكن إلغاء هذه التسوية'),
(52328,N'对账明细重复、归属不符或金额超限',N'Duplicate, unrelated or excessive statement amounts',N'بنود مكررة أو غير مرتبطة أو مبلغ زائد'),
(52329,N'对账反馈金额无效',N'Invalid confirmed amount',N'المبلغ المؤكد غير صحيح'),
(52330,N'请由指定对账人操作',N'Assigned reconciler required',N'يتطلب مسؤول المطابقة المحدد'),
(52331,N'没有可导入的银行流水',N'No bank entries to import',N'لا توجد حركات للاستيراد'),
(52332,N'银行交易号重复但内容不一致',N'Conflicting bank transaction IDs',N'تعارض في أرقام الحركات'),
(52333,N'流水已处理',N'Bank entry already processed',N'تمت معالجة الحركة'),
(52334,N'勾对方向、账户或可用余额不符',N'Check account, direction and available amount',N'تحقق من الحساب والاتجاه والمبلغ'),
(52335,N'勾对记录无效',N'Invalid matching record',N'سجل المطابقة غير صالح'),
(52209,N'请由财务系统登记付款',N'Record payments in Finance',N'سجل الدفع في النظام المالي');
INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT Id,0,2,'Order.Finance',N'订单财务',10,0,@uid,@nic,@now FROM dbo.tb_Auth_AppsInfo app
 WHERE AppsCode='BZSS' AND IsDeleted=0 AND NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WITH(UPDLOCK,HOLDLOCK)
 WHERE a.AppsId=app.Id AND a.AreaCode='Order.Finance' AND a.AreaType=2 AND a.IsDeleted=0);
SELECT m.*,a.Id AreaId,CONCAT('E',m.Code) TextCode INTO #financeMessages FROM @messages m
JOIN dbo.tb_Auth_AppsInfo app ON app.AppsCode=IIF(m.Code BETWEEN 52202 AND 52209,'BZSS','FMIS') AND app.IsDeleted=0
JOIN dbo.tb_Basc_LangArea a ON a.AppsId=app.Id AND a.AreaType=2 AND a.IsDeleted=0
    AND a.AreaCode=IIF(app.AppsCode='BZSS','Order.Finance','Base.FinanceData');
IF (SELECT COUNT(*) FROM #financeMessages)<>(SELECT COUNT(*) FROM @messages) THROW 52403,N'语言模块异常',1;
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT m.AreaId,m.TextCode,m.TextCode,m.Zh,0,0,@uid,@nic,@now FROM #financeMessages m WHERE NOT EXISTS(
 SELECT 1 FROM dbo.tb_Basc_LangItem t WITH(UPDLOCK,HOLDLOCK) WHERE t.AreaId=m.AreaId AND t.TextCode=m.TextCode AND t.IsDeleted=0);
INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT t.Id,l.Id,IIF(l.LangCode='ar',m.Ar,m.En),0,@uid,@nic,@now FROM #financeMessages m
JOIN dbo.tb_Basc_LangItem t ON t.AreaId=m.AreaId AND t.TextCode=m.TextCode AND t.IsDeleted=0
JOIN dbo.tb_Basc_Language l ON l.LangCode IN ('en','ar') AND l.IsDeleted=0
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText x WITH(UPDLOCK,HOLDLOCK) WHERE x.LangItemId=t.Id AND x.LanguageId=l.Id AND x.IsDeleted=0);
DROP TABLE #financeMessages;
COMMIT;
