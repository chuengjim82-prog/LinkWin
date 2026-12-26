using static LinkWin.Api.Base.Infrastructure.PermissionCheck;

namespace LinkWin.IntegrationTests;

public class PermissionCheckTests
{
    [Fact]
    public void AvatarSelfServiceDoesNotExemptFileManagement()
    {
        var results = Compare("BASE", [], [Route.From("PUT", "/api/auth/avatar")], null, [
            Route.From("POST", "/api/file/avatar"),
            Route.From("GET", "/api/file/avatar/{id}"),
            Route.From("POST", "/api/file/files/upload"),
            Route.From("DELETE", "/api/file/avatar/{id}")
        ]).Select(i => i.Target).Order().ToArray();
        Assert.Equal(new[] { "DELETE /api/file/avatar/{id}", "POST /api/file/files/upload" }, results);
    }

    [Fact]
    public void OnlyAuthenticatedOptionReadIsExemptAndParameterValueRequiresMapping()
    {
        var results = Compare("BASE", [], [
            Route.From("GET", "/api/basc/parameters/value"),
            Route.From("GET", "/api/basc/options/{kindCode}"),
            Route.From("PUT", "/api/basc/options/{kindCode}")
        ], null, []).Select(i => i.Target).Order().ToArray();
        Assert.Equal(new[] { "GET /api/basc/parameters/value", "PUT /api/basc/options/{id}" }, results);
    }

    [Fact]
    public void ComparesNormalizedRoutesWithoutMixingApplicationsOrDeferredModules()
    {
        var company = Route.From("get", "api/basc/companies/{id:int}");
        var countries = Route.From("GET", "/api/basc/countries");
        var country = Route.From("PUT", "/api/basc/countries/{id:int}");
        var cities = Route.From("GET", "/api/basc/cities");
        var city = Route.From("PUT", "/api/basc/cities/{id:int}");
        var currencies = Route.From("GET", "/api/basc/currencies");
        var currency = Route.From("DELETE", "/api/basc/currencies/{id:int}");
        var customer = Route.From("GET", "/api/base/customer");
        var result = Compare("BZSS", [
            new(countries, "country.lookup"), new(country, "country.edit"),
            new(cities, "city.lookup"), new(city, "city.edit"),
            new(currencies, "currency.lookup"), new(currency, "currency.delete"),
            new(company, "one"), new(Route.From("GET", "/API/BASC/companies/{key}/"), "two"),
            new(Route.From("POST", "/api/base/old"), "retired")
        ], [company, countries, country, cities, city, currencies, currency, Route.From("GET", "/api/basc/parameters"), Route.From("GET", "/api/auth/users")], [
            customer, Route.From("GET", "/api/sea-orders"), Route.From("POST", "/api/finsxs/bj-items")
        ], null).ToList();
        Assert.True(result.Count == 3, string.Join(Environment.NewLine, result));
        Assert.Contains(result, i => i.Kind == "duplicate" && i.Target.Contains("one、two"));
        Assert.Contains(result, i => i.Kind == "missing" && i.Target == customer.ToString());
        Assert.Contains(result, i => i.Kind == "stale" && i.Target.Contains("retired"));
    }

    [Fact]
    public void UnavailableCatalogNeverMarksItsMappingsStale()
    {
        var item = new Mapping(Route.From("GET", "/api/file/files/{id}"), "file");
        Assert.Equal("unavailable", Assert.Single(Compare("BASE", [item], [], null, null)).Kind);
        const string json = """{"info":{"title":"LinkWin.Api.File"},"paths":{"/api/file/files/{fileId}":{"get":{},"parameters":[]}}}""";
        Assert.Null(Parse(json, "Bzss"));
        Assert.Empty(Compare("BASE", [item], [], null, Parse(json, "File")));
    }
}
