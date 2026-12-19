using LinkWin.Core.Dtos;

namespace LinkWin.Core.Tests;

public class PagedQueryTests
{
    [Fact]
    public void DefaultsToFirstPageOfTwenty()
    {
        var query = new PagedQuery();
        Assert.Equal((1, 20), (query.Page, query.Size));
    }

    [Theory]
    [InlineData(int.MinValue, -1, 1, 1)]
    [InlineData(0, 0, 1, 1)]
    [InlineData(2, 200, 2, 200)]
    [InlineData(3, int.MaxValue, 3, 200)]
    public void BoundsPageAndSize(int page, int size, int expectedPage, int expectedSize)
    {
        var query = new PagedQuery { Page = page, Size = size };
        Assert.Equal((expectedPage, expectedSize), (query.Page, query.Size));
    }
}
