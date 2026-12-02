# HANDOFF — read this first (any Claude, any session)

**Project: Lichen.** A slow, persistent, shared world that lives entirely in one ICP canister. Colonies spread like lichen across a grid. The world ticks every 10 seconds, never resets, and its whole history is stored on-chain and replayable as a time-lapse. Players make tiny decisions (plant a seed, steer growth). The browser draws everything.

Why it exists: it is designed around ICP's real limits (slow 1 to 2 s writes, free reads, cheap storage, expensive sustained compute). Full reasoning: `docs/DESIGN.md`.

## Resume prompt

Paste this to any Claude (including the one that wrote this) in any new chat:

> Read /home/t430/Projects/tools/HANDOFF.md and follow it.

Claude has no memory between chats here. These files ARE the memory.

## Map (read in this order, stop when you have enough)

1. `HANDOFF.md` (this file) — protocol + current status + NEXT ACTION
2. `docs/TASKS.md` — task board, statuses, dependencies
3. `docs/LOG.md` — newest entry first; checkpoints from the last session
4. `docs/DESIGN.md` — only when you need the why or the wire protocol
5. `docs/DECISIONS.md` — only when you want to change something that looks deliberate

Code: `backend/` (Rust canister, `src/sim.rs` pure rules, `src/codec.rs`, `src/store.rs`, `src/lib.rs`, `backend.did`) and `frontend/` (Svelte 5 + Vite, `src/lib/*.ts`, `src/App.svelte`).
Verify everything: `bash scripts/verify.sh`

## Protocol (the rules every session follows)

1. **Orient fast.** Read the files above in order. Do not read the whole repo.
2. **Know your tools.** Run `bash scripts/verify.sh` if you have a shell. If you only have file tools, say so, and take only tasks tagged `[files]`. Never claim a command passed if you did not run it.
3. **Claim before work.** In `docs/TASKS.md` set `status: doing`, `owner: <your label>` (use `<model> / session-<n>`), then start. The claim is written BEFORE the work, so a cut-off leaves a trail.
4. **Work in always-consistent steps.** Write whole files, never half a file. After every finished file (or every ~15 minutes of work) append a one-line checkpoint to the top entry in `docs/LOG.md`: what changed, what is next.
5. **Finish properly.** Set the task to `done` (only with evidence: the command and the result) or `built` (written, not run). Add a LOG entry. Update **NEXT ACTION** below.
6. **If a task is already `doing` when you start**, the previous owner was cut off (or, if the human runs parallel chats, is still working: then pick a different task, and ask the human). Read its checkpoints in LOG, check that the files it mentions exist and are complete, finish or redo them, then continue.
7. **Do not wait for the end to do bookkeeping.** Assume any message you send could be your last. If you believe you are running low on budget: stop starting new work, finish the current file, update TASKS, LOG and NEXT ACTION, and say so.
8. **Be honest about status.** `built` means written but not compiled or run. `done` means you ran it and saw it pass in this session. Never upgrade a status from memory or from someone else's claim without re-running it.
9. **Do not silently change decisions.** If you change a rule, constant, or protocol that `docs/DECISIONS.md` or `docs/DESIGN.md` mention, add a dated entry to DECISIONS.md saying what changed and why.
10. **Do not edit** the block between `<!-- ic-skills:managed:start -->` and `<!-- ic-skills:managed:end -->` in `AGENTS.md`.
11. **No deletes available?** Some sessions cannot delete files. Move unused files to `trash/` (git-ignored) or leave them and note it in LOG.
12. **Ask the human only for real decisions** (money, mainnet, who controls the canister, changing the game's direction). Otherwise pick the safe default, write it down in DECISIONS.md, and continue.

## Current status (update at every handoff)

- Date of last update: 2026-12-02 (session-3)
- **CORRECTION (session-2, 2026-12-02):** the earlier text here claimed backend and frontend were written. That was FALSE. Session-1 was cut off after writing docs, Cargo.toml and a stub. On disk at the start of session-2: `backend/src/lib.rs` was the stock `greet` scaffold; no sim.rs, codec.rs, store.rs; `frontend/src/lib/` empty; `scripts/` empty (no verify.sh). Trust `docs/TASKS.md` statuses, and always check the files exist.
- Session-1: designed the game, wrote docs. Session-2: wrote sim.rs and codec.rs (28 + 16 tests passed in a std-only sandbox crate), then was cut off. Session-3: wrote store.rs, lib.rs, backend.did, scripts/verify.sh (all `built`, never compiled). See `docs/LOG.md` top entry.
- Everything marked `built` in `docs/TASKS.md` is unverified unless its `evidence:` line says otherwise.
- Toolchain note: Rust 1.85+ is required (ic0 crate uses edition 2024). verify.sh worked on the human's machine with rustc/cargo 1.100.1 after `rustup update stable` and `rustup target add wasm32-unknown-unknown`.
- Sandbox tip (session-3): a cloud sandbox can get Rust 1.97 with `apt-get update && apt-get install -y cargo-1.97 rustc-1.97`, then `export PATH=/usr/lib/rust-1.97/bin:$PATH` (plain apt `cargo` is 1.75 and too old for these crates). crates.io works; the wasm32 target was not checked. The human must allow copying project files into the sandbox (session-3 was refused once, so ask first).

## NEXT ACTION

1. **Backend is verified on a local replica** (T13 done; T30 backend part passed incl. upgrade, see TASKS T30). Local setup: `icp identity default grant` BEFORE the first deploy, then `icp network start -d`, `icp deploy backend`, call with `icp canister call backend <method> '(args)'`. The CLI default identity is anonymous, and `join` rejects anonymous callers.
2. Next: **T20** (write the frontend, `[files]` work, status `built`). The frontend is still the stock template. Bindings come from backend/backend.did. Needs a design for the canvas, join form, seed click, steering, time-lapse (DESIGN.md section 5 "Client").
3. Then **T23** (verify frontend build), then finish **T30** with the frontend.
4. Human decision waiting: **D11** (world fills up and freezes). Do not start T31 before it is decided. Also see LOG: one tick measured 145 M instructions (about $1.7/day), 6x to 12x above the old guess; T32 should find what dominates.

## Known risks you should check first

- `ic-cdk-timers = "1.0"` with `ic-cdk = "0.20"`: compatibility was not tested. The timer callback is written as `|| async { ... }` because that is the documented 1.0 shape.
- `ic-stable-structures = "0.7"`: `StableCell::init` and `StableLog::init` are assumed to return the struct directly (not a `Result`), as in the official skill.
- Hand-written `backend.did` has not been checked against the compiled wasm.
- Frontend assumes `@icp-sdk/core/identity` exports `Ed25519KeyIdentity` (it does per docs) and that the generated bindings' `createActor` accepts `agentOptions: { identity, rootKey }`.
- Game balance numbers in `sim.rs` are educated guesses. T31 tunes them.
