# TASKS

The task board. Single source of truth for "what is done and what is next".

**Status words**
- `todo` — not started
- `doing` — someone claimed it. If you find one at session start, its owner was cut off: see HANDOFF.md rule 6
- `built` — code/doc written but NOT compiled or run. Needs its VERIFY task
- `done` — verified; `evidence:` says which command passed
- `blocked` — cannot proceed; `blocker:` says why

**Needs tags**: `[files]` only file read/write tools · `[shell]` needs a shell (cargo, npm, icp) · `[net]` needs web access

**How to pick work**: resume any `doing` task first, otherwise take the first task (top to bottom) whose `depends` are all `done`. Claim before you start (HANDOFF.md rule 3).

---

### T00 — Handoff system
- status: done
- needs: [files]
- owner: claude-sonnet-5.5 / session-1
- do: HANDOFF.md, TASKS.md, LOG.md, DECISIONS.md, scripts/verify.sh, pointers in CLAUDE.md and AGENTS.md
- evidence: files exist. CORRECTION (session-3): scripts/verify.sh did NOT exist at the end of session-2 (scripts/ was empty). Session-3 wrote it; it has never been run.

### T01 — Design document
- status: done
- needs: [files]
- owner: claude-sonnet-5.5 / session-1
- do: docs/DESIGN.md (game rules, wire protocol, limits budget, risks)
- evidence: file exists

### T10 — Backend: simulation core
- status: built
- needs: [files]
- owner: claude-sonnet-5.5 / session-2
- session-3 (2026-12-02): re-read sim.rs in full, file is complete (ends with the two ignored report tests). Status moved doing -> built.
- do: backend/src/sim.rs (pure, deterministic cellular world + unit tests)
- note: session-1 was cut off BEFORE writing sim.rs (file did not exist on 2026-12-02). session-2 wrote it.
- partial evidence (session-2, 2026-12-02): sim.rs + codec.rs compiled as a std-only crate in a cloud sandbox: `cargo test` 28 passed, 0 failed, 2 ignored report tests (cargo 1.97, native x86_64). Repo copy re-typed from the tested text, NOT byte-compared. Not yet built in the real crate or for wasm. Treat as `built`; T13 re-runs.
- WARNING for T31 (balance): measured numbers do NOT match the design intent. See LOG 2026-12-02 session-2 and DECISIONS D11. Do not tune before reading them.

### T11 — Backend: codec
- status: built
- needs: [files]
- owner: claude-sonnet-5.5 / session-2
- session-3 (2026-12-02): re-read codec.rs in full, file is complete. Status moved doing -> built.
- do: backend/src/codec.rs (varint, RLE, delta encode/decode, merge + unit tests)
- note: NOT yet listed in lib.rs (T12 does `pub mod codec;`).
- partial evidence (session-2, 2026-12-02): codec.rs compiled alone as a std-only crate in a cloud sandbox with `cargo test`: 16 passed, 0 failed (cargo 1.97). The repo copy was re-typed from the tested text, NOT byte-compared (no way to diff across machines). T13 must re-run it here. Treat as `built`.

### T12 — Backend: stable storage + canister endpoints
- status: built
- needs: [files]
- owner: claude-sonnet-5.5 / session-3 (took over from session-2, which was cut off before writing store.rs or lib.rs)
- do: backend/src/store.rs, backend/src/lib.rs, backend/backend.did, backend/Cargo.toml
- written (session-3, 2026-12-02): store.rs, lib.rs, backend.did, scripts/verify.sh. NOT compiled, NOT run. Cargo.toml unchanged (already had the deps).
- compile risks to check first in T13: `StableCell::init` / `StableLog::init` / `StableBTreeMap::init` returning the struct directly; `ic_cdk::api::msg_caller`, `ic_cdk::api::performance_counter(0)`, `ic_cdk::api::time`; `ic_cdk::export_candid!()`; `Principal` as a StableBTreeMap key; `StableBTreeMap::pop_first`; closure shape `|| async { .. }` for `set_timer_interval`. Design choices are in DECISIONS D12.
- note: dependency versions DO resolve and compile together: an empty crate with ic-cdk 0.20.3, ic-cdk-timers 1.0.1, ic-stable-structures 0.7.2 passed `cargo check` natively (session-3 sandbox, cargo 1.97). That says nothing about the code itself.
- note: will be `built`, NOT compiled. Dependency versions (ic-cdk-timers 1.0, ic-stable-structures 0.7) are from docs, not tested together with ic-cdk 0.20.
- evidence (human-run, pasted into chat, session-3, 2026-12-02, rustc/cargo 1.100.1): native `cargo test` in backend/ compiled the whole crate (lib.rs, store.rs included) and listed 34 tests, all `ok` or `ignored` (2 ignored report tests). The final `test result:` line was cut off by `head -40`, so "0 failed" is read from the list, not from the summary. ONLY ONE fix was needed: removing `Deserialize` derives (see LOG). So the stable-structures / ic-cdk API guesses all compiled natively. Still unverified: wasm build, .did vs code, any run inside a replica (timer, upgrade).

### T13 — VERIFY backend (P0, blocks everything else)
- status: done
- evidence (human-run, output pasted into chat, session-3, 2026-12-02, cargo 1.100.1): `cargo test` -> `test result: ok. 32 passed; 0 failed; 2 ignored`. `cargo build --release --target wasm32-unknown-unknown` -> Finished. `candid-extractor` v0.1.6 on the wasm: the 11 methods (deltas, join, keyframe_before, leaderboard, me, meta, owners_snapshot, queue_seed, stats, tend, terrain), all 6 record types and their fields, and the two Result variants match backend/backend.did. Only differences: extracted file says `service : () -> {` (explicit empty init args; equivalent), has no parameter names, and names the results Result/Result_1 (mine: JoinResult/UnitResult). Field order differs, which does not matter in candid. I kept the hand-written .did (nicer names for the generated bindings).
- NOT covered by T13: anything that needs a running replica (timer ticking, upgrade survival, update calls). That is T30.
- needs: [shell]
- depends: T10 T11 T12
- do: run `bash scripts/verify.sh`. Fix every compile error and failing test in backend/. If a unit test fails because a *tuning* assumption was wrong (terrain mix, growth speed), fix the constant or the test, and record the reason in DECISIONS.md. Check backend.did matches the code (install `candid-extractor`, extract from the wasm, diff against backend.did).
- done when: `cargo test` passes in backend/, `cargo build --release --target wasm32-unknown-unknown` passes, .did matches
- evidence: -

### T20 — Frontend: replica client + canvas UI
- status: todo
- needs: [files]
- owner: -
- do: frontend/src/lib/{api,codec,render}.ts, frontend/src/App.svelte, index.html, index.css, app.css (no new npm deps)
- note: will be `built`, NOT compiled. Generated bindings shape is assumed; code normalises defensively.

### T23 — VERIFY frontend
- status: todo
- needs: [shell]
- depends: T13 T20
- do: `cd frontend && npm install && npm run build`. Fix errors. Optionally add svelte-check for .svelte type errors.
- done when: `npm run build` passes
- evidence: -

### T30 — Local deploy and smoke test
- status: todo
- partial evidence (backend only, human-run on local replica, session-3, 2026-12-02): fresh deploy as identity `grant` (controller = grant). join -> Ok 1; queue_seed(100,100) -> Ok; after 30 s `me` shows pending null, seeds 0, cells 21; tick 5. UPGRADE: second `icp deploy backend` printed "Checking compatibility: Compatible" and "Installed"; afterwards tick was still 5 (not reset), players 1, same world_seed, and 20 s later tick 7 (timer re-armed), `me` still Mossy with cells 37 (grew). So heap rebuild from stable memory and timer re-arm work. NOT yet checked: frontend, time-lapse (`deltas`, `keyframe_before`) read from a client, steering (`tend`) surviving an upgrade, history_entries == tick after an upgrade, behaviour with many players. Gotcha: a canister created while the CLI identity is anonymous has the anonymous principal as controller and cannot be upgraded by another identity; always `icp identity default <name>` BEFORE the first `icp deploy`.
- needs: [shell]
- depends: T13 T23
- do: `icp network start -d && icp deploy`. Open the frontend. Join, plant a seed, watch ~20 ticks, test tend, test time-lapse. Test upgrade survival: `icp deploy backend` again, check players and grid are still there.
- done when: a seed visibly grows, state survives an upgrade
- evidence: -

### T31 — Balance pass
- status: todo
- needs: [shell]
- depends: T13
- do: write a native test or small bin that runs 2 to 8 colonies for 2000 ticks and prints cell counts per 100 ticks. Tune constants in sim.rs (growth gains, thresholds, jitter) so that: a lone seed reaches 500 cells in about 1 hour of ticks, equal rivals reach a visible front instead of mutual annihilation, winter slows but does not freeze. Record chosen numbers in DECISIONS.md.
- done when: numbers above hold in the printout
- evidence: -

### T32 — Benchmark instructions and cycles
- status: todo
- needs: [shell]
- depends: T13
- do: use canbench (github.com/dfinity/canbench) or the `stats` query on a local replica to record instructions per tick at 512x512, 1024x1024, 2048x2048 with 0, 1k, 50k owned cells. Write results to docs/BENCH.md with the cycle cost per tick and per day (1 cycle per instruction on a 13-node subnet; check current price).
- done when: docs/BENCH.md has a table
- evidence: -

### T40 — Abuse protection
- status: todo
- needs: [shell]
- depends: T30
- do: (a) `inspect_message` to reject anonymous and unknown callers early, (b) join friction (proof of work or Internet Identity or small fee) because anyone can create unlimited principals, (c) per-principal call rate limit, (d) a cycles floor: pause ticking instead of trapping when balance is low. See DESIGN.md section "Risks".
- done when: spam test from 1000 generated identities cannot take more than the intended share of land or burn more than the intended cycles
- evidence: -

### T41 — Certified state
- status: todo
- needs: [shell]
- depends: T30
- do: query responses are not certified. Add certified data (certified variables) for a hash of the latest owners snapshot and delta, and verify in the client. Needs a design note in DECISIONS.md first.
- done when: client rejects a tampered snapshot in a test
- evidence: -

### T42 — Internet Identity login
- status: todo
- needs: [shell]
- depends: T30
- do: replace the ephemeral browser key (frontend/src/lib/api.ts) with Internet Identity (skill: internet-identity at skills.internetcomputer.org). Keep the ephemeral key as a "guest" fallback. Offer "link guest colony to II" only if cheap; otherwise document the loss.
- done when: login works locally and on mainnet II
- evidence: -

### T50 — Multi-region world
- status: todo
- needs: [shell]
- depends: T31 T32
- do: one `world` canister that creates region canisters (each runs the same wasm as `backend`). Define the border protocol: each region sends its edge rows (owner + vigor) to its neighbours each tick; a neighbour treats them as a read-only ghost row. Cross-subnet calls add a consensus round, so this MUST tolerate edge data being 1 to 2 ticks old. Write the design in DECISIONS.md before coding.
- done when: two adjacent regions show one continuous colony growing across the border

### T51 — History retention and cost dashboard
- status: todo
- needs: [shell]
- depends: T30
- do: measure real bytes per day of history. Add a policy (for example: keep every delta for 30 days, then keep only keyframes). Expose cost per day in `stats`.
- done when: projected storage cost per year is printed in docs/BENCH.md

### T60 — Mainnet plan
- status: todo
- needs: [shell] [net]
- depends: T40 T41
- do: cycles budget, who controls the canister, blackhole or SNS decision (write the tradeoffs, ask the human), top-up automation.
- done when: human has approved a written plan
