namespace LinkWin.Serv.Bzss.Order;

// Only an authorized adapter can attest identity, event semantics and offset.
// No HTTP contract or credential defaults are assumed here.
public interface IMasarClient
{
    Task<MasarResult> Lookup(string waybillNo, CancellationToken ct);
}
