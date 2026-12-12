# Run on the Windows PC where Q: is mounted. This script never removes VPS files.
param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-f0-9]{64}$')]
    [string]$ExpectedCatalog
)
$ErrorActionPreference = 'Stop'
$destination = 'Q:\Mercury Archive'
$batchName = '2026-12-11-remaining-mercury'
$remoteRoot = '/opt/ogzprime/archives/2026-12-11-remaining-mercury'
$vps = 'linuxuser@45.76.11.192'
if (-not (Test-Path -LiteralPath 'Q:\' -PathType Container)) {
    throw 'Q: is not mounted. No transfer was attempted.'
}
Get-Command scp -ErrorAction Stop | Out-Null
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$batch = Join-Path $destination $batchName
if (Test-Path -LiteralPath $batch) {
    throw "Destination already exists: $batch. Preserve it and inspect before retrying."
}
$catalogTemporary = Join-Path $destination "$batchName.TRANSFER-CATALOG.json"
if (Test-Path -LiteralPath $catalogTemporary) {
    throw "A prior transfer catalog exists: $catalogTemporary. Preserve it and inspect before retrying."
}
Push-Location -LiteralPath $destination
try {
    & scp "${vps}:$remoteRoot/TRANSFER-CATALOG.json" "$batchName.TRANSFER-CATALOG.json"
    if ($LASTEXITCODE -ne 0) { throw 'Catalog download failed; partial files are retained.' }
} finally {
    Pop-Location
}
if ((Get-FileHash -LiteralPath $catalogTemporary -Algorithm SHA256).Hash.ToLowerInvariant() -ne $ExpectedCatalog) {
    throw 'Catalog checksum mismatch. No archive transfer or VPS removal is allowed.'
}
$catalog = Get-Content -LiteralPath $catalogTemporary -Raw | ConvertFrom-Json
if ($catalog.destination -ne $batch -or $catalog.remote_root -ne $remoteRoot) {
    throw 'Catalog destination or source does not match this transfer.'
}
$required = [long](($catalog.files | Measure-Object -Property bytes -Sum).Sum) + 268435456
$available = (Get-PSDrive -Name Q -ErrorAction Stop).Free
if ($null -eq $available -or $available -lt $required) {
    throw "Cannot establish sufficient Q: space. Required bytes: $required; reported free: $available."
}
Push-Location -LiteralPath $destination
try {
    & scp -r "${vps}:$remoteRoot" .
    if ($LASTEXITCODE -ne 0) { throw 'Archive transfer failed; VPS originals and partial Q: files are retained.' }
} finally {
    Pop-Location
}
$copiedCatalog = Join-Path $batch 'TRANSFER-CATALOG.json'
if ((Get-FileHash -LiteralPath $copiedCatalog -Algorithm SHA256).Hash.ToLowerInvariant() -ne $ExpectedCatalog) {
    throw 'The copied catalog differs from the approved catalog.'
}
$verified = @()
$names = @{}
$batchPrefix = [IO.Path]::GetFullPath($batch) + [IO.Path]::DirectorySeparatorChar
foreach ($entry in $catalog.files) {
    if ($names.ContainsKey($entry.file)) { throw "Duplicate catalog path: $($entry.file)" }
    $names[$entry.file] = $true
    $path = [IO.Path]::GetFullPath((Join-Path $batch $entry.file))
    if (-not $path.StartsWith($batchPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Catalog member leaves the selected destination.'
    }
    $item = Get-Item -LiteralPath $path -ErrorAction Stop
    if ($item.PSIsContainer -or $item.Length -ne [long]$entry.bytes) { throw "File size mismatch: $path" }
    $actual = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $entry.sha256) { throw "File checksum mismatch: $path" }
    $verified += @{ file = $entry.file; sha256 = $actual; bytes = $item.Length }
}
$receipt = @{
    destination = $batch
    verified_utc = [DateTime]::UtcNow.ToString('o')
    catalog_sha256 = $ExpectedCatalog
    mercury_archives_verified = $catalog.mercury_archives
    log_snapshots_verified = $catalog.log_snapshots
    verified_files = $verified
    original_source_deletion_authorized_by_this_script = $false
}
$receiptPath = Join-Path $batch 'WINDOWS-RECEIPT.json'
if (Test-Path -LiteralPath $receiptPath) { throw 'A returned receipt already exists; preserve it for review.' }
$receipt | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $receiptPath -Encoding UTF8
Push-Location -LiteralPath $batch
try {
    & scp 'WINDOWS-RECEIPT.json' "${vps}:$remoteRoot/WINDOWS-RECEIPT.json"
    if ($LASTEXITCODE -ne 0) { throw "Q: verification succeeded but receipt return failed. Preserve $receiptPath." }
} finally {
    Pop-Location
}
Write-Host "Verified $($catalog.mercury_archives) Mercury archives and $($catalog.log_snapshots) log snapshots. Receipt returned; VPS originals retained."
