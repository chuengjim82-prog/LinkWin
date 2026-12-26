using LinkWin.Api.Base.Validators;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class CompanyTests(TestDatabase db)
{
    [Fact]
    public void CompanyFieldsMatchDatabaseLimits()
    {
        var create = new CompanyCreateDto
        {
            Code = new string('C', 50), NameLc = "测试公司", NameEn = "Test", CountryId = 1,
            LegalName = new string('A', 50), CrNumber = new string('X', 100),
            ExpDate = new DateTime(2030, 1, 1), Remark = new string('R', 255)
        };
        var validator = new CompanyCreateDtoValidator();
        Assert.True(validator.Validate(create).IsValid);
        create.ExpDate = default;
        create.Remark += "1";
        var errors = validator.Validate(create).Errors.Select(e => e.PropertyName).ToArray();
        Assert.Equal(["ExpDate", "Remark"], errors);
        var update = new CompanyUpdateDto { Code = new string('C', 51), NameLc = "测试公司",
            NameEn = "Test", CountryId = 1, LegalName = "代表", CrNumber = "123", ExpDate = DateTime.Today };
        Assert.Equal("Code", Assert.Single(new CompanyUpdateDtoValidator().Validate(update).Errors).PropertyName);
    }

    [SqlFact]
    public async Task CompanyLifecycleKeepsDatesAndRespectsScope()
    {
        db.Orm.CodeFirst.SyncStructure(typeof(Company));
        var scope = new CompanyScope();
        var service = new CompanyService(new CompanyRepository(db.Orm, db.User, scope));
        var expiry = new DateTime(2030, 12, 31);
        var id = await service.CreateAsync(new CompanyCreateDto
        {
            Code = "CO-TEST", NameLc = "公司主体测试", NameEn = "Company test", LegalName = "法人甲",
            CrNumber = "CO-123", CountryId = 1, ExpDate = expiry, IsActived = true
        });
        var query = new CompanyQueryDto { Keyword = "CO-TEST", Page = 1, Size = 20 };
        Assert.Empty((await service.PageAsync(query)).Items);
        scope.Ids = [id];
        var row = Assert.Single((await service.PageAsync(query)).Items);
        Assert.True(row.IsActived);
        Assert.Null(row.RegDate);
        Assert.Equal(expiry, row.ExpDate);
        await service.UpdateAsync(id, new CompanyUpdateDto
        {
            Code = row.Code, NameLc = row.NameLc, NameEn = row.NameEn, CrNumber = row.CrNumber,
            CountryId = 1, LegalName = "法人乙", RegDate = expiry.AddYears(-1), ExpDate = expiry
        });
        query.Keyword = "法人乙";
        var updated = Assert.Single((await service.PageAsync(query)).Items);
        Assert.False(updated.IsActived);
        Assert.Equal(expiry.AddYears(-1), updated.RegDate);
        await service.DeleteAsync(id);
        Assert.Empty((await service.PageAsync(query)).Items);
    }
}
