using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

// Positive keys identify existing rows. Negative keys live only in this edit session.
public record SeaLine(long Key, long? BoxKey, string? RowVer, Dictionary<string, JsonElement> Values);
