using System.IO.Pipelines;
using System.Reflection;
using LinkWin.Api.File.Controllers;
using LinkWin.Core.Dtos;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.IntegrationTests;

public class AvatarUploadTests
{
    [Theory]
    [InlineData(144834)]
    [InlineData(UserAvatar.MaxBytes)]
    [InlineData(UserAvatar.MaxBytes + 1)]
    public async Task AvatarFormBuffersValidFilesInMemoryAndRejectsOversizeFiles(int size)
    {
        var action = typeof(AvatarController).GetMethod(nameof(AvatarController.Upload))!;
        var limits = action.GetCustomAttribute<RequestFormLimitsAttribute>()!;
        Assert.True(limits.MemoryBufferThreshold >= UserAvatar.MaxBytes);
        var options = new FormOptions
        {
            MemoryBufferThreshold = limits.MemoryBufferThreshold,
            MultipartBodyLengthLimit = limits.MultipartBodyLengthLimit
        };

        using var body = new MultipartFormDataContent();
        body.Add(new ByteArrayContent(new byte[size]), "file", "avatar.png");
        var request = new DefaultHttpContext().Request;
        request.ContentType = body.Headers.ContentType!.ToString();
        // 与 Kestrel 一样用不可回退的请求流，确保覆盖 multipart 的文件缓冲。
        await using var input = PipeReader.Create(await body.ReadAsStreamAsync()).AsStream();
        request.Body = input;
        var form = new FormFeature(request, options);
        if (size > UserAvatar.MaxBytes)
        {
            await Assert.ThrowsAsync<InvalidDataException>(() => form.ReadFormAsync(default));
            return;
        }

        var file = Assert.Single((await form.ReadFormAsync(default)).Files);
        Assert.Equal(size, file.Length);
        await using var stream = file.OpenReadStream();
        Assert.True(stream.CanSeek);
    }
}
