# Lichen — design

*A slow, persistent, shared world on one ICP canister. Colonies spread like lichen. The world never resets, and its whole history is a free, verifiable time-lapse.*

## 1. The idea in plain words

- A grid world (512 x 512 to start). Terrain is fixed: rock, water, dry ground, soil, wet ground.
- Players own **colonies**. A colony spreads on its own, tick after tick, by simple rules.
- A player has almost nothing to do per hour: **plant a seed** (limited, regenerates slowly) and **steer** growth in one of 8 directions. That is the whole game. Depth comes from where, when, and against whom.
- Where two colonies meet, they push on each other. The border moves like a slow tide.
- Four seasons per hour (90 ticks each). Spring grows fast, winter nearly stops.
- Every ownership change of every tick is stored forever. Anyone can scrub the time-lapse from the first tick to now.

The genre is **slowness**. ICP updates take 1 to 2 seconds and sustained compute costs real money, so we do not fight that. We make a world where waiting is the point, and where watching is free.

## 2. ICP limits that shaped this (checked 2026-12-02)

| Limit | Value | What we do |
|---|---|---|
| Update call latency | about 1.75 s median | Players never need realtime. Tick is 10 s. Seeds apply at next tick. |
| Query latency / cost | about 0.17 s, free | All reading is queries. Clients are replicas that poll small deltas. |
| Instructions per update/timer | 40 billion | One tick uses a tiny fraction (see section 5). We do not try to burn this budget. |
| Instructions per query | 5 billion | Snapshots are cached per tick, so a query is a memcpy. |
| Heap | 4 GiB (6 GiB wasm64) | Grid lives in heap as a cache: 4 bytes per cell. 4 GiB would hold about 1 billion cells. |
| Stable memory | 500 GiB per canister | History and keyframes live here. This is the resource we actually push. |
| Subnet memory | 2 TiB shared | Do not assume one canister can have it all. Reservation fees kick in above 750 GiB subnet usage. |
| Ingress message | 2 MiB | Commands are a few bytes. |
| Query response | 3 MiB | We cap delta responses at 1.5 MB and page. |
| Upgrade instructions | 300 billion | We never serialise big data in upgrade hooks. Stable structures only. |
| Per-user ingress rate | about 1 call/s per caller (sequencing) | Fits a game where a player acts once an hour. |
| Cross-subnet call | +1 consensus round | Multi-region borders must tolerate 1 to 2 ticks of staleness (T50). |
| Storage price | about 4T cycles per GiB-year (about $5 to $6) | History growth is a real, measurable cost. T51 adds retention. |
| Compute price | about 1 cycle per instruction (13-node subnet) | A canister running flat out costs hundreds of dollars a day. We do not. |
| Timers | not persisted across upgrades | Re-armed in `init` and `post_upgrade`. |

Sources: docs.internetcomputer.org (resource-limits, performance, cycle-costs). Numbers drift; re-check before mainnet.

## 3. What we really push, honestly

- **Not the 40B instruction wall.** One tick at 512x512 is on the order of tens of millions of instructions. Even 2048x2048 stays under one billion. Chasing the wall would be showing off and would cost real money.
- **Storage.** The history log plus keyframes grow forever. That is the design: the world's memory is the product. Cost per day is measured in T32/T51.
- **Read fan-out.** Free queries mean millions of viewers cost the owner nothing. That is the one thing ICP does better than almost any chain.
- **Statelessness of the world's operator.** Nobody runs a server. The world keeps ticking from its own timer.
- **Cross-canister borders** (later): many regions on different subnets, where the network delay becomes in-world "distance". This is where the platform is stretched hardest.

PS2 lesson used here: offload what the platform is bad at (drawing, interpolation, UI) to the browser, and spend the platform's strengths (cheap persistent memory, free reads, no server) on the core.

## 4. Rules (v1)

### Cell (4 bytes)
```
bits  0..15  owner   (0 = nobody, 1..65535 = player id)
bits 16..23  vigor   (0..255, strength of the colony on this cell)
bits 24..27  terrain (0 rock, 1 dry, 2 soil, 3 wet, 4 water)
bits 28..31  reserved
```
Rock and water are blocked: never owned, never grown into. The outer ring is rock.

### Terrain
Integer-only value noise (two octaves, lattice 64 and 16), thresholded into the 5 types. Deterministic from `world_seed`. Never changes.

### Tick (every 10 s)
1. Apply queued seeds. A seed is valid if the cell is empty and not blocked. Invalid seeds refund the player's seed.
2. For every non-blocked interior cell (reading the old grid, writing the new):
   - **Pressure** from each neighbouring cell owned by another owner: `vigor x direction_weight x geometry_weight`. Orthogonal neighbours weigh 3, diagonal 2. `direction_weight` depends on the *owner's steering*: 4 straight ahead, 3, 2, 1, 1 straight behind; 2 if not steering.
   - **Empty cell:** the owner with the highest total pressure (ties by hash) claims it if pressure is at least the terrain threshold (dry 900, soil 600, wet 450, scaled by season). New vigor is pressure / 24.
   - **Owned cell:** defense = `8 x vigor + 2 x (sum of friendly neighbour vigor) + jitter(0..511)`. If the strongest enemy pressure beats defense, the cell flips and starts at pressure / 48. If enemies press but do not win, the cell loses `pressure / 96 + 1` vigor (and becomes empty at 0). If nobody presses, vigor grows by the terrain gain (dry 8, soil 12, wet 16, scaled by season).
3. Write ownership changes to the history log. Every 360 ticks also write a keyframe.
4. Flush the grid to stable memory. Rebuild caches (owner snapshot, leaderboard).

Seasons (90 ticks each): spring thresholds x0.8, gain x1.25; summer x1, x1; autumn thresholds x1.25, gain x0.75; winter thresholds x2, gain x0.5.

Jitter breaks the symmetry that a synchronous cellular rule would otherwise produce (two borders swapping cells every tick).

### Player actions
- `join(name)`: name 1 to 20 chars. Gets 1 seed. Max 20 joins per tick, 60,000 players per region.
- `queue_seed(x, y)`: spends 1 seed. Applied at next tick. A player may have 1 pending seed. Seed cap 3, regen 1 per 360 ticks (1 hour).
- `tend(dir)`: dir 0..7 clockwise from north, 8 = no steering. Cooldown 6 ticks (1 minute).

All numbers are first guesses. T31 tunes them with a simulation harness; record outcomes in DECISIONS.md.

## 5. Architecture

### Canister state
- **Heap (cache, rebuilt on load):** grid `Vec<u32>`, scratch grid, steering table by owner id, census counts, cached terrain RLE, cached owners RLE, leaderboard.
- **Stable memory (truth)**, via `MemoryManager`, never reuse an id:

| MemoryId | Structure | Content |
|---|---|---|
| 0 | StableCell | Meta (tick, size, seed, counters, telemetry) |
| 1 | raw bytes | Grid, 4 bytes per cell, little endian |
| 2 | StableBTreeMap u32 -> PlayerRec | Players by id |
| 3 | StableBTreeMap Principal -> u32 | Principal to id |
| 4 | StableBTreeMap u32 -> u32 | Pending seeds: cell index -> owner id |
| 5, 6 | StableLog | History: delta for tick t is at index t-1 |
| 7, 8 | StableLog | Keyframes: owners RLE at tick k x 360 |

The timer lives in heap and is re-armed in `init` and `post_upgrade`. Missed ticks are not simulated: world time is tick count, not wall time.

### Wire formats (shared by canister and client; keep in sync)
- **varint:** unsigned LEB128.
- **Owners RLE:** repeated `(varint run, varint owner)` covering width x height cells, row-major. Sum of runs must equal width x height.
- **Terrain RLE:** repeated `(varint run, u8 terrain)`, same coverage.
- **Delta:** `varint count`, then `count` pairs `(varint gap, varint owner)`. Cell index = previous index + gap; previous starts at 0 (so the first gap is the index). Ascending order.
- **History entry for tick t:** the delta that turns the owner map at t-1 into the owner map at t.
- **Keyframe j:** owners RLE at tick j x 360 (j = 0 is the empty genesis map).

### Candid API (see `backend/backend.did`)
Queries: `meta`, `stats`, `terrain`, `owners_snapshot`, `deltas(after_tick, max_bytes)`, `keyframe_before(tick)`, `leaderboard`, `me`.
Updates: `join`, `queue_seed`, `tend`.

### Client
A replica. On load: `meta`, `terrain`, `owners_snapshot`. Then every 5 s: `deltas(last_tick, 1_000_000)` and apply. Draws to a canvas with nearest-neighbour scaling. Time-lapse: `keyframe_before(t)` then deltas up to `t`.

## 6. Cost model (first estimates, NOT measured; T32 replaces these)

- Tick compute at 512x512: tens of millions of instructions, about 1 cycle each: well under a cent per day. At 2048x2048 maybe a few dollars a day.
- Grid flush: 1 MiB per tick at 512x512, cheap in instructions; storage unchanged (it overwrites).
- History: ownership changes only, about 3 to 4 bytes per changed cell. If a busy world changes 2,000 cells per tick: about 7 KB per tick, about 60 MB per day, about 22 GB per year, about $110 per year in storage and growing. Retention (T51) can cap this.
- Updates from players: tiny. Base fee per update is about 5 million cycles plus per-instruction fees.
- All free: every query. Viewers cost nothing.

## 7. Risks (honest list)

1. **Sybil land grab.** Anyone can make unlimited principals, each with a free seed. Needs join friction (T40): proof of work, Internet Identity, or a small fee. Open design question; the human should decide.
2. **Cycle drain.** Update calls cost the canister, not the caller. Spam can drain it. `inspect_message` helps (T40). A cycles floor should pause ticking cleanly, not trap.
3. **Uncertified reads.** One node answers each query (T41).
4. **Ephemeral keys.** Clearing browser storage loses a colony's owner key (T42).
5. **Balance.** Synchronous cellular rules can produce stalemates, oscillation, or runaway winners. Jitter helps; T31 tests.
6. **Is it fun?** Unproven. The riskiest assumption in the whole project is that people like slow territory games on a chain. Cheap test: ship v1 to 20 people and watch what they do after day 3.
7. **Instruction cost of a full scan.** Fine now (D04). Revisit with T32 numbers.
8. **Unverified code.** Written without a compiler. See HANDOFF.md.

## 8. Roadmap

See `docs/TASKS.md`. Short version: verify (T13, T23) then deploy (T30), then balance and benchmark (T31, T32), then protect (T40), certify (T41), identity (T42), then scale out to regions (T50) and manage storage cost (T51).
