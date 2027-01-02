using LinkWin.Dtos.Base.Msg;
using LinkWin.Serv.Base.Msg;
using LinkWin.Repo.Base.Msg;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class MessageTests(TestDatabase db)
{
    [SqlFact]
    public async Task SendExpandsActiveMembershipsAndPreservesEventRecipients()
    {
        await using var fixture = new TestDatabase();
        await fixture.InitializeAsync(false);
        await fixture.Sql(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"Sql","MsgBase.sql"))
            .Replace("DB_NAME()<>N'LinkWinBase'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'"));
        await fixture.Sql("""
            create table tb_Auth_AppsInfo(Id int,IsDeleted bit);
            create table tb_Auth_User(Id int,IsDeleted bit,IsActived bit,IsAdmin bit);
            create table tb_Auth_AppsUser(UserId int,AppsId int,IsDeleted bit,BegDate date,EndDate date);
            create table tb_Auth_CrudRole(Id int,AppsId int,IsDeleted bit,IsActived bit);
            create table tb_Auth_CrudRoleUser(CrudRoleId int,AuthUserId int,IsDeleted bit,BegDate date,EndDate date);
            create table tb_Auth_Department(Id int,IsDeleted bit,IsActived bit);
            create table tb_Auth_Employee(Id int,AuthUserId int,IsDeleted bit);
            create table tb_Auth_DeptEmpl(DeptId int,EmpId int,IsDeleted bit,IsActived bit,BegDate date,EndDate date);
            insert tb_Auth_AppsInfo values(2,0);
            insert tb_Auth_User values(1,0,1,1),(2,0,1,0),(3,0,1,0),(4,0,0,0),(5,0,1,0);
            insert tb_Auth_AppsUser values(2,2,0,null,null),(3,2,0,null,null),(5,2,0,null,'20010101');
            insert tb_Auth_CrudRole values(3,2,0,1);
            insert tb_Auth_CrudRoleUser values(3,2,0,null,null);
            insert tb_Auth_Department values(4,0,1);
            insert tb_Auth_Employee values(6,3,0);
            insert tb_Auth_DeptEmpl values(4,6,0,1,null,null);
            """);
        await fixture.Sql("alter table tb_Auth_User add NickName nvarchar(50),UserName varchar(50)");
        await fixture.Sql("update tb_Auth_User set NickName=N'接收人',UserName='demo' where Id=2");
        var config = fixture.Config;
        config["Db:Base"] = config["Db:Bzss"];
        var service = new MessageService(new MessageRepository(config), fixture.User);
        var input = new MessageSend(2,"Demo",3,1,"Title","Content",[1,1,4,5],[3],[4],"event",
            BeginAt: DateTimeOffset.Parse("2026-02-01T08:00:00+08:00"));
        int id = await service.Send(input,default);
        Assert.Equal(id,await service.Send(input,default));
        await fixture.Sql("""
            if (select count(*) from tb_Msgs_Receiver where UserId in (1,2,3))<>3
                or (select count(*) from tb_Msgs_Receiver)<>3
                or not exists(select 1 from tb_Msgs_Message where BeginAt='20260201')
                throw 51000,'Recipient expansion or UTC conversion failed',1;
            """);
        await Assert.ThrowsAsync<LinkWin.Core.Dtos.BusinessException>(() => service.Send(input with { AppsId = null },default));
        await Assert.ThrowsAsync<LinkWin.Core.Dtos.BusinessException>(() => service.Send(input with { MsgCode = "Order.Masar.Confirm" },default));
        await service.Send(input with { AppsId = 0 },default);
        var repo = new MessageRepository(config);
        var notice = await service.Send(new MessageSend(2,"Announcement",5,2,"News","Text", AllUsers:true),default);
        await fixture.Sql($"update tb_Msgs_Receiver set IsRead=1, IsDeleted=1 where UserId=2 and MessageId={notice}");
        var sent = Assert.Single(await repo.History(2,5,2,"News","接收人",null,null,0,20,default));
        Assert.Equal(3,sent["recipients"]);
        Assert.Equal(1,sent["readCount"]);
        Assert.Equal(3,(await repo.Receivers(notice,0,20,default)).Count);
        Assert.Single(await repo.History(0,null,null,"","",null,null,0,20,default));
        Assert.Single(await repo.Choices("users",2,"demo",default));
        await Assert.ThrowsAsync<LinkWin.Core.Dtos.BusinessException>(() => service.Send(input with { AllUsers = true },default));
    }

    [SqlFact]
    public async Task LegacyRowsKeepReadTimeAndOldClientsShareTheInbox()
    {
        await db.Sql("""
            create table dbo.tb_Order_MasarNotice(Id int identity primary key, OrderId int, WaybillId int,
                WaybillNo nvarchar(255),UserId int,ResultCode varchar(40),SeenAt datetime2(3),CreateTime datetime2(3),ReadAt datetime2(3));
            insert dbo.tb_Order_MasarNotice values(990001,990001,N'BL',999,'Confirm','20251230','20260101','20260102');
            """);
        var upgrade = File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"Sql","MsgMigrate.sql"))
            .Replace("DB_NAME()<>N'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'")
            .Replace("LinkWinBase.dbo.", "dbo.").Replace("tb_Auth_AppsInfo", "TestMessageApps");
        await db.Sql(upgrade);
        await db.Sql(upgrade);
        await db.Sql("""
            if object_id('dbo.tb_Order_MasarNotice','U') is not null or not exists(
                select 1 from dbo.tb_Order_MasarNotice where UserId=999 and ResultCode='Confirm' and ReadAt='20260102')
                throw 51000,'Legacy read time lost',1;
            insert dbo.tb_Order_MasarNotice(OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt)
            select 990001,990001,N'BL',999,'Registered','20251230' where not exists(
                select 1 from dbo.tb_Order_MasarNotice with(updlock,holdlock) where OrderId=990001 and ResultCode='Registered');
            update dbo.tb_Order_MasarNotice set ReadAt='20260103' where UserId=999 and ResultCode='Registered';
            if (select count(*) from dbo.tb_Order_MasarNotice where UserId=999 and ReadAt='20260103')<>1
                throw 51000,'Compatibility write failed',1;
            """);
    }

    [SqlFact]
    public async Task SharedStateIsPerRecipientAndReadAllIsScoped()
    {
        var config = db.Config;
        config["Db:Base"] = config["Db:Bzss"];
        var repo = new MessageRepository(config);
        await db.Sql("""
            declare @id int;
            exec dbo.usp_Msg_Send 0,'Demo',3,1,'Shared','Shared','[801,802,801]','event',@MessageId=@id output;
            exec dbo.usp_Msg_Send 0,'Demo',3,1,'Shared','Shared','[801,802]','event',@MessageId=@id output;
            exec dbo.usp_Msg_Send 2,'Demo',4,1,'Local','Local','[801]','event',@MessageId=@id output;
            exec dbo.usp_Msg_Send 0,'Demo',1,1,'Later','Later','[801]',@BeginAt='21000101',@MessageId=@id output;
            exec dbo.usp_Msg_Send 0,'Demo',1,1,'Past','Past','[801]',@BeginAt='20000101',@ExpireAt='20010101',@MessageId=@id output;
            """);
        var shared = Assert.Single(await repo.Inbox(1,801,"all",1,20,default));
        var id = (int)shared["id"]!;
        Assert.Equal(2, (await repo.Inbox(2,801,"count",1,1,default))[0]["unread"]);
        Assert.False(await repo.Change(2,803,"other",id,"delete",default));
        Assert.True(await repo.Change(1,801,"owner",0,"read-all",default));
        Assert.Single(await repo.Inbox(2,801,"unread",1,20,default));
        Assert.Single(await repo.Inbox(2,801,"todo",1,20,default));
        Assert.True(await repo.Change(2,801,"owner",id,"handle",default));
        Assert.Empty(await repo.Inbox(1,801,"todo",1,20,default));
        Assert.True(await repo.Change(2,801,"owner",id,"delete",default));
        Assert.Empty(await repo.Inbox(1,801,"all",1,20,default));
        Assert.Single(await repo.Inbox(2,802,"unread",1,20,default));
    }
}
