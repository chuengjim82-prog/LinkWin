namespace LinkWin.Repository;

public interface ICurrentUser
{
    int UserId { get; }
    string UserNic { get; }
    IReadOnlyList<string> Permissions { get; }
    bool IsAuthenticated { get; }
}
