# Rebuilds every model in public/models with Blender.
#   powershell -File scripts/blender/run.ps1            (all models)
#   powershell -File scripts/blender/run.ps1 coin chip  (just these)
# Uses `blender` from PATH, else the Microsoft Store build (its app alias is blender-launcher.exe;
# on PCs with Smart App Control on, only the Store build is allowed to run).
$root = Resolve-Path "$PSScriptRoot\..\.."
$exe = (Get-Command blender -ErrorAction SilentlyContinue).Source
if (-not $exe) { $exe = "$env:LOCALAPPDATA\Microsoft\WindowsApps\blender-launcher.exe" }
if (-not (Test-Path $exe)) { Write-Error "Blender not found. Install it: winget install 9PP3C07GTVRH --source msstore"; exit 1 }
$argv = @('-b', '-P', "`"$root\scripts\blender\make-models.py`"", '--', "`"$root\public\models`"") + $args
$p = Start-Process -FilePath $exe -ArgumentList $argv -Wait -PassThru -NoNewWindow
Get-ChildItem "$root\public\models" | Format-Table Name, Length, LastWriteTime
exit $p.ExitCode
