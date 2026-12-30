param(
    # Distribution build: the app no longer bundles the addon manager, the
    # settings page offers to download it instead. Without this switch the
    # build is a self-use / dev build and keeps the manager bundled.
    [switch]$ForDistribution
)

$ErrorActionPreference = "Stop"
node (Join-Path $PSScriptRoot "sync-version.mjs")
if ($LASTEXITCODE) { throw "Version sync failed" }

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$native = Join-Path $root "native"
$project = Join-Path $native "NeonScope.csproj"
$dist = Join-Path $root "dist"
$cache = Join-Path $root ".build-cache"

$env:TEMP = Join-Path $cache "temp"
$env:TMP = $env:TEMP
$env:DOTNET_CLI_HOME = Join-Path $cache "dotnet-home"
$env:NUGET_PACKAGES = Join-Path $cache "nuget-packages"
$env:NUGET_HTTP_CACHE_PATH = Join-Path $cache "nuget-http"
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = "1"
$env:DOTNET_NOLOGO = "1"

New-Item -ItemType Directory -Force $env:TEMP, $env:DOTNET_CLI_HOME, $env:NUGET_PACKAGES, $env:NUGET_HTTP_CACHE_PATH | Out-Null

# Stage only the files selected below. Never remove a portable user profile in dist.
$publish = Join-Path $cache "publish"
$stage = Join-Path $cache ("package-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force $dist, $stage | Out-Null

Write-Host "Publishing NEON//SCOPE (single-file, win-x64)..." -ForegroundColor Magenta

# The web assets are packed into the single-file EXE, so the flag has to be
# flipped in the source BEFORE publish and restored afterwards.
$corePath = Join-Path $root "js\core.js"
$coreOriginal = $null
if ($ForDistribution) {
    $originalBytes = [IO.File]::ReadAllBytes($corePath)
    $coreOriginal = [IO.File]::ReadAllText($corePath)
    $patched = $coreOriginal.Replace('export const APP_ADDON_MANAGER_BUNDLED = true;', 'export const APP_ADDON_MANAGER_BUNDLED = false;')
    if ($patched -eq $coreOriginal) { throw "APP_ADDON_MANAGER_BUNDLED flag not found; distribution build would still bundle the manager" }
    Set-Content -Path $corePath -Value $patched -Encoding UTF8 -NoNewline
    Write-Host "  distribution build: plugin manager is NOT bundled" -ForegroundColor Yellow
}

try {
dotnet publish $project `
    -c Release `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -o $publish
    if ($LASTEXITCODE) { throw "dotnet publish failed" }
}
finally {
    if ($coreOriginal -ne $null) {
        [IO.File]::WriteAllBytes($corePath, $originalBytes)
        Write-Host "  restored js/core.js" -ForegroundColor Yellow
    }
}

node (Join-Path $root "sync-version.mjs") --check
if ($LASTEXITCODE) { throw "Post-build version check failed" }

Copy-Item -LiteralPath (Join-Path $publish 'NEON-SCOPE.exe') -Destination $stage
foreach ($name in 'EXE使用说明.txt','README.md','CHANGELOG.md','PLUGIN_SPEC.md','LICENSE','NOTICE','BUTTERCHURN-LICENSE.txt','assets','docs') {
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $stage -Recurse
}
$channel = node --input-type=module -e "import {pathToFileURL} from 'node:url'; console.log((await import(pathToFileURL(process.argv[1]))).APP_CHANNEL_KIND)" (Join-Path $root 'js/core.js')
if ($LASTEXITCODE -or $channel -notin 'stable','canary') { throw "Unknown build channel: $channel" }
foreach ($id in 'aurora','scene-market','stage-key','prism','scene-loop','ledfx') {
    $src = Join-Path $root "plugins/$id"
    $target = Join-Path $stage "plugins/$id"
    $manifest = Get-Content -LiteralPath (Join-Path $src 'plugin.json') -Encoding UTF8 -Raw | ConvertFrom-Json
    if ($manifest.id -ne "tatsukini-neon-$id" -or $manifest.entry -ne 'index.js') {
        throw "Unexpected plugin manifest: $id"
    }
    if ($manifest.compatibility.channels -and $channel -notin $manifest.compatibility.channels) {
        Write-Host "Skipping $id (not available on $channel)"
        continue
    }
    New-Item -ItemType Directory -Force $target | Out-Null
    foreach ($file in 'index.js','plugin.json','README.md','LICENSE','NOTICE') {
        $path = Join-Path $src $file
        if ($file -in 'index.js','plugin.json' -or (Test-Path -LiteralPath $path)) {
            Copy-Item -LiteralPath $path -Destination $target
        }
    }
}
$zip = Join-Path $root 'NEON-SCOPE-win64.zip'
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal -Force
Copy-Item -Path (Join-Path $stage '*') -Destination $dist -Recurse -Force
Write-Host "EXE: $dist/NEON-SCOPE.exe"
Write-Host "ZIP: $zip"
