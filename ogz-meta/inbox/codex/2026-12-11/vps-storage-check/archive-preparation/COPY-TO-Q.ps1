# Run in Windows PowerShell on the PC where Q: is mounted.
# Copies and verifies the first batch; never removes VPS originals.
$ErrorActionPreference = 'Stop'
$destination = 'Q:\Mercury Archive'
$batchName = '2026-12-11-storage'
$remoteRoot = '/opt/ogzprime/archives/2026-12-11-storage'
$vps = 'linuxuser@45.76.11.192'
$expectedCatalog = 'ec2ff9ec6fd6652991eaa27c091be1093ab8b13c5f13b57051350472fa26c6ab'
if (-not (Test-Path -LiteralPath 'Q:\' -PathType Container)) {
    throw 'Q: is not mounted. No archive transfer was attempted.'
}
Get-Command scp -ErrorAction Stop | Out-Null
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$batch = Join-Path $destination $batchName
if (Test-Path -LiteralPath $batch) {
    throw "Destination already exists: $batch. Preserve it and inspect before retrying."
}
Push-Location -LiteralPath $destination
try {
    # A relative local target avoids ambiguity between a Windows drive and scp host syntax.
    & scp -r "${vps}:$remoteRoot" .
    if ($LASTEXITCODE -ne 0) { throw 'Archive copy failed; any partial local copy is retained.' }
} finally {
    Pop-Location
}
$catalogPath = Join-Path $batch 'CATALOG.json'
if ((Get-FileHash -LiteralPath $catalogPath -Algorithm SHA256).Hash -ne $expectedCatalog) {
    throw 'Catalog checksum mismatch. VPS originals must remain untouched.'
}
$catalog = Get-Content -LiteralPath $catalogPath -Raw | ConvertFrom-Json
$verified = @()
foreach ($entry in $catalog) {
    foreach ($pair in @(
        @{ Name = $entry.archive; Expected = $entry.archive_sha256 },
        @{ Name = $entry.manifest; Expected = $entry.manifest_sha256 }
    )) {
        $path = Join-Path $batch $pair.Name
        $actual = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actual -ne $pair.Expected) { throw "Checksum mismatch: $path" }
        $verified += @{ file = $pair.Name; sha256 = $actual; bytes = (Get-Item -LiteralPath $path).Length }
    }
}
$receipt = @{
    destination = $batch
    verified_utc = [DateTime]::UtcNow.ToString('o')
    catalog_sha256 = $expectedCatalog
    archives_verified = @($catalog).Count
    verified_files = $verified
    original_source_deletion_authorized_by_this_script = $false
}
$receiptPath = Join-Path $batch 'WINDOWS-RECEIPT.json'
$receipt | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $receiptPath -Encoding UTF8
Push-Location -LiteralPath $batch
try {
    & scp 'WINDOWS-RECEIPT.json' "${vps}:$remoteRoot/WINDOWS-RECEIPT.json"
    if ($LASTEXITCODE -ne 0) {
        throw "Local hashes passed, but receipt upload failed. Keep $receiptPath for verification."
    }
} finally {
    Pop-Location
}
Write-Host "Verified $(@($catalog).Count) archives in $batch. Receipt returned to VPS; originals retained."
