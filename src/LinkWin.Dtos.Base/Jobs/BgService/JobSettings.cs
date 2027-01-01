namespace LinkWin.Dtos.Base.Jobs;

public record JobSettings(byte[] Version, bool Active, int Seconds, int Batch, int Timeout);
