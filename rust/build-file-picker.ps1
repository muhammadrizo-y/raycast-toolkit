param(
    [switch] $SkipArm64,
    [switch] $PrepareArm64Sdk
)

$ErrorActionPreference = "Stop"
if (Test-Path Variable:\PSNativeCommandUseErrorActionPreference) {
    # xwin exits non-zero after unpacking when it cannot create header
    # symlinks; the script checks for the libraries itself.
    $PSNativeCommandUseErrorActionPreference = $false
}

$crate = Join-Path $PSScriptRoot "file-picker"
$assets = Join-Path $PSScriptRoot "..\assets\file-picker"
$toolkitCache = Join-Path $env:LOCALAPPDATA "raycast-toolkit"
$arm64Sdk = if ($env:RAYCAST_WIN_ARM64_SDK) {
    $env:RAYCAST_WIN_ARM64_SDK
} else {
    Join-Path $toolkitCache "xwin-aarch64"
}
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$cargoHome = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { Join-Path $HOME ".cargo" }
$rustupHome = if ($env:RUSTUP_HOME) { $env:RUSTUP_HOME } else { Join-Path $HOME ".rustup" }

function Set-EncodedRustFlags([string[]] $extraFlags) {
    $flags = @(
        "-C",
        "target-feature=+crt-static",
        "-C",
        "link-arg=/Brepro",
        "--remap-path-prefix",
        "$repoRoot=/workspace",
        "--remap-path-prefix",
        "$cargoHome=/cargo",
        "--remap-path-prefix",
        "$rustupHome=/rustup"
    ) + $extraFlags

    # CARGO_ENCODED_RUSTFLAGS keeps paths with spaces intact and overrides both
    # RUSTFLAGS and .cargo/config.toml.
    $env:CARGO_ENCODED_RUSTFLAGS = $flags -join [char]0x1f
    Remove-Item Env:\RUSTFLAGS -ErrorAction SilentlyContinue
}

New-Item -ItemType Directory -Force $assets | Out-Null

function Test-Arm64Sdk([string] $Root) {
    $required = @(
        "crt\lib\aarch64\libcmt.lib",
        "sdk\lib\um\aarch64\ntdll.lib",
        "sdk\lib\ucrt\aarch64\ucrt.lib"
    )

    foreach ($relativePath in $required) {
        if (-not (Test-Path (Join-Path $Root $relativePath))) {
            return $false
        }
    }

    return $true
}

function Get-Arm64Linker {
    $vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
    if (-not (Test-Path $vswhere)) {
        return $null
    }

    $installPath = & $vswhere -latest -products * -property installationPath
    if (-not $installPath) {
        return $null
    }

    $linker = Get-ChildItem (Join-Path $installPath "VC\Tools\MSVC\*\bin\Hostx64\x64\link.exe") -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending |
        Select-Object -First 1

    if (-not $linker) {
        return $null
    }

    return $linker.FullName
}

$previousEncodedRustFlags = $env:CARGO_ENCODED_RUSTFLAGS
$previousRustFlags = $env:RUSTFLAGS
$previousArm64Linker = $env:CARGO_TARGET_AARCH64_PC_WINDOWS_MSVC_LINKER

try {
    Set-EncodedRustFlags @()

    Push-Location $crate
    try {
        rustup target add x86_64-pc-windows-msvc
        cargo build --release --target x86_64-pc-windows-msvc
        if ($LASTEXITCODE -ne 0) {
            throw "x64 build failed with exit code $LASTEXITCODE."
        }
        Copy-Item "target\x86_64-pc-windows-msvc\release\raycast-toolkit-file-picker.exe" (Join-Path $assets "file-picker-win32-x64.exe") -Force
    } finally {
        Pop-Location
    }

    if ($SkipArm64) {
        exit 0
    }

    if (-not (Test-Arm64Sdk $arm64Sdk) -and $PrepareArm64Sdk) {
        if (-not (Get-Command xwin -ErrorAction SilentlyContinue)) {
            cargo install xwin --locked
            if ($LASTEXITCODE -ne 0) {
                throw "Could not install xwin."
            }
        }

        New-Item -ItemType Directory -Force $arm64Sdk | Out-Null
        New-Item -ItemType Directory -Force (Join-Path $toolkitCache "xwin-cache") | Out-Null

        # xwin fails to create header symlinks without Developer Mode or an
        # elevated shell, but it still unpacks the ARM64 libraries we link
        # against, so the build continues if Test-Arm64Sdk succeeds below.
        Write-Host "Preparing the ARM64 SDK with xwin. A symlink error after unpacking is expected; the build continues if the libraries are present."
        & xwin --accept-license --arch aarch64 --cache-dir (Join-Path $toolkitCache "xwin-cache") splat --disable-symlinks --output $arm64Sdk
    }

    $linker = Get-Arm64Linker
    if (-not (Test-Arm64Sdk $arm64Sdk) -or -not $linker) {
        $committedExecutable = Join-Path $assets "file-picker-win32-arm64.exe"
        if (Test-Path $committedExecutable) {
            Write-Warning "Skipping the ARM64 build: the ARM64 SDK or MSVC linker was not found. Keeping the existing $committedExecutable. Run rust\build-file-picker.ps1 -PrepareArm64Sdk to set up cross-compilation."
        } else {
            throw "The ARM64 build needs the xwin SDK and an MSVC linker. Run rust\build-file-picker.ps1 -PrepareArm64Sdk first."
        }

        exit 0
    }

    Set-EncodedRustFlags @(
        "-C",
        "link-arg=/ignore:4099",
        "-C",
        "link-arg=/LIBPATH:$(Join-Path $arm64Sdk 'crt\lib\aarch64')",
        "-C",
        "link-arg=/LIBPATH:$(Join-Path $arm64Sdk 'sdk\lib\um\aarch64')",
        "-C",
        "link-arg=/LIBPATH:$(Join-Path $arm64Sdk 'sdk\lib\ucrt\aarch64')"
    )

    Push-Location $crate
    try {
        rustup target add aarch64-pc-windows-msvc
        $env:CARGO_TARGET_AARCH64_PC_WINDOWS_MSVC_LINKER = $linker

        cargo build --release --target aarch64-pc-windows-msvc
        if ($LASTEXITCODE -ne 0) {
            throw "ARM64 build failed with exit code $LASTEXITCODE."
        }

        Copy-Item "target\aarch64-pc-windows-msvc\release\raycast-toolkit-file-picker.exe" (Join-Path $assets "file-picker-win32-arm64.exe") -Force
    } finally {
        Pop-Location
    }
} finally {
    if ($null -eq $previousRustFlags) {
        Remove-Item Env:\RUSTFLAGS -ErrorAction SilentlyContinue
    } else {
        $env:RUSTFLAGS = $previousRustFlags
    }

    if ($null -eq $previousEncodedRustFlags) {
        Remove-Item Env:CARGO_ENCODED_RUSTFLAGS -ErrorAction SilentlyContinue
    } else {
        $env:CARGO_ENCODED_RUSTFLAGS = $previousEncodedRustFlags
    }

    if ($null -eq $previousArm64Linker) {
        Remove-Item Env:CARGO_TARGET_AARCH64_PC_WINDOWS_MSVC_LINKER -ErrorAction SilentlyContinue
    } else {
        $env:CARGO_TARGET_AARCH64_PC_WINDOWS_MSVC_LINKER = $previousArm64Linker
    }
}
