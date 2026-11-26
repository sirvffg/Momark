#Requires -Version 5.1
<#
.SYNOPSIS
    下载 draw.io 静态资源（viewer、styles、stencils 与本地编辑器）到 vendor/drawio。

.DESCRIPTION
    Momark 的 ```drawio 代码块依赖本地 drawio 目录：
    - 渲染：js/viewer-static.min.js + styles + stencils
    - 编辑：index.html 的 embed 模式

    这个脚本只负责下载解压，产物在 vendor/ 下且不进入 git。

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\fetch-drawio.ps1
#>
[CmdletBinding()]
param(
    [string]$Version = 'v32.7.4',
    [string]$Target = ''
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
if (-not $Target) {
    $Target = Join-Path $root 'vendor/drawio'
}

if (Test-Path -LiteralPath (Join-Path $Target 'index.html')) {
    Write-Host "draw.io 已存在：$Target" -ForegroundColor Green
    return
}

$url = "https://github.com/jgraph/drawio/releases/download/$Version/draw.war"
$tmpZip = Join-Path $env:TEMP "momark-drawio-$Version.zip"
$tmpDir = Join-Path $env:TEMP "momark-drawio-$Version"

Write-Host "下载 $url"
curl.exe -fL $url -o $tmpZip
if ($LASTEXITCODE -ne 0) {
    throw "下载失败（退出码 $LASTEXITCODE）：$url"
}

if (Test-Path -LiteralPath $tmpDir) {
    Remove-Item -LiteralPath $tmpDir -Recurse -Force
}
Write-Host '解压 drawio webapp'
Expand-Archive -LiteralPath $tmpZip -DestinationPath $tmpDir -Force

New-Item -ItemType Directory -Path $Target -Force | Out-Null
Copy-Item -Path (Join-Path $tmpDir '*') -Destination $Target -Recurse -Force

Remove-Item -LiteralPath $tmpZip -Force
Remove-Item -LiteralPath $tmpDir -Recurse -Force

$size = [math]::Round(((Get-ChildItem -LiteralPath $Target -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB, 1)
Write-Host "完成：$Target（$size MB）" -ForegroundColor Green
