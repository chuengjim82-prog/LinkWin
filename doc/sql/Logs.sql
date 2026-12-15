IF DB_NAME() <> N'LinkWinLogs' THROW 51000, 'Expected LinkWinLogs', 1;
SET XACT_ABORT ON;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Logs_Login', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_Login (
        [Id] bigint IDENTITY PRIMARY KEY,
        [EventId] uniqueidentifier NOT NULL UNIQUE DEFAULT NEWID(),
        [TraceId] varchar(64) NOT NULL,
        [ServiceName] varchar(100) NOT NULL,
        [AppsId] bigint NULL,
        [AppsCode] varchar(50) NULL,
        [AppsName] nvarchar(100) NULL,
        [UserId] bigint NULL,
        [UserName] nvarchar(128) NULL,
        [NickName] nvarchar(100) NULL,
        [SessionId] uniqueidentifier NULL,
        [ClientIp] varchar(45) NULL,
        [CreateTime] datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        [Remark] nvarchar(500) NULL,
        [LoginType] varchar(32) NOT NULL,
        [LoginTime] datetime2(3) NOT NULL,
        [IsSuccess] bit NOT NULL,
        [FailReason] nvarchar(500) NULL,
        [BrowserName] varchar(50) NULL,
        [OsName] varchar(50) NULL,
        [DeviceType] varchar(30) NULL,
        [UserAgent] nvarchar(1000) NULL
    );
    CREATE INDEX IX_Logs_Login_CreateTime ON dbo.tb_Logs_Login(CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Login_AppsId ON dbo.tb_Logs_Login(AppsId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Login_UserId ON dbo.tb_Logs_Login(UserId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Login_TraceId ON dbo.tb_Logs_Login(TraceId, CreateTime DESC, Id DESC);
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录日志','SCHEMA','dbo','TABLE','tb_Logs_Login';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'事件编号','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','EventId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求追踪号','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','TraceId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'服务','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','ServiceName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用ID','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','AppsId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用编码','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','AppsCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用名称','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','AppsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'用户ID','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','UserId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录账号','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','UserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'昵称','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','NickName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'会话编号','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','SessionId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端IP','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','ClientIp';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'创建时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','CreateTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'备注','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','Remark';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录类型','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','LoginType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','LoginTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'是否成功','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','IsSuccess';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'失败原因','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','FailReason';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'浏览器','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','BrowserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作系统','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','OsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'设备类型','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','DeviceType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端标识','SCHEMA','dbo','TABLE','tb_Logs_Login','COLUMN','UserAgent';
END;
IF OBJECT_ID('dbo.tb_Logs_Access', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_Access (
        [Id] bigint IDENTITY PRIMARY KEY,
        [EventId] uniqueidentifier NOT NULL UNIQUE DEFAULT NEWID(),
        [TraceId] varchar(64) NOT NULL,
        [ServiceName] varchar(100) NOT NULL,
        [AppsId] bigint NULL,
        [AppsCode] varchar(50) NULL,
        [AppsName] nvarchar(100) NULL,
        [UserId] bigint NULL,
        [UserName] nvarchar(128) NULL,
        [NickName] nvarchar(100) NULL,
        [SessionId] uniqueidentifier NULL,
        [ClientIp] varchar(45) NULL,
        [CreateTime] datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        [Remark] nvarchar(500) NULL,
        [RequestMethod] varchar(10) NOT NULL,
        [RequestHost] nvarchar(255) NULL,
        [RequestPath] nvarchar(1000) NOT NULL,
        [RequestQuery] nvarchar(max) NULL,
        [RequestBody] nvarchar(max) NULL,
        [ContentType] varchar(150) NULL,
        [ContentLength] bigint NULL,
        [ControllerName] nvarchar(100) NULL,
        [ActionName] nvarchar(100) NULL,
        [Referer] nvarchar(1000) NULL,
        [UserAgent] nvarchar(1000) NULL,
        [BrowserName] varchar(50) NULL,
        [BrowserVersion] varchar(50) NULL,
        [OsName] varchar(50) NULL,
        [DeviceType] varchar(30) NULL,
        [IpAddress] nvarchar(200) NULL,
        [IsAuthenticated] bit NOT NULL,
        [RequestTime] datetime2(3) NOT NULL,
        [ResponseTime] datetime2(3) NOT NULL,
        [StatusCode] int NOT NULL,
        [ResultCode] int NULL,
        [ResultMessage] nvarchar(500) NULL,
        [IsSuccess] bit NOT NULL,
        [ElapsedMs] bigint NOT NULL,
        [ResponseLength] bigint NULL
    );
    CREATE INDEX IX_Logs_Access_CreateTime ON dbo.tb_Logs_Access(CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Access_AppsId ON dbo.tb_Logs_Access(AppsId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Access_UserId ON dbo.tb_Logs_Access(UserId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Access_TraceId ON dbo.tb_Logs_Access(TraceId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Access_ClientIp ON dbo.tb_Logs_Access(ClientIp, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Access_IsSuccess ON dbo.tb_Logs_Access(IsSuccess, CreateTime DESC, Id DESC);
    EXEC sys.sp_addextendedproperty N'MS_Description',N'访问日志','SCHEMA','dbo','TABLE','tb_Logs_Access';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'事件编号','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','EventId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求追踪号','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','TraceId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'服务','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ServiceName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用ID','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','AppsId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用编码','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','AppsCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用名称','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','AppsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'用户ID','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','UserId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录账号','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','UserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'昵称','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','NickName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'会话编号','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','SessionId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端IP','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ClientIp';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'创建时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','CreateTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'备注','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','Remark';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求方式','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestMethod';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主机','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestHost';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求路径','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestPath';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'查询参数','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestQuery';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求内容','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestBody';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'内容类型','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ContentType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求字节','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ContentLength';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'控制器','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ControllerName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'动作','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ActionName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'来源路径','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','Referer';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端标识','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','UserAgent';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'浏览器','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','BrowserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'浏览器版本','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','BrowserVersion';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作系统','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','OsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'设备类型','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','DeviceType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'IP归属地','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','IpAddress';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'是否登录','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','IsAuthenticated';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','RequestTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'响应时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ResponseTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'HTTP状态','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','StatusCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务码','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ResultCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'返回消息','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ResultMessage';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'是否成功','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','IsSuccess';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'耗时毫秒','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ElapsedMs';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'响应字节','SCHEMA','dbo','TABLE','tb_Logs_Access','COLUMN','ResponseLength';
END;
IF OBJECT_ID('dbo.tb_Logs_Operation', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_Operation (
        [Id] bigint IDENTITY PRIMARY KEY,
        [EventId] uniqueidentifier NOT NULL UNIQUE DEFAULT NEWID(),
        [TraceId] varchar(64) NOT NULL,
        [ServiceName] varchar(100) NOT NULL,
        [AppsId] bigint NULL,
        [AppsCode] varchar(50) NULL,
        [AppsName] nvarchar(100) NULL,
        [UserId] bigint NULL,
        [UserName] nvarchar(128) NULL,
        [NickName] nvarchar(100) NULL,
        [SessionId] uniqueidentifier NULL,
        [ClientIp] varchar(45) NULL,
        [CreateTime] datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        [Remark] nvarchar(500) NULL,
        [ModuleName] nvarchar(100) NULL,
        [OperationType] varchar(40) NOT NULL,
        [OperationName] nvarchar(150) NOT NULL,
        [BusinessId] nvarchar(100) NULL,
        [BusinessNo] nvarchar(100) NULL,
        [OperationContent] nvarchar(max) NULL,
        [IsSuccess] bit NOT NULL,
        [ResultMessage] nvarchar(500) NULL
    );
    CREATE INDEX IX_Logs_Operation_CreateTime ON dbo.tb_Logs_Operation(CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Operation_AppsId ON dbo.tb_Logs_Operation(AppsId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Operation_UserId ON dbo.tb_Logs_Operation(UserId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Operation_TraceId ON dbo.tb_Logs_Operation(TraceId, CreateTime DESC, Id DESC);
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作日志','SCHEMA','dbo','TABLE','tb_Logs_Operation';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'事件编号','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','EventId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求追踪号','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','TraceId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'服务','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','ServiceName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用ID','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','AppsId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用编码','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','AppsCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用名称','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','AppsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'用户ID','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','UserId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录账号','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','UserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'昵称','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','NickName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'会话编号','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','SessionId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端IP','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','ClientIp';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'创建时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','CreateTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'备注','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','Remark';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'模块','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','ModuleName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作类型','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','OperationType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作名称','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','OperationName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务ID','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','BusinessId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务编号','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','BusinessNo';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'操作说明','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','OperationContent';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'是否成功','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','IsSuccess';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'结果消息','SCHEMA','dbo','TABLE','tb_Logs_Operation','COLUMN','ResultMessage';
END;
IF OBJECT_ID('dbo.tb_Logs_Exception', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_Exception (
        [Id] bigint IDENTITY PRIMARY KEY,
        [EventId] uniqueidentifier NOT NULL UNIQUE DEFAULT NEWID(),
        [TraceId] varchar(64) NOT NULL,
        [ServiceName] varchar(100) NOT NULL,
        [AppsId] bigint NULL,
        [AppsCode] varchar(50) NULL,
        [AppsName] nvarchar(100) NULL,
        [UserId] bigint NULL,
        [UserName] nvarchar(128) NULL,
        [NickName] nvarchar(100) NULL,
        [SessionId] uniqueidentifier NULL,
        [ClientIp] varchar(45) NULL,
        [CreateTime] datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        [Remark] nvarchar(500) NULL,
        [ExceptionType] nvarchar(255) NOT NULL,
        [ExceptionMessage] nvarchar(1000) NULL,
        [StackTrace] nvarchar(max) NULL,
        [InnerException] nvarchar(max) NULL,
        [RequestPath] nvarchar(1000) NULL,
        [ControllerName] nvarchar(100) NULL,
        [ActionName] nvarchar(100) NULL
    );
    CREATE INDEX IX_Logs_Exception_CreateTime ON dbo.tb_Logs_Exception(CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Exception_AppsId ON dbo.tb_Logs_Exception(AppsId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Exception_UserId ON dbo.tb_Logs_Exception(UserId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_Exception_TraceId ON dbo.tb_Logs_Exception(TraceId, CreateTime DESC, Id DESC);
    EXEC sys.sp_addextendedproperty N'MS_Description',N'异常日志','SCHEMA','dbo','TABLE','tb_Logs_Exception';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'事件编号','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','EventId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求追踪号','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','TraceId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'服务','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ServiceName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用ID','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','AppsId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用编码','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','AppsCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用名称','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','AppsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'用户ID','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','UserId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录账号','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','UserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'昵称','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','NickName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'会话编号','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','SessionId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端IP','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ClientIp';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'创建时间UTC','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','CreateTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'备注','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','Remark';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'异常类型','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ExceptionType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'异常说明','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ExceptionMessage';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'异常堆栈','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','StackTrace';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'内部异常','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','InnerException';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求路径','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','RequestPath';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'控制器','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ControllerName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'动作','SCHEMA','dbo','TABLE','tb_Logs_Exception','COLUMN','ActionName';
END;
IF OBJECT_ID('dbo.tb_Logs_DataChange', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_DataChange (
        [Id] bigint IDENTITY PRIMARY KEY,
        [EventId] uniqueidentifier NOT NULL UNIQUE DEFAULT NEWID(),
        [TraceId] varchar(64) NOT NULL,
        [ServiceName] varchar(100) NOT NULL,
        [AppsId] bigint NULL,
        [AppsCode] varchar(50) NULL,
        [AppsName] nvarchar(100) NULL,
        [UserId] bigint NULL,
        [UserName] nvarchar(128) NULL,
        [NickName] nvarchar(100) NULL,
        [SessionId] uniqueidentifier NULL,
        [ClientIp] varchar(45) NULL,
        [CreateTime] datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        [Remark] nvarchar(500) NULL,
        [DatabaseName] nvarchar(128) NOT NULL,
        [TableName] nvarchar(128) NOT NULL,
        [TableDesc] nvarchar(128) NULL,
        [RecordId] nvarchar(100) NULL,
        [ChangeType] varchar(32) NOT NULL,
        [BeforeData] nvarchar(max) NULL,
        [AfterData] nvarchar(max) NULL,
        [ChangedFields] nvarchar(max) NULL
    );
    CREATE INDEX IX_Logs_DataChange_CreateTime ON dbo.tb_Logs_DataChange(CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_DataChange_AppsId ON dbo.tb_Logs_DataChange(AppsId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_DataChange_UserId ON dbo.tb_Logs_DataChange(UserId, CreateTime DESC, Id DESC);
    CREATE INDEX IX_Logs_DataChange_TraceId ON dbo.tb_Logs_DataChange(TraceId, CreateTime DESC, Id DESC);
    EXEC sys.sp_addextendedproperty N'MS_Description',N'数据变更日志','SCHEMA','dbo','TABLE','tb_Logs_DataChange';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'事件编号','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','EventId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'请求追踪号','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','TraceId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'服务','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','ServiceName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用ID','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','AppsId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用编码','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','AppsCode';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'应用名称','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','AppsName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'用户ID','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','UserId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'登录账号','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','UserName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'昵称','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','NickName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'会话编号','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','SessionId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'客户端IP','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','ClientIp';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'创建时间UTC','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','CreateTime';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'备注','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','Remark';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'数据库','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','DatabaseName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'表名','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','TableName';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'表说明','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','TableDesc';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'记录ID','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','RecordId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'变更类型','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','ChangeType';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'变更前','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','BeforeData';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'变更后','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','AfterData';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'变更字段','SCHEMA','dbo','TABLE','tb_Logs_DataChange','COLUMN','ChangedFields';
END;
COMMIT;
