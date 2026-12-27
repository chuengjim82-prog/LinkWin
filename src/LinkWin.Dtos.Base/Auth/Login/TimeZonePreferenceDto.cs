using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Base.Auth;

public sealed class TimeZonePreferenceDto
{
    [JsonRequired, MaxLength(100)]
    public string? TimeZone { get; set; }
}
