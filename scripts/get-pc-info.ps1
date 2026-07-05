$ErrorActionPreference = 'SilentlyContinue'

# CPU
$cpuInfo = Get-CimInstance Win32_Processor | Select-Object -First 1
$cpu = @{
    Name = $cpuInfo.Name.Trim()
    Cores = $cpuInfo.NumberOfCores
    Threads = $cpuInfo.NumberOfLogicalProcessors
    ClockSpeed = "$([math]::Round($cpuInfo.MaxClockSpeed / 1000, 2)) GHz"
}

# GPU
$gpuInfo = Get-CimInstance Win32_VideoController
$gpus = @()
foreach ($g in $gpuInfo) {
    $vramGB = if ($g.AdapterRAM) { [math]::Round($g.AdapterRAM / 1GB, 1) } else { 0 }
    $gpus += @{
        Name = $g.Name
        VRAM = if ($vramGB -gt 0) { "$vramGB GB" } else { "Shared/Unknown" }
        DriverVersion = $g.DriverVersion
    }
}

# RAM
$mem = Get-CimInstance Win32_PhysicalMemory
$totalRamGB = 0
$speed = 0
$sticks = 0
foreach ($m in $mem) {
    $totalRamGB += [math]::Round($m.Capacity / 1GB, 1)
    if ($m.Speed -gt 0) { $speed = $m.Speed }
    $sticks++
}
$ram = @{
    TotalGB = $totalRamGB
    Speed = if ($speed -gt 0) { "$speed MHz" } else { "Unknown" }
    Sticks = $sticks
}

# OS
$osInfo = Get-CimInstance Win32_OperatingSystem
$os = @{
    Name = $osInfo.Caption
    Architecture = $osInfo.OSArchitecture
    Version = $osInfo.Version
    Build = $osInfo.BuildNumber
    InstallDate = $osInfo.InstallDate.ToShortDateString()
}

$result = @{
    CPU = $cpu
    GPU = $gpus
    RAM = $ram
    OS = $os
}

$result | ConvertTo-Json -Depth 4
