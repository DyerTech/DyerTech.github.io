$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$serviceRoot = Join-Path $PSScriptRoot "..\services\dt-scope"
if (-not (Test-Path (Join-Path $serviceRoot "Cargo.toml"))) {
    throw "DT-SCOPE Cargo.toml was not found."
}

Push-Location $serviceRoot
try {
    $required = @("rustc", "cargo")
    foreach ($command in $required) {
        if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
            throw "Required local tool '$command' is not installed."
        }
    }

    if (-not (Test-Path "Cargo.lock")) {
        throw "Cargo.lock is missing. Perform the controlled dependency-lock bootstrap on the trusted Dyer-Tech build machine before offline verification."
    }

    cargo fmt --all -- --check
    if ($LASTEXITCODE -ne 0) { throw "Rust formatting verification failed." }

    cargo test --locked --offline
    if ($LASTEXITCODE -ne 0) { throw "DT-SCOPE test suite failed." }

    cargo clippy --locked --offline --all-targets -- -D warnings
    if ($LASTEXITCODE -ne 0) { throw "DT-SCOPE Clippy verification failed." }

    Write-Output "DT-SCOPE local verification completed successfully."
}
finally {
    Pop-Location
}
