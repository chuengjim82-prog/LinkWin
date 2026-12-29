param([string]$Archive)
$ErrorActionPreference = 'Stop'
$version = '26.09.0'
$url = "https://github.com/oschwartz10612/poppler-windows/releases/download/v$version-0/Release-$version-0.zip"
$sha256 = '7a6f256a0ddf7536182246a5733331bf4677cbcc34f4663774947ad34556c8d0'
$base = Join-Path $PSScriptRoot '../artifacts'
$target = Join-Path $base 'poppler'
if (Test-Path -LiteralPath $target) { throw "Target already exists: $target. Check version before replacing." }
$stage = Join-Path $base ("poppler-stage-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage -Force | Out-Null
if (!$Archive) {
    $Archive = Join-Path $stage 'release.zip'
    Invoke-WebRequest -Uri $url -OutFile $Archive
}
if ((Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash -ne $sha256) { throw 'Unexpected Poppler archive SHA256' }
$output = Join-Path $stage 'runtime'
$zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archive).Path)
try {
    foreach ($entry in $zip.Entries) {
        $name = $entry.FullName.Replace('\','/')
        if (!$name.StartsWith("poppler-$version/")) { continue }
        $relative = $name.Substring("poppler-$version/".Length)
        if ($relative -notmatch '^Library/bin/([^/]+\.dll|pdftoppm\.exe|pdftotext\.exe)$|^share/poppler/.+[^/]$') { continue }
        $path = [IO.Path]::GetFullPath((Join-Path $output $relative))
        if (!$path.StartsWith([IO.Path]::GetFullPath($output) + [IO.Path]::DirectorySeparatorChar)) { throw 'Invalid path' }
        [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path)) | Out-Null
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $path)
    }
} finally { $zip.Dispose() }
foreach ($file in 'pdftoppm.exe','pdftotext.exe','poppler.dll') {
    if (!(Test-Path -LiteralPath (Join-Path $output "Library/bin/$file"))) { throw "Missing $file" }
}
@($url, "SHA256 $sha256") | Set-Content -LiteralPath (Join-Path $output 'SOURCE.txt')
[IO.Directory]::Move([IO.Path]::GetFullPath($output), [IO.Path]::GetFullPath($target))
Write-Output "Docs Poppler ready: $target"
