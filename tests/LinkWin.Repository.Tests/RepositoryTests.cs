using System.Text.Json;

namespace LinkWin.Repository.Tests;

public class RepositoryTests
{
    [Theory]
    [InlineData(null, null)]
    [InlineData("  \t ", null)]
    [InlineData("  上海 港  ", "上海 港")]
    public void NormalizesKeywords(string? input, string? expected) =>
        Assert.Equal(expected, KeywordQueryExtensions.Normalize(input));

    private sealed class Record
    {
        public long Id { get; init; }
        public string Name { get; set; } = "";
        public string Password { get; set; } = "";
        public string Token { get; set; } = "";
        public bool IsDeleted { get; set; }
    }

    [Fact]
    public void AuditUsesOriginalValuesAndOmitsCredentials()
    {
        var changes = new List<AuditChanges.Change>();
        var previous = AuditChanges.Sink;
        try
        {
            AuditChanges.Sink = changes.Add;
            var row = new Record { Id = 17, Name = "old", Password = "private", Token = "token-value" };
            var before = AuditChanges.CaptureBefore(row);
            row.Name = "new";
            row.Password = "secret";
            AuditChanges.Record(before, row);
            AuditChanges.Record(row, row);
            var edit = Assert.Single(changes);
            Assert.Equal("Update", edit.Kind);
            Assert.Equal("17", edit.Id);
            Assert.Equal(new[] { "Name" }, JsonSerializer.Deserialize<string[]>(edit.Fields));
            Assert.Contains("old", edit.Before);
            Assert.Contains("new", edit.After);
            foreach (var snapshot in new[] { edit.Before, edit.After })
            {
                Assert.DoesNotContain("Password", snapshot);
                Assert.DoesNotContain("Token", snapshot);
            }

            before = AuditChanges.CaptureBefore(row);
            row.IsDeleted = true;
            AuditChanges.Record(before, row);
            Assert.Equal("SoftDelete", changes[1].Kind);
        }
        finally { AuditChanges.Sink = previous; }
    }
}
