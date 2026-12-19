# Default to isolated synthetic data. Only -Apply connects to the project databases.
[CmdletBinding()]
param([switch]$Apply, [switch]$Reverse, [switch]$Fixture, [switch]$UseExistingBackup, [switch]$QuoteTemplates, [switch]$Quotes)
$ErrorActionPreference = 'Stop'
if ($Quotes -and $QuoteTemplates) { throw 'Choose either Quotes or QuoteTemplates' }
if ($Fixture -and $Apply) { throw 'Fixture runs only on isolated temporary catalogs' }
if ($UseExistingBackup -and !$Apply) { throw 'UseExistingBackup requires Apply' }
if (!$Apply) { $Fixture = $true }
$names = 'LinkWinBase','LinkWinBzss','LinkWinFile','LinkWinLogs'
if ($QuoteTemplates -or $Quotes) { $names = @('LinkWinBzss') }
$sql = Get-Content (Join-Path $PSScriptRoot 'MixedIds.sql') -Raw -Encoding utf8
$feeView = Get-Content (Join-Path $PSScriptRoot 'vw_Base_Serv4ItemCost.sql') -Raw -Encoding utf8
$prefix = ''
if ($Fixture) {
    $prefix = 'LinkWinTests_' + [guid]::NewGuid().ToString('N') + '_'
    $connection = 'Server=.;Database=master;Integrated Security=true;TrustServerCertificate=true;Pooling=false'
} else {
    $config = Get-Content (Join-Path $PSScriptRoot '../../src/LinkWin.Api.Base/appsettings.Development.json') -Raw | ConvertFrom-Json
    $builder = [System.Data.SqlClient.SqlConnectionStringBuilder]::new($config.Db.Base)
    if ($builder.InitialCatalog -ne 'LinkWinBase') { throw 'Unexpected Base catalog' }
    $connection = $builder.ConnectionString
}
$db = [System.Data.SqlClient.SqlConnection]::new($connection)
$created = @()
function Invoke-LinkWinBatch([string]$Text) {
    $command = $db.CreateCommand()
    try {
        $command.CommandTimeout = 180
        $command.CommandText = $Text
        [void]$command.ExecuteNonQuery()
    } finally { $command.Dispose() }
}
try {
    $db.Open()
    if ($Fixture) {
        $columns = Import-Csv (Join-Path $PSScriptRoot '../md/IdFieldReview.csv') -Encoding utf8
        if ($QuoteTemplates) {
            $columns = $columns | Where-Object { $_.表 -match '^tb_Fins(Cg|Xs)_Bj(TplInfo|TplItem|Info)$' }
        } elseif ($Quotes) {
            $columns = $columns | Where-Object { $_.表 -match '^tb_(Fins(Cg|Xs)_Bj(Info|Item)|Order_(BaseInfo|ServiceCost))$' }
        }
        foreach ($name in $names) {
            $catalog = $prefix + $name
            Invoke-LinkWinBatch "CREATE DATABASE [$catalog]"
            $created += $catalog
            $db.ChangeDatabase($catalog)
            foreach ($group in ($columns | Where-Object { $_.数据库 -eq $name -and $_.当前类型 -in 'int','bigint' } | Group-Object 表)) {
                $table = $group.Name
                if ($table -notmatch '^tb_\w+$') { throw 'Unexpected table' }
                $defs = foreach ($row in $group.Group) {
                    if ($row.字段 -notmatch '^\w+$') { throw 'Unexpected column' }
                    $type = $row.当前类型
                    if ($QuoteTemplates -or $Quotes) {
                        $type = $row.建议类型
                        if ($QuoteTemplates -and $row.混用方案 -eq '第三批转 int' -and !$Reverse) { $type = 'bigint' }
                        if ($row.混用方案 -eq '第四批转 int' -and ($QuoteTemplates -or !$Reverse)) { $type = 'bigint' }
                    }
                    if ($Reverse -and $row.混用方案 -eq '转 int') { $type = 'int' }
                    $opts = if ($row.主键 -eq '是') { 'IDENTITY PRIMARY KEY' } else { 'NULL' }
                    "[$($row.字段)] $type $opts"
                }
                Invoke-LinkWinBatch "CREATE TABLE dbo.[$table] ($($defs -join ',')); INSERT dbo.[$table] DEFAULT VALUES"
            }
        }
        if ($Quotes) {
            $source = if ($Reverse) { 'int' } else { 'bigint' }
            foreach ($kind in 'Cg','Xs') {
                $tbl = "tb_Fins${kind}_BjItem"
                $field = "${kind}BjInfoId"
                Invoke-LinkWinBatch "UPDATE dbo.[$tbl] SET [$field]=1; ALTER TABLE dbo.[$tbl] ALTER COLUMN [$field] $source NOT NULL; CREATE INDEX [IX_${tbl}_$field] ON dbo.[$tbl]([$field])"
            }
            Invoke-LinkWinBatch 'UPDATE dbo.tb_Order_BaseInfo SET XsBjInfoId=1; ALTER TABLE dbo.tb_Order_ServiceCost ADD Direction int NOT NULL DEFAULT 1'
            Invoke-LinkWinBatch 'UPDATE dbo.tb_Order_ServiceCost SET XsBjItemId=1; INSERT dbo.tb_Order_ServiceCost(Direction,CgBjItemId) VALUES(2,1)'
            Invoke-LinkWinBatch 'CREATE VIEW dbo.vw_Order_BaseInfoHy AS SELECT Id, XsBjInfoId FROM dbo.tb_Order_BaseInfo'
        } elseif ($QuoteTemplates) {
            foreach ($kind in 'Cg','Xs') {
                foreach ($table in 'BjInfo','BjTplItem') {
                    $tbl = "tb_Fins${kind}_$table"
                    $field = "${kind}BjTplId"
                    Invoke-LinkWinBatch "UPDATE dbo.[$tbl] SET [$field]=1; ALTER TABLE dbo.[$tbl] ALTER COLUMN [$field] $(if ($Reverse) {'int'} else {'bigint'}) NOT NULL; CREATE INDEX [IX_${tbl}_$field] ON dbo.[$tbl]([$field])"
                }
            }
        } else {
            Invoke-LinkWinBatch 'CREATE INDEX IX_Test ON dbo.tb_Logs_Access(AppsId DESC) INCLUDE(UserId) WHERE AppsId IS NOT NULL; UPDATE dbo.tb_Logs_Access SET AppsId=1,UserId=2'
        }
    }
    if ($Apply -and !$UseExistingBackup) {
        $suffix = (Get-Date -Format yyyyMMdd_HHmmss) + '_' + [guid]::NewGuid().ToString('N').Substring(0,8)
        foreach ($name in $names) {
            $file = "MixedIds_${name}_$suffix.bak"
            Invoke-LinkWinBatch "BACKUP DATABASE [$name] TO DISK=N'$file' WITH COPY_ONLY,CHECKSUM,COMPRESSION; RESTORE VERIFYONLY FROM DISK=N'$file' WITH CHECKSUM"
            Write-Output "Verified in SQL Server default backup directory: $file"
        }
    }
    if ($UseExistingBackup) { Write-Output 'Backup and verification skipped by request.' }
    $tx = $db.BeginTransaction()
    try {
        foreach ($name in $names) {
            $catalog = $prefix + $name
            $command = $db.CreateCommand()
            $command.Transaction = $tx
            $command.CommandTimeout = 120
            $command.CommandText = "USE [$catalog];" + [Environment]::NewLine + $sql
            [void]$command.Parameters.AddWithValue('@logical',$name)
            [void]$command.Parameters.AddWithValue('@quoteTemplates',[bool]$QuoteTemplates)
            [void]$command.Parameters.AddWithValue('@quotes',[bool]$Quotes)
            [void]$command.Parameters.AddWithValue('@feeView',$feeView)
            [void]$command.Parameters.AddWithValue('@catalog',$catalog)
            [void]$command.Parameters.AddWithValue('@source',$(if ($Reverse) {'int'} else {'bigint'}))
            [void]$command.Parameters.AddWithValue('@target',$(if ($Reverse) {'bigint'} else {'int'}))
            try { Write-Output ($command.ExecuteScalar()) } finally { $command.Dispose() }
        }
        if ($Apply) { $tx.Commit(); Write-Output "Committed: $($names -join ', ')" }
        else { $tx.Rollback(); Write-Output 'Trial rolled back' }
    } finally { $tx.Dispose() }
} finally {
    try {
        if ($created.Count -gt 0) {
            $db.ChangeDatabase('master')
            foreach ($catalog in $created) {
                if ($catalog -notmatch '^LinkWinTests_[a-f0-9]{32}_LinkWin(Base|Bzss|File|Logs)$') { throw 'Unexpected fixture name' }
                Invoke-LinkWinBatch "DROP DATABASE [$catalog]"
            }
        }
    } finally { $db.Dispose() }
}
