param(
    [string]$ProjectPath = "E:\Иван Петриченко\JavaScript\React\marvel-project-myself"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

try {
    $resolvedProjectPath = (Resolve-Path -LiteralPath $ProjectPath).Path
} catch {
    Write-Host "ОШИБКА: папка проекта не найдена:" -ForegroundColor Red
    Write-Host "  $ProjectPath" -ForegroundColor Red
    exit 1
}

$projectName = Split-Path -Leaf $resolvedProjectPath
$parentDirectory = Split-Path -Parent $resolvedProjectPath

# Папка создаётся рядом с проектом:
# ...\React\marvel-project-myself-archives
$archiveDirectory = Join-Path $parentDirectory "$projectName-archives"

if (-not (Test-Path -LiteralPath $archiveDirectory)) {
    New-Item -ItemType Directory -Path $archiveDirectory -Force | Out-Null
    Write-Host "Создана папка архивов:" -ForegroundColor Green
    Write-Host "  $archiveDirectory"
}

$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$archiveName = "$projectName-source-only-$timestamp.zip"
$archivePath = Join-Path $archiveDirectory $archiveName

# Тяжёлые, временные и автоматически создаваемые папки.
$excludedDirectories = @(
    ".git",
    "node_modules",
    "build",
    "dist",
    "coverage",
    ".cache",
    ".parcel-cache",
    ".next",
    ".turbo",
    "tmp",
    "temp"
)

# Автоматические/временные файлы.
$excludedExactFiles = @(
    "Thumbs.db",
    ".DS_Store",
    "npm-debug.log",
    "yarn-debug.log",
    "yarn-error.log",
    "pnpm-debug.log"
)

# Потенциально секретные файлы.
# .env.example и .env.sample сохраняются.
$excludedSensitiveExtensions = @(
    ".pem",
    ".key",
    ".pfx",
    ".p12"
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zipStream = $null
$zipArchive = $null
$addedFiles = 0
$skippedFiles = 0

try {
    $zipStream = [System.IO.File]::Open(
        $archivePath,
        [System.IO.FileMode]::Create,
        [System.IO.FileAccess]::ReadWrite,
        [System.IO.FileShare]::None
    )

    $zipArchive = New-Object System.IO.Compression.ZipArchive(
        $zipStream,
        [System.IO.Compression.ZipArchiveMode]::Create,
        $false,
        [System.Text.Encoding]::UTF8
    )

    $baseUri = New-Object System.Uri(($resolvedProjectPath.TrimEnd("\") + "\"))

    $files = Get-ChildItem `
        -LiteralPath $resolvedProjectPath `
        -File `
        -Recurse `
        -Force `
        -ErrorAction Stop

    foreach ($file in $files) {
        $fileUri = New-Object System.Uri($file.FullName)

        $relativePath = [System.Uri]::UnescapeDataString(
            $baseUri.MakeRelativeUri($fileUri).ToString()
        ).Replace("/", "\")

        $pathParts = $relativePath -split "[\\/]"

        $insideExcludedDirectory = $false
        foreach ($part in $pathParts) {
            if ($excludedDirectories -contains $part) {
                $insideExcludedDirectory = $true
                break
            }
        }

        if ($insideExcludedDirectory) {
            $skippedFiles++
            continue
        }

        if ($excludedExactFiles -contains $file.Name) {
            $skippedFiles++
            continue
        }

        # Не кладём реальные .env-файлы с ключами и паролями.
        if (
            $file.Name -like ".env*" -and
            $file.Name -notin @(".env.example", ".env.sample")
        ) {
            $skippedFiles++
            continue
        }

        if ($excludedSensitiveExtensions -contains $file.Extension.ToLowerInvariant()) {
            $skippedFiles++
            continue
        }

        if ($file.Extension -eq ".log") {
            $skippedFiles++
            continue
        }

        $entryName = $relativePath.Replace("\", "/")

        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zipArchive,
            $file.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null

        $addedFiles++
    }
}
catch {
    Write-Host ""
    Write-Host "Не удалось создать архив:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red

    if ($zipArchive) {
        $zipArchive.Dispose()
        $zipArchive = $null
    }

    if ($zipStream) {
        $zipStream.Dispose()
        $zipStream = $null
    }

    if (Test-Path -LiteralPath $archivePath) {
        Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
    }

    exit 1
}
finally {
    if ($zipArchive) {
        $zipArchive.Dispose()
    }

    if ($zipStream) {
        $zipStream.Dispose()
    }
}

$archiveSizeMb = [Math]::Round(
    (Get-Item -LiteralPath $archivePath).Length / 1MB,
    2
)

Write-Host ""
Write-Host "Архив успешно создан." -ForegroundColor Green
Write-Host "Проект:             $resolvedProjectPath"
Write-Host "Архив:              $archivePath"
Write-Host "Добавлено файлов:   $addedFiles"
Write-Host "Пропущено файлов:   $skippedFiles"
Write-Host "Размер архива:      $archiveSizeMb MB"
