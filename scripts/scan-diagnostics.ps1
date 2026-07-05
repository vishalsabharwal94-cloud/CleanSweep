$ErrorActionPreference = "SilentlyContinue"

$report = @{}

# 1. CPU & Memory
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem
$report.cpuName = $cpu.Name
$report.cpuLoad = $cpu.LoadPercentage
$report.memTotalGB = [math]::Round($os.TotalVisibleMemorySize / 1MB, 2)
$report.memFreeGB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)

# 2. Battery / Power
$battery = Get-CimInstance Win32_Battery
if ($battery) {
    $report.power = @{
        status = $battery.BatteryStatus
        charge = $battery.EstimatedChargeRemaining
    }
} else {
    $report.power = "Desktop/AC Power"
}

# 3. Disk S.M.A.R.T Health (requires admin for deeper physical disk, using basic for non-admin)
$disks = Get-CimInstance Win32_DiskDrive | Select-Object Model, Status
$report.disks = $disks

# 4. Windows Defender / Antivirus Status
$av = Get-CimInstance -Namespace "root\SecurityCenter2" -ClassName AntivirusProduct | Select-Object displayName, productState
$report.antivirus = $av

# 5. Top 3 RAM Hogging Processes
$procs = Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 3 Name, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet/1MB, 1)}}
$report.topRamHogs = $procs

# 6. Recent Critical System Errors (Last 24 Hours)
$errors = Get-EventLog -LogName System -EntryType Error -After (Get-Date).AddDays(-1) -Newest 3 | Select-Object Source, Message
$report.recentErrors = $errors

$report | ConvertTo-Json -Compress
