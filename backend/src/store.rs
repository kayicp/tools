//! Stable-memory layout and the byte encodings of the records kept there.
//!
//! Everything here is plain functions and structs, so it also compiles and tests natively.
//! No custom `Storable` impls on purpose: every stable structure holds `Vec<u8>` (built in),
//! and we encode records by hand. That avoids depending on the exact `Storable` trait shape.
//!
//! MemoryId map (never reuse an id, see docs/DESIGN.md section 5):
//!   0 meta cell, 1 raw grid, 2 players, 3 principal -> id, 4 pending seeds,
//!   5/6 history log (index, data), 7/8 keyframe log (index, data)

use crate::sim;
use ic_stable_structures::memory_manager::VirtualMemory;
use ic_stable_structures::{DefaultMemoryImpl, Memory};

pub type Mem = VirtualMemory<DefaultMemoryImpl>;

pub const MEM_META: u8 = 0;
pub const MEM_GRID: u8 = 1;
pub const MEM_PLAYERS: u8 = 2;
pub const MEM_BY_PRINCIPAL: u8 = 3;
pub const MEM_PENDING: u8 = 4;
pub const MEM_HISTORY_INDEX: u8 = 5;
pub const MEM_HISTORY_DATA: u8 = 6;
pub const MEM_KEYFRAME_INDEX: u8 = 7;
pub const MEM_KEYFRAME_DATA: u8 = 8;

/// One stable-memory page is 64 KiB.
pub const PAGE: u64 = 65536;

/// Marker for "no seed waiting".
pub const NO_PENDING: u32 = u32::MAX;
pub const SEED_CAP: u8 = 3;
/// One seed comes back per hour of world time (360 ticks).
pub const SEED_REGEN_TICKS: u64 = 360;
/// A player may steer once per minute (6 ticks).
pub const TEND_COOLDOWN: u64 = 6;
pub const MAX_PLAYERS: u32 = 60_000;
pub const MAX_NAME_CHARS: usize = 20;

// ------------------------------------------------------------------ grid in raw stable memory

/// Write the whole grid at offset 0 of `mem`, growing it if needed.
pub fn write_grid<M: Memory>(mem: &M, cells: &[u32]) -> Result<(), String> {
    let bytes = sim::cells_to_le_bytes(cells);
    let need = (bytes.len() as u64).div_ceil(PAGE);
    let have = mem.size();
    if have < need && mem.grow(need - have) == -1 {
        return Err("stable memory is full, cannot store the grid".to_string());
    }
    mem.write(0, &bytes);
    Ok(())
}

/// Read `n_cells` cells back. None if the memory is smaller than that.
pub fn read_grid<M: Memory>(mem: &M, n_cells: usize) -> Option<Vec<u32>> {
    let len = n_cells as u64 * 4;
    if mem.size() * PAGE < len {
        return None;
    }
    let mut bytes = vec![0u8; len as usize];
    mem.read(0, &mut bytes);
    sim::cells_from_le_bytes(&bytes)
}

// ------------------------------------------------------------------ Meta

/// World-level counters. Stored in the StableCell (MemoryId 0), also cached on the heap.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Meta {
    /// Number of ticks computed so far. World time is tick count, not wall time.
    pub tick: u64,
    pub width: u32,
    pub height: u32,
    pub world_seed: u64,
    /// Id the next player will get. Starts at 1 (0 means "nobody").
    pub next_player: u32,
    /// Telemetry of the last tick (instructions from the performance counter, cells changed).
    pub last_tick_instr: u64,
    pub last_tick_changed: u32,
}

const META_VERSION: u8 = 1;
const META_LEN: usize = 1 + 8 + 4 + 4 + 8 + 4 + 8 + 4;

fn le_u32(b: &[u8], at: usize) -> u32 {
    u32::from_le_bytes([b[at], b[at + 1], b[at + 2], b[at + 3]])
}
fn le_u64(b: &[u8], at: usize) -> u64 {
    let mut a = [0u8; 8];
    a.copy_from_slice(&b[at..at + 8]);
    u64::from_le_bytes(a)
}

impl Meta {
    pub fn new(width: u32, height: u32, world_seed: u64) -> Meta {
        Meta {
            tick: 0,
            width,
            height,
            world_seed,
            next_player: 1,
            last_tick_instr: 0,
            last_tick_changed: 0,
        }
    }

    pub fn encode(&self) -> Vec<u8> {
        let mut o = Vec::with_capacity(META_LEN);
        o.push(META_VERSION);
        o.extend_from_slice(&self.tick.to_le_bytes());
        o.extend_from_slice(&self.width.to_le_bytes());
        o.extend_from_slice(&self.height.to_le_bytes());
        o.extend_from_slice(&self.world_seed.to_le_bytes());
        o.extend_from_slice(&self.next_player.to_le_bytes());
        o.extend_from_slice(&self.last_tick_instr.to_le_bytes());
        o.extend_from_slice(&self.last_tick_changed.to_le_bytes());
        o
    }

    /// None for empty input (a fresh canister) or anything malformed.
    pub fn decode(b: &[u8]) -> Option<Meta> {
        if b.len() != META_LEN || b[0] != META_VERSION {
            return None;
        }
        Some(Meta {
            tick: le_u64(b, 1),
            width: le_u32(b, 9),
            height: le_u32(b, 13),
            world_seed: le_u64(b, 17),
            next_player: le_u32(b, 25),
            last_tick_instr: le_u64(b, 29),
            last_tick_changed: le_u32(b, 37),
        })
    }
}

// ------------------------------------------------------------------ PlayerRec

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PlayerRec {
    pub name: String,
    /// Seeds in hand as of `regen_from`. Use `regen` to bring it up to date.
    pub seeds: u8,
    /// Steering: 0..7, or 8 for none.
    pub steer: u8,
    /// Cell index of the seed waiting for the next tick, or NO_PENDING.
    pub pending: u32,
    pub regen_from: u64,
    /// Tick of the last `tend` (0 = never).
    pub last_tend: u64,
    pub joined: u64,
}

const PLAYER_VERSION: u8 = 1;
const PLAYER_HEADER: usize = 1 + 1 + 1 + 4 + 8 + 8 + 8;

impl PlayerRec {
    pub fn encode(&self) -> Vec<u8> {
        let mut o = Vec::with_capacity(PLAYER_HEADER + self.name.len());
        o.push(PLAYER_VERSION);
        o.push(self.seeds);
        o.push(self.steer);
        o.extend_from_slice(&self.pending.to_le_bytes());
        o.extend_from_slice(&self.regen_from.to_le_bytes());
        o.extend_from_slice(&self.last_tend.to_le_bytes());
        o.extend_from_slice(&self.joined.to_le_bytes());
        o.extend_from_slice(self.name.as_bytes());
        o
    }

    pub fn decode(b: &[u8]) -> Option<PlayerRec> {
        if b.len() < PLAYER_HEADER || b[0] != PLAYER_VERSION {
            return None;
        }
        let name = String::from_utf8(b[PLAYER_HEADER..].to_vec()).ok()?;
        Some(PlayerRec {
            seeds: b[1],
            steer: b[2],
            pending: le_u32(b, 3),
            regen_from: le_u64(b, 7),
            last_tend: le_u64(b, 15),
            joined: le_u64(b, 23),
            name,
        })
    }
}

/// Bring `p.seeds` up to date for tick `now`. One seed per `SEED_REGEN_TICKS`, capped at
/// `SEED_CAP`. While the player is at the cap the clock does not run: it restarts the moment
/// a seed is spent (callers always call `regen` first, which pins `regen_from` to `now`).
pub fn regen(p: &mut PlayerRec, now: u64) {
    if p.seeds >= SEED_CAP {
        p.regen_from = now;
        return;
    }
    let gained = now.saturating_sub(p.regen_from) / SEED_REGEN_TICKS;
    if gained > 0 {
        let total = (p.seeds as u64 + gained).min(SEED_CAP as u64);
        p.seeds = total as u8;
        p.regen_from += gained * SEED_REGEN_TICKS;
        if p.seeds >= SEED_CAP {
            p.regen_from = now;
        }
    }
}

// ------------------------------------------------------------------ tests

#[cfg(test)]
mod tests {
    use super::*;
    use ic_stable_structures::VectorMemory;

    fn player() -> PlayerRec {
        PlayerRec {
            name: "Mossy".to_string(),
            seeds: 1,
            steer: 8,
            pending: NO_PENDING,
            regen_from: 5,
            last_tend: 0,
            joined: 5,
        }
    }

    #[test]
    fn meta_roundtrip_and_rejects_garbage() {
        let m = Meta {
            tick: 123_456_789_012,
            width: 512,
            height: 256,
            world_seed: u64::MAX - 3,
            next_player: 77,
            last_tick_instr: 42,
            last_tick_changed: 9,
        };
        assert_eq!(Meta::decode(&m.encode()), Some(m.clone()));
        assert_eq!(m.encode().len(), META_LEN);
        assert_eq!(Meta::decode(&[]), None);
        let mut bad = m.encode();
        bad[0] = 99;
        assert_eq!(Meta::decode(&bad), None);
        let mut short = m.encode();
        short.pop();
        assert_eq!(Meta::decode(&short), None);
    }

    #[test]
    fn player_roundtrip_with_unicode_name() {
        let mut p = player();
        p.name = "Läuse \u{1F344}".to_string();
        p.pending = 262_143;
        p.last_tend = 10;
        assert_eq!(PlayerRec::decode(&p.encode()), Some(p));
        assert_eq!(PlayerRec::decode(&[1, 2, 3]), None);
        let mut bad_utf8 = player().encode();
        bad_utf8.push(0xFF);
        assert_eq!(PlayerRec::decode(&bad_utf8), None);
    }

    #[test]
    fn regen_gives_one_seed_per_hour_and_stops_at_cap() {
        let mut p = player();
        p.seeds = 0;
        p.regen_from = 0;
        regen(&mut p, 359);
        assert_eq!(p.seeds, 0);
        regen(&mut p, 360);
        assert_eq!((p.seeds, p.regen_from), (1, 360));
        regen(&mut p, 1500); // 3 more hours pass, only 2 fit under the cap of 3
        assert_eq!(p.seeds, SEED_CAP);
        assert_eq!(p.regen_from, 1500, "clock is pinned to now while at the cap");
        // Spending one seed at the cap starts a fresh hour from that moment.
        p.seeds -= 1;
        regen(&mut p, 1500 + 359);
        assert_eq!(p.seeds, 2);
        regen(&mut p, 1500 + 360);
        assert_eq!(p.seeds, 3);
    }

    #[test]
    fn grid_roundtrip_through_memory() {
        let mem = VectorMemory::default();
        let cells: Vec<u32> = (0..1000u32).map(|i| i.wrapping_mul(2_654_435_761)).collect();
        assert_eq!(read_grid(&mem, cells.len()), None, "nothing written yet");
        write_grid(&mem, &cells).unwrap();
        assert_eq!(read_grid(&mem, cells.len()), Some(cells.clone()));
        // Overwrite with different data of the same size.
        let other: Vec<u32> = cells.iter().map(|c| !c).collect();
        write_grid(&mem, &other).unwrap();
        assert_eq!(read_grid(&mem, other.len()), Some(other));
    }
}
