using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Fmis.Fins;

public sealed partial class FinanceDeskRepository([FromKeyedServices(DbKeys.Fmis)] IFreeSql db, ICurrentUser user) : IFinanceDeskRepository
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private const string Scope = """
        DECLARE @admin bit=IIF(EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_User
            WHERE Id=@uid AND IsActived=1 AND IsDeleted=0 AND IsAdmin=1),1,0);
        DECLARE @companies TABLE(Id int PRIMARY KEY,NameLc nvarchar(250));
        INSERT @companies
        SELECT c.Id,c.NameLc FROM LinkWinBase.dbo.tb_Basc_Company c JOIN dbo.tb_Fins_Company f ON f.CompanyId=c.Id
        WHERE c.IsDeleted=0 AND c.IsActived=1 AND f.IsActived=1 AND (@admin=1 OR EXISTS(
            SELECT 1 FROM LinkWinBase.dbo.tb_Auth_Employee e WHERE e.CompanyId=c.Id AND e.IsDeleted=0
            AND e.EmpStatus=1 AND e.AuthUserId=@uid));
        """;

    public async Task<int> FollowUpAsync(FollowUpCommand command)
    {
        var result = await db.Ado.ExecuteScalarAsync($"""
            SET XACT_ABORT ON;
            BEGIN TRAN;
            {Scope}
            DECLARE @result int;
            SELECT @result=Id FROM dbo.tb_Fins_FollowUp WITH(UPDLOCK,HOLDLOCK)
                WHERE RequestId=@request AND CreatorId=@uid AND OrderId=@orderId AND Reason=@reason AND Note=@note
                AND ((CompanyId IS NULL AND @admin=1) OR CompanyId IN (SELECT Id FROM @companies));
            IF @result IS NULL AND NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_FollowUp WHERE RequestId=@request)
            BEGIN
                INSERT dbo.tb_Fins_FollowUp(OrderId,OrderNo,CompanyId,Reason,Note,RequestId,CreatorId,CreatorNic)
                SELECT e.Id,e.OrderNo,e.CompanyId,e.Status,@note,@request,@uid,u.NickName
                FROM dbo.vw_Fins_Exception e WITH(HOLDLOCK)
                JOIN LinkWinBase.dbo.tb_Auth_User u ON u.Id=@uid AND u.IsActived=1 AND u.IsDeleted=0
                WHERE e.Id=@orderId AND e.Status=@reason AND
                    ((e.CompanyId IS NULL AND @admin=1) OR e.CompanyId IN (SELECT Id FROM @companies));
                IF @@ROWCOUNT=1 SET @result=SCOPE_IDENTITY();
            END;
            COMMIT;
            SELECT ISNULL(@result,0);
            """, new { uid=user.UserId, request=command.RequestId, command.OrderId, command.Reason, command.Note });
        return Convert.ToInt32(result);
    }

    public async Task<object> PageAsync(string page, DeskQuery query, CancellationToken ct)
    {
        var (sql,columns)=Report(page == "Desk" && query.History ? "DeskHistory" : page);
        var join=page=="Desk" ? "LEFT JOIN" : "JOIN";
        var data=await db.Ado.ExecuteScalarAsync($"""
            {Scope}
            ;WITH visible AS (
                SELECT r.Id id,{columns}
                FROM ({sql}) r {join} @companies c ON c.Id=r.CompanyId
                WHERE c.Id IS NOT NULL OR (@admin=1 AND r.CompanyId IS NULL)
            ), filtered AS (
                SELECT * FROM visible v WHERE @keyword='' OR CHARINDEX(@keyword,
                    (SELECT v.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER))>0
            )
            SELECT (SELECT (SELECT COUNT(*) FROM filtered) total,
                JSON_QUERY((SELECT * FROM filtered ORDER BY id DESC OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY
                    FOR JSON PATH)) items FOR JSON PATH,WITHOUT_ARRAY_WRAPPER)
            """,new {uid=user.UserId,keyword=query.Keyword?.Trim()??"",skip=(query.Page-1)*query.Size,take=query.Size,
                today=(query.Today??DateOnly.FromDateTime(DateTime.UtcNow)).ToDateTime(TimeOnly.MinValue)},ct);
        return JsonSerializer.Deserialize<JsonElement>((string)data);
    }

    public async Task<object> ChoicesAsync(string page,CancellationToken ct)
    {
        var pay=page=="Payment";
        var employee=page=="EmployeeAdvance";
        var bank=page is "Transaction" or "Reconcile";
        var party=page is "CustomerStatement" or "Receipt" ? 1 : page=="SupplierStatement" || pay ? 2 : employee ? 3 : 0;
        var result=await db.Ado.ExecuteScalarAsync($"""
            {Scope}
            SELECT (SELECT * FROM (
                SELECT c.Id id, c.Id companyId,'company' kind,c.NameLc label FROM @companies c
                UNION ALL SELECT p.Id,NULL,'party',CONCAT(p.Code,' · ',p.Name)
                    FROM dbo.tb_Base_PartyInfo p WHERE p.IsActived=1 AND p.PartyType=@party
                UNION ALL SELECT a.Id,a.CompanyId,'account',CONCAT(a.ShortName,' · ',a.Currency)
                    FROM dbo.tb_Base_AccountFund a JOIN @companies c ON c.Id=a.CompanyId
                    WHERE a.Statusi=1 AND a.IsDeleted=0 AND ((@bank=1 AND a.ReconcilerId=@uid) OR @pay=1 OR (@receipt=1 AND a.MakerId=@uid))
                UNION ALL SELECT a.Id,a.CompanyId,'beneficiary',CONCAT(p.Name,' · ',a.Bank,' · ',RIGHT(a.AccountNum,4),' · ',a.Currency)
                    FROM dbo.tb_Base_PartyAccount a JOIN @companies c ON c.Id=a.CompanyId JOIN dbo.tb_Base_PartyInfo p ON p.Id=a.PartyId
                    WHERE @pay=1 AND a.IsActived=1 AND p.IsActived=1
                UNION ALL SELECT Id,NULL,'currency',Code FROM LinkWinBase.dbo.tb_Basc_Currency WHERE IsDeleted=0
            ) x FOR JSON PATH)
            """,new {uid=user.UserId,party,bank,pay,receipt=page=="Receipt"},ct);
        return JsonSerializer.Deserialize<JsonElement>((string)result);
    }

    public async Task<int> ExecuteAsync(string action,DeskCommand command)
    {
        var result=await db.Ado.ExecuteScalarAsync("""
            BEGIN TRY
                EXEC dbo.usp_Fins_Command @uid,@request,@action,@data;
            END TRY
            BEGIN CATCH
                IF XACT_STATE()<>0 ROLLBACK;
                IF ERROR_NUMBER() BETWEEN 52201 AND 52399 SELECT -ERROR_NUMBER();
                ELSE IF ERROR_NUMBER() IN(2601,2627,547,515,8115,8114,52103) SELECT -52300;
                ELSE THROW;
            END CATCH;
            """,new {uid=user.UserId,request=command.RequestId,action,data=JsonSerializer.Serialize(command,Json)});
        if (result is int id && id>0) return id;
        throw new BusinessException(FinanceMessages.Error(-Convert.ToInt32(result)),ApiCodes.Conflict);
    }
}
