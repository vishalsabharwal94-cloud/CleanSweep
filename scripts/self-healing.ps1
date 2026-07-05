param(
    [string]$Action = 'scan'
)
$ErrorActionPreference = "SilentlyContinue"
$report = @{
    success = $true
    status = "healthy"
    issues = @()
    repaired = $false
}

$scriptsDir = $PSScriptRoot

if ($Action -eq 'repair') {
    # Attempt to fix Execution Policy for CurrentUser
    Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope CurrentUser -Force -ErrorAction SilentlyContinue
    $report.repaired = $true
}

# 1. Check Execution Policy
$policy = Get-ExecutionPolicy -Scope CurrentUser
if ($policy -ne 'Bypass' -and $policy -ne 'Unrestricted') {
    $report.status = "degraded"
    $report.issues += "ExecutionPolicy is set to $policy. Scripts may be blocked."
}

# 2. Check Script Integrity (Ensure main scripts exist)
$criticalScripts = @('boost-mode.ps1', 'deep-cleaner.ps1', 'disk-analyzer.ps1', 'scan-leftovers.ps1')
foreach ($script in $criticalScripts) {
    if (-not (Test-Path (Join-Path $scriptsDir $script))) {
        $report.status = "critical"
        $report.issues += "Missing critical file: $script. Antivirus may have quarantined it."
    }
}

# 3. Test JSON Serialization
try {
    $test = @{ test = "ok" } | ConvertTo-Json -Compress -ErrorAction Stop
    if (-not $test) { throw "Empty" }
} catch {
    $report.status = "critical"
    $report.issues += "PowerShell JSON serialization is failing."
}

$report | ConvertTo-Json -Compress
