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
Step 'Applying existing migrations'             { npx prisma migrate deploy }
# Creates (once) and applies the migration for any schema changes, e.g. Week 5's
# BorrowRequest / Space / Booking tables. Re-running it with no changes does nothing.
Step 'Migrating schema changes (prisma migrate dev)' { npx prisma migrate dev --name borrowing_and_bookings }
Step 'Generating the Prisma client'             { npx prisma generate }
Step 'Seeding sample data (replaces existing rows)' { npx prisma db seed }
Step 'Building the app'                         { npm run build }
Step 'Running the fine calculator unit test'    { npm test -- src/borrow-requests/fine-calculator.spec.ts }

# library_api (the practice project) uses the same Neon database: keep its migration
# history and schema in step, so its own Prisma commands don't report drift.
$practice = Join-Path (Split-Path $PSScriptRoot -Parent) 'library_api'
if (Test-Path (Join-Path $practice 'prisma\migrations')) {
    Copy-Item -Recurse -Force (Join-Path $api 'prisma\migrations\*') (Join-Path $practice 'prisma\migrations')
    Copy-Item -Force (Join-Path $api 'prisma\schema.prisma') (Join-Path $practice 'prisma\schema.prisma')
    Write-Host "Synced migrations and schema to library_api (run 'npx prisma generate' there)" -ForegroundColor Yellow
}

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
