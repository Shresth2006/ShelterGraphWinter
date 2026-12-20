param(
    [Parameter(Mandatory = $true)] [string] $StagingRoot,
    [string] $Architectures = 'arm64-v8a',
    [switch] $UseWindowsAppCMakeFix,
    [switch] $CopyArtifactToRepo
)
$ErrorActionPreference = 'Stop'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Target = [IO.Path]::GetFullPath($StagingRoot)
if ($Target.Length -gt 30 -or $Target -match '^[A-Za-z]:\\$') {
    throw 'Choose a new, short physical folder, such as C:\wl-build.'
}
if (Test-Path -LiteralPath $Target) { throw 'The staging folder must be new.' }
if ($Target.StartsWith($Repo + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Use a physical folder outside the long repository path.'
}
New-Item -ItemType Directory -Path $Target | Out-Null
# Copy the working source, native project and local configuration, leaving build caches behind.
& robocopy (Join-Path $Repo 'app') (Join-Path $Target 'app') /E /XD node_modules .expo .gradle .kotlin .cxx build dist /XF local.properties /NFL /NDL /NJH /NJS /NP
if ($LASTEXITCODE -ge 8) { throw "Application copy failed ($LASTEXITCODE)." }
& robocopy (Join-Path $Repo 'contracts') (Join-Path $Target 'contracts') /E /NFL /NDL /NJH /NJS /NP
if ($LASTEXITCODE -ge 8) { throw "Contract copy failed ($LASTEXITCODE)." }
Copy-Item -LiteralPath (Join-Path $Repo 'design.md') -Destination $Target
if ($UseWindowsAppCMakeFix) {
    # Configure only the disposable application project. Leave installed dependencies untouched.
    $AppGradle = Join-Path $Target 'app\android\app\build.gradle'
    @'

android {
    externalNativeBuild {
        cmake {
            version "3.31.6"
        }
    }
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=200"
            }
        }
    }
}
'@ | Add-Content -Encoding utf8 -LiteralPath $AppGradle
}
Push-Location (Join-Path $Target 'app')
try {
    $ErrorActionPreference = 'Continue'
    & npm.cmd ci --no-audit --no-fund 2>&1 | Tee-Object -FilePath (Join-Path $Target 'npm-install.log')
    $InstallExit = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($InstallExit -ne 0) { throw 'Dependency installation failed.' }
    Push-Location android
    try {
        $ErrorActionPreference = 'Continue'
        & .\gradlew.bat assembleRelease "-PreactNativeArchitectures=$Architectures" --no-build-cache --max-workers=4 --stacktrace 2>&1 | Tee-Object -FilePath (Join-Path $Target 'gradle-release.log')
        $BuildExit = $LASTEXITCODE
        $ErrorActionPreference = 'Stop'
        if ($BuildExit -ne 0) { throw 'Android release build failed.' }
    } finally { Pop-Location }
    $Apk = Join-Path $Target 'app\android\app\build\outputs\apk\release\app-release.apk'
    if (-not (Test-Path -LiteralPath $Apk)) { throw 'Release APK was not created.' }
    if (-not $CopyArtifactToRepo) {
        Write-Host "Release APK: $Apk"
        return
    }
    $Output = Join-Path $Repo 'app\.expo\releases'
    New-Item -ItemType Directory -Path $Output -Force | Out-Null
    $Destination = Join-Path $Output ('winterlink-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.apk')
    Copy-Item -LiteralPath $Apk -Destination $Destination
    Write-Host "Release APK: $Destination"
} finally { Pop-Location }
