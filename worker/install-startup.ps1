# Adds a Startup shortcut so the worker runs quietly in the background every time you log in.
# Usage: powershell -ExecutionPolicy Bypass -File worker\install-startup.ps1 -Python C:\path\to\venv\Scripts\pythonw.exe
param(
  [Parameter(Mandatory = $true)][string]$Python,
  [switch]$Remove
)
$startup = [Environment]::GetFolderPath('Startup')
$link = Join-Path $startup 'Captions worker.lnk'
if ($Remove) {
  Remove-Item $link -ErrorAction SilentlyContinue
  Write-Output "Removed $link"
  return
}
$worker = Join-Path $PSScriptRoot 'worker.py'
if (-not (Test-Path $Python)) { throw "Python not found at $Python" }
if (-not (Test-Path (Join-Path $PSScriptRoot '.env'))) { throw "Create worker\.env first (see README)" }
$shell = New-Object -ComObject WScript.Shell
$s = $shell.CreateShortcut($link)
$s.TargetPath = $Python
$s.Arguments = "`"$worker`""
$s.WorkingDirectory = $PSScriptRoot
$s.WindowStyle = 7
$s.Description = 'Captions transcription worker'
$s.Save()
Write-Output "Installed $link"
