using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.Doc;

public sealed record ApplyRecognition(
    [MaxLength(32)] string[] Bill,
    [MaxLength(500)] AppliedContainer[] Containers,
    string PreviousVersion,
    [MaxLength(8)] string[]? Invoice = null);
