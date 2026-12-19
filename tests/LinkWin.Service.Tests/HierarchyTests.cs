namespace LinkWin.Service.Tests;

public class HierarchyTests
{
    private readonly HierarchyNode[] nodes =
    [
        new(1, 0, 10), new(2, 1, 10), new(3, 2, 10),
        new(4, 5, 10), new(5, 4, 10), new(6, 0, 20)
    ];

    [Theory]
    [InlineData(1, 1)]
    [InlineData(1, 3)]
    [InlineData(1, 4)]
    [InlineData(1, -1)]
    [InlineData(1, 99)]
    [InlineData(1, 6)]
    public void RejectsInvalidParents(long id, long parent) =>
        Assert.Throws<Core.Dtos.BusinessException>(() =>
            HierarchyRules.ValidateParent(nodes, id, parent, 10, true));

    [Fact]
    public void AllowsRootAndValidChainDespiteUnrelatedCycle()
    {
        HierarchyRules.ValidateParent(nodes, 3, 0, 10, true);
        HierarchyRules.ValidateParent(nodes, 3, 2, 10, true);
        HierarchyRules.ValidateParent(nodes, 3, 6, 10, false);
    }

    [Fact]
    public void OnlyLeafCanBeDeletedOrMovedToAnotherApp()
    {
        Assert.Throws<Core.Dtos.BusinessException>(() => HierarchyRules.ValidateDelete(nodes, 1));
        Assert.Throws<Core.Dtos.BusinessException>(() => HierarchyRules.ValidateAppChange(nodes, 2, 10, 20));
        HierarchyRules.ValidateAppChange(nodes, 2, 10, 10);
        HierarchyRules.ValidateDelete(nodes, 3);
        HierarchyRules.ValidateAppChange(nodes, 3, 10, 20);
    }

    [Fact]
    public void PasswordVerificationRequiresCorrectSaltAndPassword()
    {
        var (hash, salt) = PasswordHelper.Hash("test-only");
        Assert.True(PasswordHelper.Verify("test-only", salt, hash));
        Assert.False(PasswordHelper.Verify("wrong", salt, hash));
        Assert.False(PasswordHelper.Verify("test-only", "wrong", hash));
    }
}
