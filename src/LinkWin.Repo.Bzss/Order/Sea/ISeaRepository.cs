using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Order;

public partial interface ISeaRepository : IRepository, IAsyncDisposable
{
    Task<T> RunTransactionAsync<T>(Func<Task<T>> work, CancellationToken ct = default);
    Task<List<Row>> DueMasar(string env, int size);
    Task<Row?> ClaimMasar(int id, string env, Guid lease, bool manual);
    Task<bool> OwnsMasar(Row ticket, string env, bool manual);
    Task FinishMasar(Row ticket, Row log, int? delay, bool stale);
    Task NoticeMasar(int order, int bill, string code, DateTime? seen);
    void MasarSavepoint(bool rollback);
    Task<bool> IsAdminAsync();
    bool FinanceEnabled { get; }
    Task FinanceEventAsync(int orderId, string operation, string? side = null, string? reason = null);
    Task<Dictionary<string, List<Row>>> OptionsAsync(bool configuredApprover, CancellationToken ct);
    Task<Dictionary<string, List<Row>>> SearchAsync(SeaSearch q, string[] numbers, string[] containerNumbers, CancellationToken ct);
    Task<Dictionary<string, List<Row>>> DetailAsync(int id, CancellationToken ct);
    Task<int> Insert(string table, Row fields);
    Task Update(string table, int orderId, int id, Row fields);
    Task<Row> ReadProductAsync(int product, int type, int customer);
    Task<List<Row>> ReadPartsAsync(int product);
    Task<bool> IsCustAgentAsync(int id);
    Task<bool> IsCustomsAsync(int id);
    Task<bool> IsCarrierAsync(int id);
    Task<string[]> BrokerCodesAsync(int consigneeId, int custPortId, CancellationToken ct = default);
    Task<bool> FitsVarcharAsync(string name, int bytes);
    Task<bool> IsConsigneeAsync(int id);
    Task<int?> FindCreatedOrderAsync(Guid requestId);
    Task<List<Row>> ReadFlowAsync(int kind, int type, int product);
    Task<List<Row>> CostRulesAsync(int product, int type);
    Task<string?> SavedCostRulesAsync(int id);
    Task<bool> GenerateCostsAsync(int id, string rules, bool replace);
    Task RemoveUnusedCostsAsync(int id, int box);
    Task<List<Row>> LockPaymentAsync(int id, int cost);
    Task<Row> LockCostAsync(int id, int item);
    Task<string> FeeSupplierTypeAsync(int fee);
    Task<bool> IsCostSupplierAsync(int supplier, string category);
    Task<List<Row>> OutstandingCostsAsync(int id, int? box, int stage, int finalStage, bool completing);
    Task<Row> LockOrderAsync(int id);
    Task<bool> CanRollbackAsync();
    Task<List<Row>> LastTransitionAsync(int id);
    Task<List<Row>> ReadPriorActionsAsync(int id, string request);
    Task<List<Row>> ReadBillAsync(int id);
    Task<List<Row>> LockContainersAsync(int id);
    Task<List<Row>> ReadInvoiceAsync(int id);
    Task<Row> ReadGoodsItemAsync(int id, int? item);
    Task<Row> ReadReviewDetailsAsync(int id);
    Task<bool> HasOtherCurrencyAsync(int id, string? currency);
    Task<bool> HasContainerReferencesAsync(int? cid);
    Task<Row> RequireAttachmentAsync(int id, int file);
    Task SyncAttachmentsAsync(int id, int product, int type);
    Task<Row> ReadAttachmentAsync(int id, int attachmentId);
    Task<List<Row>> MissingRequiredDocumentsAsync(int id, int statusId = 0, int boxId = 0, bool includeReview = true, bool reviewing = false);
    Task<bool> HasReturnedDocumentsAsync(int id);
    Task ReviewDocumentsAsync(int id, int result, string reason);
    Task LinkInvoiceAsync(int id, int invoice);
    Task<bool> HasProofAsync(int id, int box, string doc);
    Task<bool> HasUnstagedDeclarationAsync(int id);
    Task<List<Row>> LockGoodsAsync(int id);
    Task<bool> HasContainerServicesAsync(int cid);
    Task<bool> HasOrphanedGoodsAsync(int id);
}
