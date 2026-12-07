param([switch]$Build, [switch]$Stop)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '../..')
if ($Stop) {
    docker compose --env-file .env.demo -f compose.demo.yml down
    exit $LASTEXITCODE
}
if (-not (Test-Path -LiteralPath '.env.demo')) {
    $dbPassword = node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))"
    $jwtSecret = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))"
    @("DEMO_DB_PASSWORD=$dbPassword", "DEMO_JWT_SECRET=$jwtSecret", 'IMAGE_TAG=local') |
        Set-Content -Encoding ascii -LiteralPath '.env.demo'
}
if (-not (Select-String -LiteralPath '.env.demo' -Pattern '^DEMO_RABBITMQ_PASSWORD=' -Quiet)) {
    $rabbitPassword = node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))"
    Add-Content -Encoding ascii -LiteralPath '.env.demo' -Value "DEMO_RABBITMQ_PASSWORD=$rabbitPassword"
}
if ($Build) {
    docker compose --env-file .env.demo -f compose.demo.yml build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
docker compose --env-file .env.demo -f compose.demo.yml up -d --wait --wait-timeout 180
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node scripts/devops/smoke.mjs
exit $LASTEXITCODE
