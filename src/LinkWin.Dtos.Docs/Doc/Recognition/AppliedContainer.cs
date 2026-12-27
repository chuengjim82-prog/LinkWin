using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.Doc;

public sealed record AppliedContainer(string Number, [MaxLength(6)] string[] Fields);
