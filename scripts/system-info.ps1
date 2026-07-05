# system-info.ps1
# Get PC specs: CPU, GPU, RAM, OS

try {
    # CPU
    $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
    $cpuInfo = @{
        Name = $cpu.Name
        Cores = $cpu.NumberOfCores
        Threads = $cpu.NumberOfLogicalProcessors
        ClockSpeed = "$([math]::Round($cpu.MaxClockSpeed / 1000.0, 2)) GHz"
    }

    # GPU
    $gpus = Get-CimInstance Win32_VideoController
    $gpuInfo = @()
    foreach ($gpu in $gpus) {
        $vram = if ($gpu.AdapterRAM) { "$([math]::Round($gpu.AdapterRAM / 1GB, 2)) GB" } else { "Unknown" }
        $gpuInfo += @{
            Name = $gpu.Name
            VRAM = $vram
            DriverVersion = $gpu.DriverVersion
        }
    }

    # RAM
    $ramTotal = Get-CimInstance Win32_ComputerSystem | Select-Object -ExpandProperty TotalPhysicalMemory
    $ramTotalGB = [math]::Round($ramTotal / 1GB, 2)
    
    $ramSticks = Get-CimInstance Win32_PhysicalMemory
    $speed = if ($ramSticks) { "$($ramSticks[0].Speed) MHz" } else { "Unknown" }
    
    $ramInfo = @{
        TotalGB = $ramTotalGB
        Speed = $speed
        Sticks = $ramSticks.Count
    }

    # OS
    $os = Get-CimInstance Win32_OperatingSystem
    $osInfo = @{
        Name = $os.Caption
        Version = $os.Version
        Build = $os.BuildNumber
        Architecture = $os.OSArchitecture
        InstallDate = $os.InstallDate.ToString("yyyy-MM-dd")
    }

    $result = @{
        CPU = $cpuInfo
        GPU = $gpuInfo
        RAM = $ramInfo
        OS = $osInfo
    }

    $result | ConvertTo-Json -Depth 4
} catch {
    @{ error = $_.Exception.Message } | ConvertTo-Json
}
