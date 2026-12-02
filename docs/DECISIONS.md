# DECISIONS

Short records of choices that look arbitrary but are deliberate. Newest first. If you change one, add a new entry; do not edit old ones.

Format: `D<number> (date, who) — decision. Why. Tradeoff. Revisit when.`

---

---

**D12 (2026-12-02, claude-sonnet-5.5/s3) — Canister implementation choices in lib.rs / store.rs.**
- All stable structures hold `Vec<u8>` and records are encoded by hand (store.rs). Why: no custom `Storable` impls, so no dependence on the exact trait shape in ic-stable-structures 0.7 (it changed between 0.6 and 0.7). Tradeoff: a little manual encoding code, covered by unit tests.
- Pending seeds are refused at queue time if the cell is already targeted (first to arrive wins, matches D10). Tick drains them with `pop_first` (ascending cell index). Why: avoids iterating a stable map (iterator item type differs between versions) and keeps the sim input free of conflicts.
- Seed regeneration is lazy: `regen()` in store.rs computes seeds from `regen_from` when a player is touched. Why: no per-tick pass over 60,000 players. While at the cap (3) the clock does not run.
- Steering lives in the heap `Sim`, so `State::open` restores it by looping player ids 1..next_player (up to 60,000 `get`s on upgrade; fine against the 300B limit, T32 should measure).
- No cycles floor yet (T40 d). A trap in the timer rolls back that tick's heap and stable changes together.
- Query `deltas` is capped at 1.5 MB and 5,000 entries per page.
Tradeoff overall: all of it is unverified until T13 compiles it.

**D11 (2026-12-02, claude-sonnet-5.5/s2) — OPEN, needs a human decision: with the rules as written in DESIGN.md section 4, the world fills up and freezes.**
Measured with `cargo test --release balance_report -- --ignored --nocapture` (256x256 world, 2 colonies, rules and numbers exactly as in sim.rs, native x86_64):
- cells A / B at tick 60: 2935 / 1777. Tick 120: 9201 / 6966. Tick 300: 22971 / 20494. Tick 480: 31749 / 27824.
- From about tick 540 (90 minutes of world time) the counts stop changing: 31757 -> 31744 for A and 27862 -> 27871 for B over the next 900 ticks (2.5 hours). The map is full and the border is frozen.
- Two consequences: (1) seeds can only go on empty cells, so after about 90 minutes new players cannot plant anywhere; (2) the world, which is meant to never reset, stops being interesting.
- Speed does not match the written intent either. DESIGN.md says "hours to cross the map" and T31 says "a lone seed reaches 500 cells in about 1 hour". Those two sentences already disagree with each other (500 cells in 360 ticks means about 1 cell per 29 ticks; crossing 512 cells at that speed would take about 40 hours). Measured speed is about 0.5 cell per tick, so a colony spans a 256 world in about 85 minutes.
This was predicted as risk 5 (stalemate) in DESIGN.md section 7. It is now measured, not guessed.
Options (none implemented; all untested):
- A) Only slow growth down (higher thresholds, lower gains). Cheap, one-line changes. Tradeoff: delays the fill, does not prevent it. NOT recommended alone.
- B) Add upkeep/decay so colonies have a natural size and borders keep moving: for example every owned cell loses a little vigor each tick that grows with the colony's total size, or cells far from any high-vigor cell wither in autumn and winter. Tradeoff: more rules to balance (T31 gets harder); no player attention needed. Recommended first, because it keeps the world alive for free.
- C) Decay by inactivity: cells of owners who have not called `tend` or planted for N ticks slowly return to empty. Tradeoff: needs players to check in (less pure "slowness"); creates churn so history grows faster (storage cost, see T51). Recommended as a second layer, only if B is not enough.
- D) Periodic resets (eras). Tradeoff: breaks the core promise ("never resets"). Not recommended.
To decide: pick B, C or both, then write the exact rule in DESIGN.md section 4 and a new D-number here. Until then do not run T31 (it would tune a model that is going to change).
Also measured: 2.04 ms per tick at 512x512 natively (release). That is wall-clock, not wasm instructions, so T32 must still measure instructions. If it is about 10 to 20 million instructions per tick, 8,640 ticks per day cost about 0.1 to 0.2 T cycles per day, roughly $0.1 to $0.3 per day. DESIGN.md section 6 says "well under a cent per day": that is probably 10x to 50x too low. Estimate only.

**D10 (2026-12-02, claude-sonnet-5.5/s1) — Seeds apply at the next tick, not instantly.**
Why: the grid then changes only inside `tick()`, so the history log (the diff of each tick) is an exact replay. Instant edits would be lost on an upgrade between edit and tick, or need a second log. Also fairer: everyone who clicks within the same 10 s is batched, and the first to reach the canister wins a contested cell.
Tradeoff: up to 10 s before a seed appears. The client shows a "pending" marker.
Revisit when: players complain about feel; the fix is shorter ticks, not instant edits.

**D09 (2026-12-02) — History stores ownership changes only, not vigor.**
Why: vigor changes in almost every owned cell every tick (growth). Logging it would cost roughly 10x to 50x more storage. The time-lapse only needs who owns what.
Tradeoff: replay shows territory, not strength shading.
Revisit when: T51 measures real bytes per day.

**D08 (2026-12-02) — The client is a replica of the owner map.**
Why: a new viewer downloads one compact RLE snapshot, then polls small deltas. The same log is the live sync protocol and the time-lapse source. Queries are free, so this scales reads without cost.
Tradeoff: queries are not certified (T41). A malicious boundary node could lie. Fine for a game, not for money.
Revisit when: anything of value attaches to land.

**D07 (2026-12-02) — Terrain is generated from a seed and never changes.**
Why: it is not stored per tick, not in history, and the client fetches it once (RLE). Deterministic integer-only noise keeps native tests and wasm identical.
Tradeoff: world never has erosion or events. Seasons give variety instead.

**D06 (2026-12-02) — Heap is a cache; stable memory is the truth.**
Why: the grid (4 bytes per cell) is copied to heap on load and flushed to stable memory at the end of every tick. Upgrades never serialise a big structure (that is how canisters get bricked). Players, pending seeds, history, keyframes, and meta all live in stable structures.
Tradeoff: full-grid flush each tick (about 1 MiB at 512x512). Cheap compared with the simulation.
Revisit when: a region exceeds about 2048x2048; then flush only dirty row ranges.

**D05 (2026-12-02) — Single `backend` canister for the MVP; keep the name `backend`.**
Why: the scaffold, icp.yaml, and the Vite plugin all expect `backend`. Multi-region is T50.
Tradeoff: world is 512x512 with rock walls.

**D04 (2026-12-02) — Full-grid scan per tick, no frontier tracking.**
Why: simplest correct thing. At 512x512 it is a few million instructions, far below 40B. Frontier tracking is an optimisation for later (T32 measures first).
Revisit when: T32 shows cost per day is the problem.

**D03 (2026-12-02) — Ephemeral browser key for MVP login.**
Why: zero friction, no popup. Tradeoff: clearing browser storage loses the colony's owner key. Internet Identity is T42.

**D02 (2026-12-02) — Tick every 10 s; one "year" is 360 ticks (1 hour), four seasons of 90 ticks.**
Why: watchable (you see change within a minute), strategic (hours to cross the map), and update latency (about 2 s) is small next to the tick.
Revisit when: T31 balance pass.

**D01 (2026-12-02) — Slowness is the genre.**
Why: ICP writes take 1 to 2 s and sustained compute costs real money. A world that moves slowly and is read far more than written fits both. Do not "fix" the slowness; design with it.
