$ErrorActionPreference = "Stop"
Write-Host "==> Git status"
git status -s

Write-Host "==> Cek file sensitif/build yang tidak boleh ter-track"
$tracked = git ls-files | Select-String -Pattern "^(node_modules/|dist/|\.env$)"
if ($tracked) {
  Write-Warning "Ditemukan file yang sebaiknya di-ignore:"
  $tracked | ForEach-Object { Write-Host $_ }
} else {
  Write-Host "OK: tidak ada node_modules, dist, atau .env di index."
}

Write-Host "==> Typecheck & Build"
npx tsc --noEmit
npm run build
Write-Host "SELESAI: Frontend siap di-review."
