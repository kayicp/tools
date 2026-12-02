#!/usr/bin/env bash
# Verify the Lichen project. Run from anywhere: bash scripts/verify.sh
# Prints PASS/FAIL per step and exits non-zero if any step failed. Never claims a step passed
# unless it ran. Steps that need a missing tool are reported as SKIP (and count as not verified).
set -u
cd "$(dirname "$0")/.."

fail=0
step() { printf '\n== %s\n' "$1"; }
ok()   { printf 'PASS  %s\n' "$1"; }
bad()  { printf 'FAIL  %s\n' "$1"; fail=1; }
skip() { printf 'SKIP  %s (not verified)\n' "$1"; }

step "manifest: files that must exist"
for f in HANDOFF.md CLAUDE.md AGENTS.md docs/TASKS.md docs/LOG.md docs/DESIGN.md docs/DECISIONS.md \
         backend/Cargo.toml backend/backend.did backend/src/lib.rs backend/src/sim.rs \
         backend/src/codec.rs backend/src/store.rs; do
  if [ -f "$f" ]; then ok "$f"; else bad "missing $f"; fi
done

step "backend: cargo test (native)"
if command -v cargo >/dev/null 2>&1; then
  if (cd backend && cargo test 2>&1 | tail -25); then
    # `tail` hides cargo's exit code, so run again quietly for the real verdict.
    if (cd backend && cargo test >/dev/null 2>&1); then ok "cargo test"; else bad "cargo test"; fi
  fi
else
  skip "cargo not installed"
fi

step "backend: wasm build"
if command -v cargo >/dev/null 2>&1 && rustup target list --installed 2>/dev/null | grep -q wasm32-unknown-unknown; then
  if (cd backend && cargo build --release --target wasm32-unknown-unknown 2>&1 | tail -15); then
    if (cd backend && cargo build --release --target wasm32-unknown-unknown >/dev/null 2>&1); then
      ok "wasm build"
    else
      bad "wasm build"
    fi
  fi
else
  skip "wasm32-unknown-unknown target not installed (rustup target add wasm32-unknown-unknown)"
fi

step "backend: candid file matches the code"
if command -v candid-extractor >/dev/null 2>&1 && [ -f backend/target/wasm32-unknown-unknown/release/backend.wasm ]; then
  candid-extractor backend/target/wasm32-unknown-unknown/release/backend.wasm > /tmp/lichen_extracted.did 2>/dev/null
  echo "Extracted .did written to /tmp/lichen_extracted.did. Compare by eye with backend/backend.did"
  echo "(type names differ, so a plain diff is noisy; check service methods and record fields)."
  skip "automatic .did comparison"
else
  skip "candid-extractor or wasm missing (cargo install candid-extractor)"
fi

step "frontend: npm run build"
if [ -d frontend ] && command -v npm >/dev/null 2>&1; then
  if (cd frontend && npm install >/dev/null 2>&1 && npm run build 2>&1 | tail -15); then
    if (cd frontend && npm run build >/dev/null 2>&1); then ok "frontend build"; else bad "frontend build"; fi
  fi
else
  skip "frontend dir or npm missing"
fi

printf '\n'
if [ "$fail" -eq 0 ]; then echo "No step FAILED. Read the SKIP lines: those are not verified."; else echo "At least one step FAILED."; fi
exit "$fail"
