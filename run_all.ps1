$ErrorActionPreference = "Continue"

$pythonExe = "python"
$pythonArgs = @()

if (Get-Command py -ErrorAction SilentlyContinue) {
    $pythonExe = "py"
    $pythonArgs = @("-3")
}

$scripts = @(
    "scripts/agnet_health.py",
    "scripts/agnet_get_vendors.py",
    "scripts/agnet_submit_order.py",
    "scripts/cis_inventory.py",
    "scripts/cis_shipment.py",
    "scripts/ods_health.py",
    "scripts/ods_post.py"
)

foreach ($script in $scripts) {
    Write-Host ""
    Write-Host ("=" * 80)
    Write-Host "Running $script"
    Write-Host ("=" * 80)

    & $pythonExe @pythonArgs $script

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Python exited with code $LASTEXITCODE for $script" -ForegroundColor Yellow
    }
}
