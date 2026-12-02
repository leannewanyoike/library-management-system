# One-step setup for library-management-system (safe to re-run; does NOT wipe your tables).
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File "$HOME\Documents\library-management-system\setup.ps1"

$ErrorActionPreference = 'Continue'
$api = Join-Path $PSScriptRoot 'api'
Set-Location $api
Write-Host "Working in $api" -ForegroundColor Cyan

function Step($label, [scriptblock]$cmd) {
    Write-Host "`n==> $label" -ForegroundColor Cyan
    & $cmd
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED: $label (exit code $LASTEXITCODE). Copy the output above and share it." -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

# 1. api\.env must exist with DATABASE_URL; add a strong JWT_SECRET if missing
$rootEnv = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path '.env') -and (Test-Path $rootEnv)) {
    Move-Item $rootEnv '.env'
    Write-Host "Moved .env from the repo root into api\" -ForegroundColor Yellow
}
if (-not (Test-Path '.env')) {
    Write-Host "api\.env is missing. Copy api\.env.example to api\.env and paste your Neon connection string." -ForegroundColor Red
    exit 1
}
if (-not (Select-String -Path '.env' -Pattern '^DATABASE_URL="?postgres' -Quiet)) {
    Write-Host "DATABASE_URL in api\.env doesn't look like a Postgres connection string." -ForegroundColor Red
    exit 1
}
if (-not (Select-String -Path '.env' -Pattern '^JWT_SECRET=' -Quiet)) {
    $bytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret = -join ($bytes | ForEach-Object { $_.ToString('x2') })
    Add-Content -Path '.env' -Value "`r`n# Secret for signing login tokens (keep private)`r`nJWT_SECRET=`"$secret`""
    Write-Host "Added a random JWT_SECRET to api\.env" -ForegroundColor Yellow
}

# 2. API: install, migrate, generate, seed, build
Step 'Installing packages'                      { npm install }
Step 'Applying migrations'                      { npx prisma migrate deploy }
Step 'Generating the Prisma client'             { npx prisma generate }
Step 'Seeding sample data (replaces existing rows)' { npx prisma db seed }
Step 'Building the app'                         { npm run build }

# 3. React client
$client = Join-Path $PSScriptRoot 'client'
Set-Location $client
if (-not (Test-Path '.env')) {
    Set-Content -Path '.env' -Value 'VITE_API_URL=http://localhost:3000'
    Write-Host "Created client\.env (VITE_API_URL=http://localhost:3000)" -ForegroundColor Yellow
}
Step 'Installing client packages'               { npm install }
Step 'Building the client'                      { npm run build }

Write-Host "`nAll done. Run these in two terminals:" -ForegroundColor Green
Write-Host "  1) cd `"$api`"; npm run start:dev       (API on http://localhost:3000)" -ForegroundColor Green
Write-Host "  2) cd `"$client`"; npm run dev          (catalog on http://localhost:5173)" -ForegroundColor Green
Write-Host "Postman: import docs\postman_collection.json and run it." -ForegroundColor Green
