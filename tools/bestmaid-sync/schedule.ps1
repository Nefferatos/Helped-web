param([ValidateSet("preview","apply","remove")][string]$Mode="preview")
$ErrorActionPreference = "Stop"
$name = "RinzinBestMaid"
$existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if ($existing -and $existing.Description -ne "Rinzin BestMaid profile sync") {
    throw "A different task already uses this name."
}
if ($Mode -eq "remove") {
    if ($existing) { Unregister-ScheduledTask -TaskName $name -Confirm:$false }
    return
}
if ((Get-TimeZone).Id -ne "Singapore Standard Time") { throw "Set the PC clock to Singapore time first." }
if ($Mode -eq "apply" -and !(Test-Path -LiteralPath "$env:LOCALAPPDATA\RinzinBestMaid\session.bin")) {
    throw "Complete sign-in and review the preview first."
}
$node = (Get-Command node.exe).Source
$runner = Join-Path $PSScriptRoot "run.cjs"
$action = New-ScheduledTaskAction -Execute $node -Argument ('"' + $runner + '" ' + $Mode) -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Daily -At "00:00"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 3) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$user = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $name -Description "Rinzin BestMaid profile sync" -Action $action -Trigger $trigger -Settings $settings -Principal $user -Force
