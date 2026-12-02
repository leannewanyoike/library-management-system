# One-step setup for library-management-system.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File "$HOME\Documents\library-management-system\setup.ps1"

$ErrorActionPreference = 'Stop'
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

# 1. Make sure api\.env exists (move it from the repo root if it landed there)
$rootEnv = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path '.env') -and (Test-Path $rootEnv)) {
    Move-Item $rootEnv '.env'
    Write-Host "Moved .env from the repo root into api\" -ForegroundColor Yellow
}
if (-not (Test-Path '.env')) {
    Write-Host "api\.env is missing. Copy api\.env.example to api\.env and paste your Neon connection string into it." -ForegroundColor Red
    exit 1
}
if (-not (Select-String -Path '.env' -Pattern '^DATABASE_URL="?postgres' -Quiet)) {
    Write-Host "DATABASE_URL in api\.env doesn't look like a Postgres connection string. Paste your Neon string into it." -ForegroundColor Red
    exit 1
}

# 2. Check the Prisma files are here
foreach ($f in 'prisma.config.ts', 'prisma\schema.prisma', 'prisma\seed.ts') {
    if (-not (Test-Path $f)) { Write-Host "Missing $f in $api" -ForegroundColor Red; exit 1 }
}

# 3. Install, migrate, generate, seed
Step 'Installing packages'                  { npm install }
Step 'Checking Prisma version (expect 7.x)' { npx prisma -v }
Step 'Resetting the database (removes old tables and seed data)' { npx prisma migrate reset --force }
Step 'Creating the init migration'          { npx prisma migrate dev --name init }
Step 'Generating the Prisma client'         { npx prisma generate }
Step 'Seeding sample data'                  { npx prisma db seed }
Step 'Building the app'                     { npm run build }

Write-Host "`nAll done. Start the API with:" -ForegroundColor Green
Write-Host "  cd `"$api`"" -ForegroundColor Green
Write-Host "  npm run start:dev" -ForegroundColor Green
Write-Host "Then open http://localhost:3000/books" -ForegroundColor Green
