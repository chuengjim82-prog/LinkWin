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
            Route.From("POST", "/api/file/file/upload"),
            Route.From("DELETE", "/api/file/avatar/{id}")
        ]).Select(i => i.Target).Order().ToArray();
        Assert.Equal(new[] { "DELETE /api/file/avatar/{id}", "POST /api/file/file/upload" }, results);
    }

    [Fact]
    public void OnlyAuthenticatedOptionReadIsExemptAndParameterValueRequiresMapping()
    {
        var results = Compare("BASE", [], [
            Route.From("GET", "/api/basc/parameter/value"),
            Route.From("GET", "/api/basc/option/{kindCode}"),
            Route.From("PUT", "/api/basc/option/{kindCode}")
        ], null, []).Select(i => i.Target).Order().ToArray();
        Assert.Equal(new[] { "GET /api/basc/parameter/value", "PUT /api/basc/option/{id}" }, results);
    }

    [Fact]
    public void ComparesNormalizedRoutesWithoutMixingApplicationsOrDeferredModules()
    {
        var company = Route.From("get", "api/basc/company/{id:int}");
        var countries = Route.From("GET", "/api/basc/country");
        var country = Route.From("PUT", "/api/basc/country/{id:int}");
        var cities = Route.From("GET", "/api/basc/city");
        var city = Route.From("PUT", "/api/basc/city/{id:int}");
        var currencies = Route.From("GET", "/api/basc/currency");
        var currency = Route.From("DELETE", "/api/basc/currency/{id:int}");
        var customer = Route.From("GET", "/api/base/customer");
        var result = Compare("BZSS", [
            new(countries, "country.lookup"), new(country, "country.edit"),
            new(cities, "city.lookup"), new(city, "city.edit"),
            new(currencies, "currency.lookup"), new(currency, "currency.delete"),
            new(company, "one"), new(Route.From("GET", "/API/BASC/company/{key}/"), "two"),
            new(Route.From("POST", "/api/base/old"), "retired")
        ], [company, countries, country, cities, city, currencies, currency, Route.From("GET", "/api/basc/parameter"), Route.From("GET", "/api/auth/user")], [
            customer, Route.From("GET", "/api/order/sea-order"), Route.From("POST", "/api/finsxs/bj-item")
        ], null).ToList();
        Assert.True(result.Count == 3, string.Join(Environment.NewLine, result));
        Assert.Contains(result, i => i.Kind == "duplicate" && i.Target.Contains("one、two"));
        Assert.Contains(result, i => i.Kind == "missing" && i.Target == customer.ToString());
        Assert.Contains(result, i => i.Kind == "stale" && i.Target.Contains("retired"));
    }

    [Fact]
    public void UnavailableCatalogNeverMarksItsMappingsStale()
    {
        var item = new Mapping(Route.From("GET", "/api/file/file/{id}"), "file");
        Assert.Equal("unavailable", Assert.Single(Compare("BASE", [item], [], null, null)).Kind);
        const string json = """{"info":{"title":"LinkWin.Api.File"},"paths":{"/api/file/file/{fileId}":{"get":{},"parameters":[]}}}""";
        Assert.Null(Parse(json, "Bzss"));
        Assert.Empty(Compare("BASE", [item], [], null, Parse(json, "File")));
    }
}
