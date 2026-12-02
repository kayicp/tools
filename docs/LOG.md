# LOG

Newest entry on top. One entry per session. Checkpoint lines go inside the top entry while you work.

---

## 2026-12-02 — claude-sonnet-5.5 / session-3

**Goal:** resume from HANDOFF.md; finish T12 (store.rs, lib.rs, backend.did) that session-2 never wrote.

**Found:** session-2 was cut off. On disk: codec.rs and sim.rs complete; lib.rs still the stock `greet` stub; no store.rs; backend.did stock. T10/T11 moved to `built` after I re-read both files.

**Tools this session:** file tools on the user's machine (no shell there) + a cloud sandbox with `bash_tool` (check LOG below for what it could do).

**Checkpoints:**
- Claimed T12. Read DESIGN.md, DECISIONS.md, sim.rs, codec.rs.
- Sandbox: apt `cargo-1.97 rustc-1.97` installs fine (binaries in /usr/lib/rust-1.97/bin; the plain `cargo` from apt is 1.75 and too old). With it, an empty crate using the real deps (ic-cdk 0.20.3, ic-cdk-timers 1.0.1, ic-stable-structures 0.7.2) passed `cargo check` natively. User DECLINED copying project files into the sandbox, so I did not.
- Wrote backend/src/store.rs (Meta + PlayerRec encodings, grid read/write, seed regen, 4 unit tests). NOT compiled. No custom Storable impls (all stable structures hold Vec<u8>).
- Next: lib.rs (state, tick, endpoints, timer), backend.did.
- Wrote backend/src/lib.rs (State, tick_once, join/queue_seed/tend, queries, timer, export_candid), backend/backend.did, scripts/verify.sh (it was missing; T00 had claimed it). All `built`, never compiled. T12 -> `built`. Added DECISIONS D12, updated HANDOFF.
- Human ran verify.sh (rustup stable 1.100.1, wasm target installed). First real compile error: `Deserialize` derive on candid structs needs the `serde` crate (E0463, 6 times). Fix: removed `Deserialize` from the 6 view structs in lib.rs (they are only returned, never received). Not yet re-run; there may be more errors hidden behind this one (derive errors can stop later checks).
- Human's earlier failure was Rust 1.84 (too old; ic0 needs edition 2024, so Rust 1.85+). Fixed by `rustup update stable`.
- Human re-ran: native tests 32 passed / 0 failed / 2 ignored, wasm release build OK, candid-extractor output matches backend.did. T13 -> done (evidence in TASKS). The "Known risks" in HANDOFF about ic-cdk-timers 1.0 and ic-stable-structures 0.7 API shapes are now resolved at compile level (they compile); runtime behaviour is still untested (T30).
- T30 backend smoke test, human-run on local replica (`icp network start -d`, `icp deploy backend`), outputs pasted into chat:
  - `init` ran, timer ticks: tick 5 -> 8 in about 30 s, then 74 -> 84 later. Good.
  - `join` as the default CLI identity failed with "anonymous callers cannot join" (correct behaviour). With identity `grant` (principal eeob6-...): join -> Ok 1, queue_seed(100,100) -> Ok, `me`: pending null, seeds 0, cells 20, then 75, then 100 as ticks passed. Seed planted and colony grows.
  - `stats` at tick 84: history_entries 84, keyframes 1, owners_rle_bytes 60, last_tick_changed 10, **last_tick_instructions 145,104,017** (one sample, one small colony of about 100 cells, release build as built by icp). That is about 6x to 12x above the guess in D11 (10 to 20 M). At 8,640 ticks/day: about 1.25 T instructions/day. At 1 cycle per instruction and 1 T cycles about $1.3 to $1.4 (prices from session-1 web check, not re-checked): roughly $1.7/day, $600/year. ESTIMATE from one sample; T32 must measure properly and find which part dominates (scan, owners() + RLE, 1 MiB grid write, leaderboard).
  - UPGRADE TEST NOT DONE. `icp deploy backend` as `grant` failed at "update environment variables": the canister's controller is the anonymous principal 2vxsx-fae (it was created while the default identity was anonymous). So no upgrade happened (tick just kept counting 82 -> 84). Fix: switch the default identity back to anonymous, deploy, switch back to `grant`. Do NOT use reinstall mode (it wipes state).
- STOPPED HERE (session-3). Next for anyone: T13 if you have a shell, else T20 (frontend). Ask the human before copying project files into a sandbox.

---

## 2026-12-02 — claude-sonnet-5.5 / session-2

**Goal:** resume from HANDOFF.md; write backend T10-T12.

**Found:** HANDOFF.md overstated progress (see its CORRECTION). Real state: docs + Cargo.toml + stock stub only.

**Tools this session:** file tools on the user's machine (no shell there), PLUS a separate cloud sandbox with native `cargo 1.97` and crates.io access but NO wasm32 target (static.rust-lang.org is blocked). So: pure Rust (sim, codec) is compiled and tested natively in the sandbox, then copied to the project. The wasm build and `icp` are NOT verified.

**Checkpoints:**
- Claimed T10, T11, T12 in TASKS.md. Fixed HANDOFF.md status.
- Wrote backend/src/codec.rs: 16 tests pass in sandbox (std-only crate). Copied to project.
- Wrote backend/src/sim.rs: 28 tests pass, 2 ignored report tests. First run failed one test (water was 0.1% of the map); measured noise percentiles on 6 seeds at 512x512 and retuned the 4 terrain thresholds. Copied to project.
- MEASURED (important): the rules as written fill the map and freeze in about 90 minutes of world time. See DECISIONS D11 (OPEN, human decision). Also 2.04 ms per tick at 512x512 native.
- Next: store.rs + lib.rs + backend.did + Cargo.toml (T12). lib.rs still the stock stub on disk until then.

---

## 2026-12-02 — claude-sonnet-5.5 / session-1

**Goal:** design the best "slow world" game for ICP and build it, with a handoff system.

**Context found:** `/home/t430/Projects/tools` was a stock icp-cli "Hello World" scaffold: `backend/` (Rust, ic-cdk 0.20, recipe `@dfinity/rust@v3.4.0`) and `frontend/` (Svelte 5, Vite 8, `@icp-sdk/bindgen` generating `src/bindings/backend` from `backend/backend.did`).

**Facts checked on the web today (not from memory):**
- ICP limits: 40B instructions per update, 5B per query, 300B per install/upgrade, 4 GiB heap (6 GiB wasm64), 500 GiB stable memory, 2 TiB per subnet, 2 MiB ingress, query response 3 MiB. Source: docs.internetcomputer.org/references/resource-limits
- Latency: update median about 1.75 s, query about 0.17 s. About 7 MB/s write per subnet. Source: docs.internetcomputer.org/concepts/protocol/performance
- Costs: storage about 4T cycles per GiB per year (about $5 to $6); 1T cycles = 1 XDR (about $1.30 to $1.40); compute 1 cycle per instruction on a 13-node subnet; queries free. Source: docs.internetcomputer.org/references/cycle-costs
- ic-cdk-timers 1.0: `set_timer_interval(Duration, || async { ... })` (closure returning a future); also `set_timer_interval_serial(Duration, async || { ... })`. Timers are not persisted across upgrades, so re-arm in `post_upgrade`.
- Stable memory skill (skills.internetcomputer.org/skills/stable-memory/SKILL.md): use `ic-stable-structures = "0.7"`, MemoryManager with unique MemoryIds, `StableBTreeMap`, `StableCell`, `StableLog`; heap state is wiped on upgrade; never serialise big data in pre_upgrade.
- Identity: `import { Ed25519KeyIdentity } from "@icp-sdk/core/identity"`; `toJSON()` / `fromJSON(string)`.

**Checkpoints:**
- Wrote docs/TASKS.md, HANDOFF.md, LOG.md. Next: DECISIONS.md, pointers in CLAUDE.md/AGENTS.md, DESIGN.md, then backend, then frontend.

**Limits of this session:** no shell. Could not run cargo, npm, or icp. All code is unverified.
