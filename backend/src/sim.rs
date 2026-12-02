//! Lichen simulation core. Pure and deterministic: same inputs give the same outputs on every
//! platform. No I/O, no ic-cdk, no floats, no HashMap iteration order, no clock.
//!
//! Rules are in docs/DESIGN.md section 4. All numbers are first guesses (T31 tunes them).
//!
//! Cell layout (u32):
//!   bits  0..15  owner   (0 = nobody)
//!   bits 16..23  vigor   (0..255)
//!   bits 24..27  terrain (see TERRAIN_*)

pub const TERRAIN_ROCK: u8 = 0;
pub const TERRAIN_DRY: u8 = 1;
pub const TERRAIN_SOIL: u8 = 2;
pub const TERRAIN_WET: u8 = 3;
pub const TERRAIN_WATER: u8 = 4;

/// `steer` value meaning "not steering".
pub const DIR_NONE: u8 = 8;
pub const TICKS_PER_SEASON: u64 = 90;
pub const TICKS_PER_YEAR: u64 = 360;
/// Vigor of a freshly planted seed.
pub const SEED_VIGOR: u32 = 200;

// Terrain thresholds on the 0..65535 noise value. Low = water, high = rock.
// Measured on 6 seeds at 512x512 (value percentiles: p5 13-16k, p15 18-22k, p50 30-36k,
// p90 45-51k, p97 50-56k). Averaging two octaves squeezes values toward the middle, so the
// tails are thin. These give roughly 5% water, 12% wet, 43% soil, 30% dry, 10% rock.
const WATER_BELOW: u32 = 15_000;
const WET_BELOW: u32 = 22_000;
const SOIL_BELOW: u32 = 34_000;
const DRY_BELOW: u32 = 50_000;

// ------------------------------------------------------------------ cell packing

#[inline]
pub fn cell_owner(c: u32) -> u16 {
    (c & 0xFFFF) as u16
}
#[inline]
pub fn cell_vigor(c: u32) -> u32 {
    (c >> 16) & 0xFF
}
#[inline]
pub fn cell_terrain(c: u32) -> u8 {
    ((c >> 24) & 0xF) as u8
}
#[inline]
pub fn pack(owner: u16, vigor: u32, terrain: u8) -> u32 {
    owner as u32 | (vigor.min(255) << 16) | (((terrain & 0xF) as u32) << 24)
}
#[inline]
pub fn is_blocked(terrain: u8) -> bool {
    terrain == TERRAIN_ROCK || terrain == TERRAIN_WATER
}

pub fn cells_to_le_bytes(cells: &[u32]) -> Vec<u8> {
    let mut out = Vec::with_capacity(cells.len() * 4);
    for c in cells {
        out.extend_from_slice(&c.to_le_bytes());
    }
    out
}

/// Returns None if `bytes.len()` is not a multiple of 4.
pub fn cells_from_le_bytes(bytes: &[u8]) -> Option<Vec<u32>> {
    if bytes.len() % 4 != 0 {
        return None;
    }
    Some(bytes.chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect())
}

// ------------------------------------------------------------------ hashing and noise

fn mix(x: u64) -> u64 {
    let mut x = x.wrapping_add(0x9E37_79B9_7F4A_7C15);
    x = (x ^ (x >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    x = (x ^ (x >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    x ^ (x >> 31)
}

fn hash3(a: u64, b: u64, c: u64) -> u64 {
    mix(a ^ mix(b ^ mix(c)))
}

fn lattice(seed: u64, octave: u64, lx: u32, ly: u32) -> u32 {
    (hash3(seed ^ (octave << 56), lx as u64, ly as u64) & 0xFFFF) as u32
}

/// Smoothstep on 0..=256, integer only. `f` is in 0..l.
fn smooth(f: u32, l: u32) -> u32 {
    let t = f * 256 / l;
    (t * t * (768 - 2 * t)) >> 16
}

/// Integer value noise, result 0..=65535.
fn noise(seed: u64, octave: u64, x: u32, y: u32, l: u32) -> u32 {
    let (lx, ly, fx, fy) = (x / l, y / l, x % l, y % l);
    let (sx, sy) = (smooth(fx, l), smooth(fy, l));
    let a = lattice(seed, octave, lx, ly);
    let b = lattice(seed, octave, lx + 1, ly);
    let c = lattice(seed, octave, lx, ly + 1);
    let d = lattice(seed, octave, lx + 1, ly + 1);
    let top = (a * (256 - sx) + b * sx) >> 8;
    let bot = (c * (256 - sx) + d * sx) >> 8;
    (top * (256 - sy) + bot * sy) >> 8
}

/// Two octaves (lattice 64 and 16), weights 3:1. Result 0..=65535.
pub fn terrain_value(seed: u64, x: u32, y: u32) -> u32 {
    (noise(seed, 0, x, y, 64) * 3 + noise(seed, 1, x, y, 16)) / 4
}

pub fn classify(v: u32) -> u8 {
    if v < WATER_BELOW {
        TERRAIN_WATER
    } else if v < WET_BELOW {
        TERRAIN_WET
    } else if v < SOIL_BELOW {
        TERRAIN_SOIL
    } else if v < DRY_BELOW {
        TERRAIN_DRY
    } else {
        TERRAIN_ROCK
    }
}

/// Terrain for the whole world. The outer ring is always rock.
pub fn generate_terrain(seed: u64, w: u32, h: u32) -> Vec<u8> {
    let mut t = Vec::with_capacity((w * h) as usize);
    for y in 0..h {
        for x in 0..w {
            if x == 0 || y == 0 || x == w - 1 || y == h - 1 {
                t.push(TERRAIN_ROCK);
            } else {
                t.push(classify(terrain_value(seed, x, y)));
            }
        }
    }
    t
}

// ------------------------------------------------------------------ seasons

#[derive(Clone, Copy, Debug)]
struct Season {
    thr_num: u32,
    thr_den: u32,
    gain_num: u32,
    gain_den: u32,
}

const SEASONS: [Season; 4] = [
    Season { thr_num: 4, thr_den: 5, gain_num: 5, gain_den: 4 }, // spring
    Season { thr_num: 1, thr_den: 1, gain_num: 1, gain_den: 1 }, // summer
    Season { thr_num: 5, thr_den: 4, gain_num: 3, gain_den: 4 }, // autumn
    Season { thr_num: 2, thr_den: 1, gain_num: 1, gain_den: 2 }, // winter
];

/// 0 spring, 1 summer, 2 autumn, 3 winter. Ticks 1..=90 are spring.
pub fn season_of(tick_no: u64) -> usize {
    ((tick_no.saturating_sub(1) / TICKS_PER_SEASON) % 4) as usize
}

fn base_threshold(t: u8) -> u32 {
    match t {
        TERRAIN_DRY => 900,
        TERRAIN_SOIL => 600,
        _ => 450, // wet
    }
}

fn base_gain(t: u8) -> u32 {
    match t {
        TERRAIN_DRY => 8,
        TERRAIN_SOIL => 12,
        _ => 16, // wet
    }
}

// ------------------------------------------------------------------ neighbours and direction

/// Neighbour offsets in direction order 0..7, clockwise from north: N NE E SE S SW W NW.
const NB: [(i32, i32); 8] = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)];
/// Geometry weight of the neighbour in slot k: orthogonal 3, diagonal 2.
const GEO: [u32; 8] = [3, 2, 3, 2, 3, 2, 3, 2];

/// How strongly an owner spreads in direction `spread` when steering `steer`.
/// 4 straight ahead, then 3, 2, 1, 1 straight behind; 2 when not steering.
pub fn dir_weight(steer: u8, spread: u8) -> u32 {
    if steer >= 8 {
        return 2;
    }
    let diff = (spread as i32 - steer as i32).rem_euclid(8) as usize;
    let k = diff.min(8 - diff);
    [4, 3, 2, 1, 1][k]
}

fn dir_table() -> [[u32; 8]; 9] {
    let mut t = [[0u32; 8]; 9];
    for s in 0..9u8 {
        for d in 0..8u8 {
            t[s as usize][d as usize] = dir_weight(s, d);
        }
    }
    t
}

// ------------------------------------------------------------------ the world

pub struct TickOut {
    /// Ownership changes of this tick, ascending by cell index. This is the history entry.
    pub delta: Vec<(u32, u16)>,
    /// Owners whose queued seed was invalid. The caller refunds one seed each.
    pub refused: Vec<u16>,
}

pub struct Sim {
    w: u32,
    h: u32,
    world_seed: u64,
    cells: Vec<u32>,
    scratch: Vec<u32>,
    /// Steering by owner id. DIR_NONE when not steering.
    steer: Vec<u8>,
}

impl Sim {
    /// A fresh world at tick 0: terrain only, nobody owns anything.
    pub fn new(w: u32, h: u32, world_seed: u64) -> Sim {
        assert!(w >= 8 && h >= 8, "world too small");
        assert!((w as u64) * (h as u64) <= u32::MAX as u64, "world too large");
        let terrain = generate_terrain(world_seed, w, h);
        let cells: Vec<u32> = terrain.iter().map(|&t| pack(0, 0, t)).collect();
        Sim::from_cells(w, h, world_seed, cells).expect("sizes match")
    }

    /// Restore from saved cells. Returns None if the length does not match.
    pub fn from_cells(w: u32, h: u32, world_seed: u64, cells: Vec<u32>) -> Option<Sim> {
        if cells.len() != (w as usize) * (h as usize) {
            return None;
        }
        let scratch = cells.clone();
        Some(Sim { w, h, world_seed, cells, scratch, steer: vec![DIR_NONE; 65536] })
    }

    pub fn width(&self) -> u32 {
        self.w
    }
    pub fn height(&self) -> u32 {
        self.h
    }
    pub fn cells(&self) -> &[u32] {
        &self.cells
    }
    pub fn index(&self, x: u32, y: u32) -> Option<u32> {
        if x < self.w && y < self.h {
            Some(y * self.w + x)
        } else {
            None
        }
    }

    pub fn owners(&self) -> Vec<u16> {
        self.cells.iter().map(|&c| cell_owner(c)).collect()
    }

    pub fn terrain_bytes(&self) -> Vec<u8> {
        self.cells.iter().map(|&c| cell_terrain(c)).collect()
    }

    /// `dir` 0..7 steers, anything else clears steering.
    pub fn set_steer(&mut self, owner: u16, dir: u8) {
        self.steer[owner as usize] = if dir < 8 { dir } else { DIR_NONE };
    }

    pub fn steer_of(&self, owner: u16) -> u8 {
        self.steer[owner as usize]
    }

    /// Cells per owner, biggest first, ties by lower id. Only owners with at least 1 cell.
    pub fn leaderboard(&self, n: usize) -> Vec<(u16, u32)> {
        let mut counts = vec![0u32; 65536];
        for &c in &self.cells {
            counts[cell_owner(c) as usize] += 1;
        }
        let mut v: Vec<(u16, u32)> =
            (1..65536usize).filter(|&o| counts[o] > 0).map(|o| (o as u16, counts[o])).collect();
        v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
        v.truncate(n);
        v
    }

    pub fn owned_cells(&self, owner: u16) -> u32 {
        self.cells.iter().filter(|&&c| cell_owner(c) == owner).count() as u32
    }

    /// Advance one tick. `tick_no` is the number of the tick being computed (first tick is 1).
    /// `seeds` are (cell index, owner) in arrival order; the first valid one for a cell wins.
    pub fn tick(&mut self, tick_no: u64, seeds: &[(u32, u16)]) -> TickOut {
        let n = self.cells.len();
        let w = self.w as usize;
        let h = self.h as usize;

        // 1. Apply seeds. Remember which cells were planted (they were empty before).
        let mut refused = Vec::new();
        let mut planted: Vec<u32> = Vec::new();
        for &(idx, owner) in seeds {
            let ok = owner != 0
                && (idx as usize) < n
                && cell_owner(self.cells[idx as usize]) == 0
                && !is_blocked(cell_terrain(self.cells[idx as usize]));
            if ok {
                let t = cell_terrain(self.cells[idx as usize]);
                self.cells[idx as usize] = pack(owner, SEED_VIGOR, t);
                planted.push(idx);
            } else {
                refused.push(owner);
            }
        }
        planted.sort_unstable();

        // 2. Scan. Read `cells`, write `scratch`. Borders and blocked cells never change.
        let season = SEASONS[season_of(tick_no)];
        let dirw = dir_table();
        let off: [isize; 8] = {
            let mut o = [0isize; 8];
            for (k, &(dx, dy)) in NB.iter().enumerate() {
                o[k] = dy as isize * w as isize + dx as isize;
            }
            o
        };
        self.scratch.copy_from_slice(&self.cells);

        for y in 1..h - 1 {
            for x in 1..w - 1 {
                let i = y * w + x;
                let c = self.cells[i];
                let t = cell_terrain(c);
                if is_blocked(t) {
                    continue;
                }
                let me = cell_owner(c);
                let my_vigor = cell_vigor(c);

                // Collect pressure per enemy owner (and friendly vigor if the cell is owned).
                let mut ow = [0u16; 8];
                let mut pr = [0u32; 8];
                let mut cnt = 0usize;
                let mut friendly = 0u32;
                for k in 0..8 {
                    let nc = self.cells[(i as isize + off[k]) as usize];
                    let no = cell_owner(nc);
                    if no == 0 {
                        continue;
                    }
                    let v = cell_vigor(nc);
                    if no == me {
                        friendly += v;
                        continue;
                    }
                    // The neighbour sits at NB[k] from us, so it spreads toward us in the
                    // opposite direction (k + 4) % 8.
                    let spread = ((k + 4) % 8) as usize;
                    let p = v * dirw[self.steer[no as usize] as usize][spread] * GEO[k];
                    let mut found = false;
                    for s in 0..cnt {
                        if ow[s] == no {
                            pr[s] += p;
                            found = true;
                            break;
                        }
                    }
                    if !found {
                        ow[cnt] = no;
                        pr[cnt] = p;
                        cnt += 1;
                    }
                }

                // Strongest enemy by (pressure, hash). The hash breaks exact ties fairly.
                let mut best_owner = 0u16;
                let mut best_p = 0u32;
                let mut best_h = 0u64;
                for s in 0..cnt {
                    let hh = hash3(self.world_seed ^ tick_no, i as u64, ow[s] as u64);
                    if pr[s] > best_p || (pr[s] == best_p && hh > best_h) {
                        best_owner = ow[s];
                        best_p = pr[s];
                        best_h = hh;
                    }
                }

                if me == 0 {
                    if cnt > 0 {
                        let thr = base_threshold(t) * season.thr_num / season.thr_den;
                        if best_p >= thr {
                            self.scratch[i] = pack(best_owner, (best_p / 24).clamp(1, 255), t);
                        }
                    }
                } else if cnt == 0 {
                    let gain = (base_gain(t) * season.gain_num / season.gain_den).max(1);
                    self.scratch[i] = pack(me, my_vigor + gain, t);
                } else {
                    let jitter =
                        (hash3(self.world_seed, i as u64, tick_no) & 511) as u32;
                    let defense = 8 * my_vigor + 2 * friendly + jitter;
                    if best_p > defense {
                        self.scratch[i] = pack(best_owner, (best_p / 48).clamp(1, 255), t);
                    } else {
                        let loss = best_p / 96 + 1;
                        if my_vigor <= loss {
                            self.scratch[i] = pack(0, 0, t);
                        } else {
                            self.scratch[i] = pack(me, my_vigor - loss, t);
                        }
                    }
                }
            }
        }

        // 3. Delta: ownership differences against the world BEFORE the seeds were planted.
        let mut delta = Vec::new();
        let mut sp = 0usize;
        for i in 0..n {
            let old_owner = if sp < planted.len() && planted[sp] as usize == i {
                sp += 1;
                0
            } else {
                cell_owner(self.cells[i])
            };
            let new_owner = cell_owner(self.scratch[i]);
            if old_owner != new_owner {
                delta.push((i as u32, new_owner));
            }
        }

        std::mem::swap(&mut self.cells, &mut self.scratch);
        TickOut { delta, refused }
    }
}

// ------------------------------------------------------------------ tests

#[cfg(test)]
mod tests {
    use super::*;
    use crate::codec;

    const W: u32 = 128;
    const H: u32 = 128;
    const SEED: u64 = 0xC0FFEE;

    /// First non-blocked cell scanning outward in rows from (x, y). Panics if none.
    fn open_cell(sim: &Sim, x: u32, y: u32) -> u32 {
        for dy in 0..20u32 {
            for dx in 0..20u32 {
                let idx = sim.index(x + dx, y + dy).unwrap();
                let t = cell_terrain(sim.cells()[idx as usize]);
                if t == TERRAIN_DRY || t == TERRAIN_SOIL {
                    return idx;
                }
            }
        }
        panic!("no open cell near ({x},{y})");
    }

    fn run(sim: &mut Sim, from_tick: u64, ticks: u64, seeds_first: &[(u32, u16)]) -> u64 {
        let mut t = from_tick;
        for k in 0..ticks {
            t += 1;
            let s = if k == 0 { seeds_first } else { &[] };
            sim.tick(t, s);
        }
        t
    }

    #[test]
    fn pack_roundtrip() {
        let c = pack(65535, 255, 4);
        assert_eq!(cell_owner(c), 65535);
        assert_eq!(cell_vigor(c), 255);
        assert_eq!(cell_terrain(c), 4);
        assert_eq!(cell_vigor(pack(1, 9999, 1)), 255, "vigor is clamped");
        let cells = vec![c, 0, 1234567];
        assert_eq!(cells_from_le_bytes(&cells_to_le_bytes(&cells)), Some(cells));
        assert_eq!(cells_from_le_bytes(&[1, 2, 3]), None);
    }

    #[test]
    fn dir_weights() {
        assert_eq!(dir_weight(8, 3), 2);
        assert_eq!(dir_weight(2, 2), 4);
        assert_eq!(dir_weight(2, 3), 3);
        assert_eq!(dir_weight(2, 1), 3);
        assert_eq!(dir_weight(2, 4), 2);
        assert_eq!(dir_weight(2, 5), 1);
        assert_eq!(dir_weight(2, 6), 1);
        assert_eq!(dir_weight(0, 7), 3, "wraps around north");
        assert_eq!(dir_weight(0, 4), 1);
    }

    #[test]
    fn seasons() {
        assert_eq!(season_of(1), 0);
        assert_eq!(season_of(90), 0);
        assert_eq!(season_of(91), 1);
        assert_eq!(season_of(271), 3);
        assert_eq!(season_of(360), 3);
        assert_eq!(season_of(361), 0);
    }

    #[test]
    fn terrain_is_deterministic_ringed_and_mixed() {
        let a = generate_terrain(SEED, W, H);
        let b = generate_terrain(SEED, W, H);
        assert_eq!(a, b);
        assert_ne!(a, generate_terrain(SEED + 1, W, H), "seed must matter");
        for x in 0..W {
            assert_eq!(a[x as usize], TERRAIN_ROCK);
            assert_eq!(a[((H - 1) * W + x) as usize], TERRAIN_ROCK);
        }
        for y in 0..H {
            assert_eq!(a[(y * W) as usize], TERRAIN_ROCK);
            assert_eq!(a[(y * W + W - 1) as usize], TERRAIN_ROCK);
        }
    }

    #[test]
    fn terrain_mix_is_reasonable_at_real_size() {
        // The real world is 512x512. At 128x128 the noise has too few lattice cells to judge.
        for seed in [1u64, 3, 99] {
            let a = generate_terrain(seed, 512, 512);
            let mut count = [0usize; 5];
            for &t in &a {
                count[t as usize] += 1;
            }
            let total = a.len() as f64;
            for (t, &c) in count.iter().enumerate() {
                assert!(c as f64 / total > 0.02, "seed {seed}: terrain {t} too rare ({c})");
            }
            let open = (count[1] + count[2] + count[3]) as f64 / total;
            assert!(open > 0.55 && open < 0.95, "seed {seed}: open land share {open}");
        }
    }

    #[test]
    fn same_inputs_same_world() {
        let mut a = Sim::new(W, H, SEED);
        let mut b = Sim::new(W, H, SEED);
        let c1 = open_cell(&a, 20, 20);
        let c2 = open_cell(&a, 80, 80);
        a.set_steer(1, 2);
        b.set_steer(1, 2);
        let seeds = [(c1, 1u16), (c2, 2u16)];
        run(&mut a, 0, 200, &seeds);
        run(&mut b, 0, 200, &seeds);
        assert_eq!(a.cells(), b.cells());
    }

    #[test]
    fn invalid_seeds_are_refused() {
        let mut sim = Sim::new(W, H, SEED);
        let good = open_cell(&sim, 20, 20);
        let rock = 0u32; // corner is rock
        let out = sim.tick(1, &[(good, 1), (good, 2), (rock, 3), (u32::MAX, 4), (good + 1, 0)]);
        // owner 2 lost the contested cell, 3 hit rock, 4 is out of range, owner 0 is invalid
        assert_eq!(out.refused, vec![2, 3, 4, 0]);
        assert_eq!(cell_owner(sim.cells()[good as usize]), 1);
    }

    #[test]
    fn seed_appears_in_delta() {
        let mut sim = Sim::new(W, H, SEED);
        let good = open_cell(&sim, 20, 20);
        let out = sim.tick(1, &[(good, 7)]);
        assert!(out.delta.contains(&(good, 7)));
    }

    #[test]
    fn never_owns_blocked_cells_and_terrain_never_changes() {
        let mut sim = Sim::new(W, H, SEED);
        let terrain0 = sim.terrain_bytes();
        let c1 = open_cell(&sim, 20, 20);
        let c2 = open_cell(&sim, 60, 60);
        run(&mut sim, 0, 400, &[(c1, 1), (c2, 2)]);
        assert_eq!(sim.terrain_bytes(), terrain0);
        for &c in sim.cells() {
            if is_blocked(cell_terrain(c)) {
                assert_eq!(cell_owner(c), 0);
            }
        }
    }

    #[test]
    fn deltas_replay_to_the_same_world() {
        // The core promise of the time-lapse: genesis + all deltas == current owners.
        let mut sim = Sim::new(W, H, SEED);
        let c1 = open_cell(&sim, 20, 20);
        let c2 = open_cell(&sim, 70, 70);
        let mut replica = sim.owners();
        let mut history = Vec::new();
        for t in 1..=300u64 {
            let seeds: Vec<(u32, u16)> = match t {
                1 => vec![(c1, 1)],
                40 => vec![(c2, 2)],
                _ => vec![],
            };
            let out = sim.tick(t, &seeds);
            history.push(codec::encode_delta(&out.delta));
        }
        for enc in &history {
            codec::apply_delta(&mut replica, enc).unwrap();
        }
        assert_eq!(replica, sim.owners());
        // A keyframe round trip too.
        let rle = codec::encode_owners_rle(&sim.owners());
        assert_eq!(codec::decode_owners_rle(&rle, (W * H) as usize).unwrap(), sim.owners());
    }

    #[test]
    fn lone_seed_grows_and_leaderboard_counts() {
        let mut sim = Sim::new(W, H, SEED);
        let c1 = open_cell(&sim, 30, 30);
        run(&mut sim, 0, 300, &[(c1, 1)]);
        let n = sim.owned_cells(1);
        assert!(n >= 30, "a lone seed should have grown after 300 ticks, got {n}");
        assert_eq!(sim.leaderboard(5), vec![(1, n)]);
    }

    #[test]
    fn steering_pushes_growth_that_way() {
        // Same start, same seed; one colony steers east, the other west. Compare centre of mass.
        let centre_x = |sim: &Sim| -> f64 {
            let mut sum = 0u64;
            let mut cnt = 0u64;
            for (i, &c) in sim.cells().iter().enumerate() {
                if cell_owner(c) == 1 {
                    sum += (i as u32 % W) as u64;
                    cnt += 1;
                }
            }
            sum as f64 / cnt.max(1) as f64
        };
        let mut east = Sim::new(W, H, SEED);
        let start = open_cell(&east, 60, 60);
        let start_x = (start % W) as f64;
        let mut west = Sim::new(W, H, SEED);
        east.set_steer(1, 2);
        west.set_steer(1, 6);
        run(&mut east, 0, 250, &[(start, 1)]);
        run(&mut west, 0, 250, &[(start, 1)]);
        let (e, w) = (centre_x(&east), centre_x(&west));
        assert!(e > start_x && w < start_x && e - w > 1.0, "east {e}, west {w}, start {start_x}");
    }

    /// Not a pass/fail test: prints how the numbers behave. Run with
    /// `cargo test --release balance_report -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn balance_report() {
        let mut sim = Sim::new(256, 256, SEED);
        let a = open_cell(&sim, 60, 120);
        let b = open_cell(&sim, 190, 120);
        println!("tick  cells_a  cells_b  season");
        let mut t = 0u64;
        for k in 0..1440u64 {
            t += 1;
            let s: Vec<(u32, u16)> = if k == 0 { vec![(a, 1), (b, 2)] } else { vec![] };
            sim.tick(t, &s);
            if t % 60 == 0 {
                println!("{:5} {:8} {:8} {}", t, sim.owned_cells(1), sim.owned_cells(2), season_of(t + 1));
            }
        }
    }

    #[test]
    #[ignore]
    fn timing_report() {
        let mut sim = Sim::new(512, 512, SEED);
        let a = open_cell(&sim, 200, 200);
        sim.tick(1, &[(a, 1)]);
        let start = std::time::Instant::now();
        for t in 2..=21u64 {
            sim.tick(t, &[]);
        }
        println!("512x512: {:?} per tick (native, release)", start.elapsed() / 20);
    }
}
