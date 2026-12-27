using System.Diagnostics;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Api.Docs.Ai;

public sealed class DocumentRenderer(IConfiguration config)
{
    public const int MaxBytes = 16 * 1024 * 1024;
    private const int MaxPages = 8;

    public async Task<string[]> RenderAsync(byte[] input, CancellationToken ct)
    {
        if (input.Length is 0 or > MaxBytes) throw new RecognitionException("FileSize");
        if (input.AsSpan().StartsWith("%PDF-"u8))
        {
            var dir = Directory.CreateTempSubdirectory("lw-docs-");
            try
            {
                var file = Path.Combine(dir.FullName, "input.pdf");
                await File.WriteAllBytesAsync(file, input, ct);
                using var proc = new Process
                {
                    StartInfo = new ProcessStartInfo(config["Ai:PdfRenderer"] ?? "pdftoppm")
                    {
                        UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true,
                        WorkingDirectory = dir.FullName,
                        ArgumentList = { "-l", (MaxPages + 1).ToString(), "-scale-to", "2400", "-jpeg",
                            "-jpegopt", "quality=92", file, "page" }
                    }
                };
                if (!proc.Start()) throw new RecognitionException("PdfRenderer");
                proc.ErrorDataReceived += (_, _) => { };
                proc.BeginErrorReadLine();
                try { await proc.WaitForExitAsync(ct); }
                catch (OperationCanceledException)
                {
                    if (!proc.HasExited) proc.Kill(true);
                    await proc.WaitForExitAsync();
                    throw;
                }
                var files = dir.GetFiles("page-*.jpg").OrderBy(f => f.Name).ToArray();
                if (proc.ExitCode != 0 || files.Length == 0) throw new RecognitionException("InvalidPdf");
                if (files.Length > MaxPages || files.Sum(f => f.Length) > MaxBytes)
                    throw new RecognitionException("PdfLimit");
                return files.Select(f => Encode(File.ReadAllBytes(f.FullName))).ToArray();
            }
            finally { dir.Delete(true); }
        }
        return [Encode(input)];
    }

    // 仅取首两页的文本层。扫描件或未安装工具时使用默认方案，不额外调用模型。
    public async Task<string> TextAsync(byte[] input, CancellationToken ct)
    {
        if (!input.AsSpan().StartsWith("%PDF-"u8)) return "";
        var sibling = Path.Combine(Path.GetDirectoryName(config["Ai:PdfRenderer"]) ?? "", "pdftotext.exe");
        var git = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Git","mingw64","bin","pdftotext.exe");
        var tool = config["Ai:PdfText"] ?? (File.Exists(sibling) ? sibling : File.Exists(git) ? git : "pdftotext");
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(6));
        using var process = new Process { StartInfo = new ProcessStartInfo(tool)
        {
            UseShellExecute=false, CreateNoWindow=true, RedirectStandardInput=true, RedirectStandardOutput=true,
            RedirectStandardError=true, StandardOutputEncoding=System.Text.Encoding.UTF8,
            ArgumentList = { "-q", "-l", "2", "-enc", "UTF-8", "-", "-" }
        }};
        try
        {
            if (!process.Start()) return "";
            using var stop = timeout.Token.Register(() => { try { if(!process.HasExited) process.Kill(true); } catch (InvalidOperationException) { } });
            process.BeginErrorReadLine();
            var output = new char[131072];
            var read = process.StandardOutput.ReadBlockAsync(output.AsMemory(),timeout.Token);
            await process.StandardInput.BaseStream.WriteAsync(input,timeout.Token);
            process.StandardInput.Close();
            var count = await read;
            if (count==output.Length) { if(!process.HasExited) process.Kill(true); return ""; }
            await process.WaitForExitAsync(timeout.Token);
            return process.ExitCode==0 ? new string(output,0,count) : "";
        }
        catch (Exception ex) when (!ct.IsCancellationRequested &&
            ex is IOException or OperationCanceledException or System.ComponentModel.Win32Exception) { return ""; }
    }

    private static string Encode(byte[] data)
    {
        var mime = data.AsSpan().StartsWith(new byte[] { 255, 216, 255 }) ? "jpeg" :
            data.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }) ? "png" :
            throw new RecognitionException("UnsupportedFile");
        if (data.Length > 7 * 1024 * 1024) throw new RecognitionException("ImageLimit");
        return $"data:image/{mime};base64,{Convert.ToBase64String(data)}";
    }
}
