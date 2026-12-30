using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Order;

public interface ISeaRepository : IRepository, IAsyncDisposable
{
    Task<T> RunTransactionAsync<T>(Func<Task<T>> work, CancellationToken ct = default);
    Task<bool> IsAdminAsync();
    Task<Dictionary<string, List<Row>>> OptionsAsync(bool configuredApprover, CancellationToken ct);
    Task<Dictionary<string, List<Row>>> SearchAsync(SeaSearch q, string[] numbers, string[] containerNumbers, CancellationToken ct);
    Task<Dictionary<string, List<Row>>> DetailAsync(long id, CancellationToken ct);
    Task<long> Insert(string table, Row fields);
    Task Update(string table, long orderId, long id, Row fields);
    Task<Row> ReadProductAsync(long product, long type, long customer);
    Task<List<Row>> ReadPartsAsync(long product);
    Task<bool> IsCustAgentAsync(int id);
    Task<bool> IsCustomsAsync(int id);
    Task<bool> IsCarrierAsync(int id);
    Task<string[]> BrokerCodesAsync(int consigneeId, int custPortId, CancellationToken ct = default);
    Task<bool> FitsPortNameAsync(string name);
    Task<bool> IsConsigneeAsync(int id);
    Task<long?> FindCreatedOrderAsync(Guid requestId);
    Task<List<Row>> ReadFlowAsync(long kind, long type, long product);
    Task<Row> LockOrderAsync(long id);
    Task<List<Row>> ReadPriorActionsAsync(long id, string request);
    Task<List<Row>> ReadBillAsync(long id);
    Task<List<Row>> LockContainersAsync(long id);
    Task<List<Row>> ReadInvoiceAsync(long id);
    Task<Row> ReadGoodsItemAsync(long id, long? item);
    Task<Row> ReadReviewDetailsAsync(long id);
    Task<bool> HasOtherCurrencyAsync(long id, string? currency);
    Task<bool> HasContainerReferencesAsync(long? cid);
    Task<Row> RequireAttachmentAsync(long id, long file);
    Task SyncAttachmentsAsync(long id, long product, long type);
    Task<Row> ReadAttachmentAsync(long id, long attachmentId);
    Task<List<Row>> MissingRequiredDocumentsAsync(long id, long statusId = 0, long boxId = 0, bool includeReview = true, bool reviewing = false);
    Task ReviewDocumentsAsync(long id, int result, string reason);
    Task LinkInvoiceAsync(long id, long invoice);
    Task<bool> HasProofAsync(long id, long box, string doc);
    Task<bool> HasUnstagedDeclarationAsync(long id);
    Task<List<Row>> LockGoodsAsync(long id);
    Task<bool> HasContainerServicesAsync(long cid);
    Task<bool> HasOrphanedGoodsAsync(long id);
}
