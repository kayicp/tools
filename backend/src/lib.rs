//! Lichen canister. See docs/DESIGN.md and HANDOFF.md.
//!
//! Heap is a cache; stable memory is the truth (DECISIONS D06). The grid is flushed to stable
//! memory at the end of every tick, so an upgrade only has to re-open the structures. There is
//! no `pre_upgrade`: nothing needs saving at that moment.
//!
//! STATUS: written without a compiler (T12 = `built`). T13 compiles and tests it.

pub mod codec;
pub mod sim;
pub mod store;

use std::cell::RefCell;
use std::time::Duration;

use candid::{CandidType, Principal};
use ic_stable_structures::memory_manager::{MemoryId, MemoryManager};
use ic_stable_structures::{DefaultMemoryImpl, StableBTreeMap, StableCell, StableLog};

use store::{
    read_grid, regen, write_grid, Mem, Meta, PlayerRec, MAX_NAME_CHARS, MAX_PLAYERS, NO_PENDING,
    SEED_CAP, TEND_COOLDOWN,
};

const TICK_SECS: u64 = 10;
const WORLD_W: u32 = 512;
const WORLD_H: u32 = 512;
/// A keyframe (owners RLE) is stored every this many ticks. Keyframe j is tick j * KEYFRAME_EVERY.
const KEYFRAME_EVERY: u64 = sim::TICKS_PER_YEAR;
const MAX_JOINS_PER_TICK: u32 = 20;
const LEADERBOARD_N: usize = 20;
/// Hard cap on what one `deltas` query may return (the IC query response limit is 3 MiB).
const DELTA_BYTES_CAP: u32 = 1_500_000;
/// Hard cap on entries per `deltas` page, so a long run of tiny deltas cannot burn the query budget.
const DELTA_ITEMS_CAP: usize = 5_000;

// ------------------------------------------------------------------ public (candid) types

#[derive(CandidType, Clone, Debug)]
pub struct MetaView {
    pub tick: u64,
    pub width: u32,
    pub height: u32,
    pub world_seed: u64,
    pub players: u32,
    pub tick_secs: u32,
    /// 0 spring, 1 summer, 2 autumn, 3 winter, for the NEXT tick.
    pub season: u8,
    pub keyframe_every: u64,
}

#[derive(CandidType, Clone, Debug)]
pub struct StatsView {
    pub tick: u64,
    pub history_entries: u64,
    pub keyframes: u64,
    pub last_tick_instructions: u64,
    pub last_tick_changed: u32,
    pub owners_rle_bytes: u32,
}

/// A blob tagged with the tick it describes.
#[derive(CandidType, Clone, Debug)]
pub struct Chunk {
    pub tick: u64,
    pub data: Vec<u8>,
}

/// `items[k]` is the delta of tick `after + 1 + k`. `latest` is the newest tick on the canister.
#[derive(CandidType, Clone, Debug)]
pub struct DeltaPage {
    pub after: u64,
    pub latest: u64,
    pub items: Vec<Vec<u8>>,
}

#[derive(CandidType, Clone, Debug)]
pub struct LeaderRow {
    pub id: u16,
    pub name: String,
    pub cells: u32,
}

#[derive(CandidType, Clone, Debug)]
pub struct MeView {
    pub id: u16,
    pub name: String,
    pub seeds: u8,
    pub pending: Option<u32>,
    pub steer: u8,
    pub cells: u32,
    /// Tick from which `tend` works again (0 = any time).
    pub next_tend_tick: u64,
}

// ------------------------------------------------------------------ state

struct State {
    // Stable (truth)
    meta_cell: StableCell<Vec<u8>, Mem>,
    grid_mem: Mem,
    players: StableBTreeMap<u32, Vec<u8>, Mem>,
    by_principal: StableBTreeMap<Principal, u32, Mem>,
    /// Pending seeds: cell index -> owner id. Applied at the next tick.
    pending: StableBTreeMap<u32, u32, Mem>,
    history: StableLog<Vec<u8>, Mem, Mem>,
    keyframes: StableLog<Vec<u8>, Mem, Mem>,
    // Heap (cache, rebuilt on load)
    meta: Meta,
    sim: sim::Sim,
    terrain_rle: Vec<u8>,
    owners_rle: Vec<u8>,
    board: Vec<(u16, u32)>,
    joins_this_tick: u32,
}

thread_local! {
    static MM: RefCell<MemoryManager<DefaultMemoryImpl>> =
        RefCell::new(MemoryManager::init(DefaultMemoryImpl::default()));
    static STATE: RefCell<Option<State>> = RefCell::new(None);
}

fn mem(id: u8) -> Mem {
    MM.with(|m| m.borrow().get(MemoryId::new(id)))
}

fn with_state<R>(f: impl FnOnce(&State) -> R) -> R {
    STATE.with(|s| f(s.borrow().as_ref().expect("canister state is not initialised")))
}

fn with_state_mut<R>(f: impl FnOnce(&mut State) -> R) -> R {
    STATE.with(|s| f(s.borrow_mut().as_mut().expect("canister state is not initialised")))
}

impl State {
    /// Open every stable structure. Fresh canister: create the world. Existing: load it.
    fn open() -> State {
        let meta_cell: StableCell<Vec<u8>, Mem> = StableCell::init(mem(store::MEM_META), Vec::new());
        let grid_mem = mem(store::MEM_GRID);
        let players: StableBTreeMap<u32, Vec<u8>, Mem> = StableBTreeMap::init(mem(store::MEM_PLAYERS));
        let by_principal: StableBTreeMap<Principal, u32, Mem> =
            StableBTreeMap::init(mem(store::MEM_BY_PRINCIPAL));
        let pending: StableBTreeMap<u32, u32, Mem> = StableBTreeMap::init(mem(store::MEM_PENDING));
        let history: StableLog<Vec<u8>, Mem, Mem> =
            StableLog::init(mem(store::MEM_HISTORY_INDEX), mem(store::MEM_HISTORY_DATA));
        let keyframes: StableLog<Vec<u8>, Mem, Mem> =
            StableLog::init(mem(store::MEM_KEYFRAME_INDEX), mem(store::MEM_KEYFRAME_DATA));

        let existing = Meta::decode(meta_cell.get());
        let fresh = existing.is_none();
        let (meta, sim) = match existing {
            Some(m) => {
                let n = (m.width as usize) * (m.height as usize);
                let cells = read_grid(&grid_mem, n)
                    .unwrap_or_else(|| ic_cdk::trap("stored grid is missing or too short"));
                let sim = sim::Sim::from_cells(m.width, m.height, m.world_seed, cells)
                    .unwrap_or_else(|| ic_cdk::trap("stored grid does not match world size"));
                (m, sim)
            }
            None => {
                // The seed is fixed forever once chosen. Mix the clock so each canister differs.
                let world_seed = ic_cdk::api::time() ^ 0x4C49_4348_454E_0001;
                (Meta::new(WORLD_W, WORLD_H, world_seed), sim::Sim::new(WORLD_W, WORLD_H, world_seed))
            }
        };

        let terrain_rle = codec::encode_terrain_rle(&sim.terrain_bytes());
        let owners_rle = codec::encode_owners_rle(&sim.owners());
        let board = sim.leaderboard(LEADERBOARD_N);
        let mut st = State {
            meta_cell,
            grid_mem,
            players,
            by_principal,
            pending,
            history,
            keyframes,
            meta,
            sim,
            terrain_rle,
            owners_rle,
            board,
            joins_this_tick: 0,
        };

        if fresh {
            // Genesis: the grid, the meta, and keyframe 0 (the empty map at tick 0).
            write_grid(&st.grid_mem, st.sim.cells()).unwrap_or_else(|e| ic_cdk::trap(&e));
            if st.keyframes.append(&st.owners_rle).is_err() {
                ic_cdk::trap("could not write the genesis keyframe");
            }
            st.save_meta();
        } else {
            // Steering lives on the heap inside Sim: restore it from the player records.
            for id in 1..st.meta.next_player {
                if let Some(p) = st.player(id) {
                    st.sim.set_steer(id as u16, p.steer);
                }
            }
        }
        st
    }

    fn save_meta(&mut self) {
        let bytes = self.meta.encode();
        let _ = self.meta_cell.set(bytes);
    }

    fn player(&self, id: u32) -> Option<PlayerRec> {
        self.players.get(&id).and_then(|b| PlayerRec::decode(&b))
    }

    fn put_player(&mut self, id: u32, p: &PlayerRec) {
        self.players.insert(id, p.encode());
    }

    fn id_of(&self, who: &Principal) -> Option<u32> {
        self.by_principal.get(who)
    }

    // -------------------------------------------------------------- the tick

    /// One world tick. Any trap here rolls back heap and stable state of this call together.
    fn tick_once(&mut self) {
        let start = ic_cdk::api::performance_counter(0);
        let tick_no = self.meta.tick + 1;

        // 1. Take all pending seeds (ascending cell index; conflicts were refused at queue time).
        let mut seeds: Vec<(u32, u16)> = Vec::new();
        while let Some((idx, owner)) = self.pending.pop_first() {
            seeds.push((idx, owner as u16));
        }

        // 2. Simulate.
        let out = self.sim.tick(tick_no, &seeds);

        // 3. Players: clear their pending marker, refund refused seeds.
        for &(_, owner) in &seeds {
            let id = owner as u32;
            if let Some(mut p) = self.player(id) {
                p.pending = NO_PENDING;
                self.put_player(id, &p);
            }
        }
        for &owner in &out.refused {
            let id = owner as u32;
            if let Some(mut p) = self.player(id) {
                regen(&mut p, tick_no);
                p.seeds = (p.seeds + 1).min(SEED_CAP);
                self.put_player(id, &p);
            }
        }

        // 4. History: the delta of tick t lives at index t - 1.
        if self.history.len() != tick_no - 1 {
            ic_cdk::trap("history log is out of step with the tick counter");
        }
        if self.history.append(&codec::encode_delta(&out.delta)).is_err() {
            ic_cdk::trap("history append failed (stable memory full?)");
        }
        self.meta.tick = tick_no;

        // 5. Keyframe every KEYFRAME_EVERY ticks.
        let owners = self.sim.owners();
        self.owners_rle = codec::encode_owners_rle(&owners);
        if tick_no % KEYFRAME_EVERY == 0 {
            if self.keyframes.len() != tick_no / KEYFRAME_EVERY {
                ic_cdk::trap("keyframe log is out of step with the tick counter");
            }
            if self.keyframes.append(&self.owners_rle).is_err() {
                ic_cdk::trap("keyframe append failed (stable memory full?)");
            }
        }

        // 6. Flush grid, refresh caches, save meta.
        write_grid(&self.grid_mem, self.sim.cells()).unwrap_or_else(|e| ic_cdk::trap(&e));
        self.board = self.sim.leaderboard(LEADERBOARD_N);
        self.meta.last_tick_changed = out.delta.len() as u32;
        self.meta.last_tick_instr = ic_cdk::api::performance_counter(0).saturating_sub(start);
        self.save_meta();
        self.joins_this_tick = 0;
    }

    // -------------------------------------------------------------- updates

    fn join(&mut self, who: Principal, name: String) -> Result<u16, String> {
        if who == Principal::anonymous() {
            return Err("anonymous callers cannot join".to_string());
        }
        if self.by_principal.contains_key(&who) {
            return Err("you already joined".to_string());
        }
        let name = name.trim().to_string();
        let n = name.chars().count();
        if n == 0 || n > MAX_NAME_CHARS || name.chars().any(|c| c.is_control()) {
            return Err(format!("name must be 1 to {MAX_NAME_CHARS} characters, no control characters"));
        }
        if self.joins_this_tick >= MAX_JOINS_PER_TICK {
            return Err("too many joins right now, try again in 10 seconds".to_string());
        }
        let id = self.meta.next_player;
        if id > MAX_PLAYERS {
            return Err("this world is full".to_string());
        }
        let rec = PlayerRec {
            name,
            seeds: 1,
            steer: sim::DIR_NONE,
            pending: NO_PENDING,
            regen_from: self.meta.tick,
            last_tend: 0,
            joined: self.meta.tick,
        };
        self.put_player(id, &rec);
        self.by_principal.insert(who, id);
        self.meta.next_player = id + 1;
        self.save_meta();
        self.joins_this_tick += 1;
        Ok(id as u16)
    }

    fn queue_seed(&mut self, who: Principal, x: u32, y: u32) -> Result<(), String> {
        let id = self.id_of(&who).ok_or("join first")?;
        let idx = self.sim.index(x, y).ok_or("that cell is outside the world")?;
        let cell = self.sim.cells()[idx as usize];
        if sim::is_blocked(sim::cell_terrain(cell)) {
            return Err("rock and water cannot be planted".to_string());
        }
        if sim::cell_owner(cell) != 0 {
            return Err("that cell is already owned".to_string());
        }
        if self.pending.contains_key(&idx) {
            return Err("someone else already chose that cell for the next tick".to_string());
        }
        let mut p = self.player(id).ok_or("player record is missing")?;
        if p.pending != NO_PENDING {
            return Err("you already have a seed waiting for the next tick".to_string());
        }
        regen(&mut p, self.meta.tick);
        if p.seeds == 0 {
            return Err("no seeds left, one comes back every hour".to_string());
        }
        p.seeds -= 1;
        p.pending = idx;
        self.put_player(id, &p);
        self.pending.insert(idx, id);
        Ok(())
    }

    fn tend(&mut self, who: Principal, dir: u8) -> Result<(), String> {
        if dir > 8 {
            return Err("direction is 0 to 7 clockwise from north, or 8 for none".to_string());
        }
        let id = self.id_of(&who).ok_or("join first")?;
        let mut p = self.player(id).ok_or("player record is missing")?;
        let now = self.meta.tick.max(1);
        if p.last_tend != 0 && now < p.last_tend + TEND_COOLDOWN {
            return Err(format!("wait {} more ticks", p.last_tend + TEND_COOLDOWN - now));
        }
        p.steer = dir;
        p.last_tend = now;
        self.sim.set_steer(id as u16, dir);
        self.put_player(id, &p);
        Ok(())
    }

    // -------------------------------------------------------------- queries

    fn meta_view(&self) -> MetaView {
        MetaView {
            tick: self.meta.tick,
            width: self.meta.width,
            height: self.meta.height,
            world_seed: self.meta.world_seed,
            players: self.meta.next_player - 1,
            tick_secs: TICK_SECS as u32,
            season: sim::season_of(self.meta.tick + 1) as u8,
            keyframe_every: KEYFRAME_EVERY,
        }
    }

    fn stats_view(&self) -> StatsView {
        StatsView {
            tick: self.meta.tick,
            history_entries: self.history.len(),
            keyframes: self.keyframes.len(),
            last_tick_instructions: self.meta.last_tick_instr,
            last_tick_changed: self.meta.last_tick_changed,
            owners_rle_bytes: self.owners_rle.len() as u32,
        }
    }

    fn deltas_page(&self, after: u64, max_bytes: u32) -> DeltaPage {
        let latest = self.meta.tick;
        let cap = max_bytes.min(DELTA_BYTES_CAP) as usize;
        let mut items: Vec<Vec<u8>> = Vec::new();
        let mut used = 0usize;
        let mut t = after;
        // The delta of tick t + 1 is at history index t.
        while t < latest && items.len() < DELTA_ITEMS_CAP {
            let Some(b) = self.history.get(t) else { break };
            if !items.is_empty() && used + b.len() > cap {
                break;
            }
            used += b.len();
            items.push(b);
            t += 1;
        }
        DeltaPage { after, latest, items }
    }

    fn keyframe_before(&self, tick: u64) -> Chunk {
        let last = self.keyframes.len().saturating_sub(1);
        let j = (tick / KEYFRAME_EVERY).min(last);
        let data = self.keyframes.get(j).unwrap_or_default();
        Chunk { tick: j * KEYFRAME_EVERY, data }
    }

    fn leaderboard_view(&self) -> Vec<LeaderRow> {
        self.board
            .iter()
            .map(|&(id, cells)| LeaderRow {
                id,
                name: self.player(id as u32).map(|p| p.name).unwrap_or_default(),
                cells,
            })
            .collect()
    }

    fn me_view(&self, who: &Principal) -> Option<MeView> {
        let id = self.id_of(who)?;
        let mut p = self.player(id)?;
        regen(&mut p, self.meta.tick);
        Some(MeView {
            id: id as u16,
            seeds: p.seeds,
            pending: if p.pending == NO_PENDING { None } else { Some(p.pending) },
            steer: p.steer,
            cells: self.sim.owned_cells(id as u16),
            next_tend_tick: if p.last_tend == 0 { 0 } else { p.last_tend + TEND_COOLDOWN },
            name: p.name,
        })
    }
}

// ------------------------------------------------------------------ lifecycle

fn boot() {
    STATE.with(|s| *s.borrow_mut() = Some(State::open()));
    // Timers are not kept across upgrades, so arm it on every start.
    let _ = ic_cdk_timers::set_timer_interval(Duration::from_secs(TICK_SECS), || async {
        with_state_mut(|s| s.tick_once());
    });
}

#[ic_cdk::init]
fn init() {
    boot();
}

#[ic_cdk::post_upgrade]
fn post_upgrade() {
    boot();
}

// ------------------------------------------------------------------ endpoints: queries

#[ic_cdk::query]
fn meta() -> MetaView {
    with_state(|s| s.meta_view())
}

#[ic_cdk::query]
fn stats() -> StatsView {
    with_state(|s| s.stats_view())
}

/// Terrain RLE (see codec.rs). Never changes after genesis.
#[ic_cdk::query]
fn terrain() -> Vec<u8> {
    with_state(|s| s.terrain_rle.clone())
}

/// Owners RLE of the latest tick, tagged with that tick.
#[ic_cdk::query]
fn owners_snapshot() -> Chunk {
    with_state(|s| Chunk { tick: s.meta.tick, data: s.owners_rle.clone() })
}

#[ic_cdk::query]
fn deltas(after_tick: u64, max_bytes: u32) -> DeltaPage {
    with_state(|s| s.deltas_page(after_tick, max_bytes))
}

#[ic_cdk::query]
fn keyframe_before(tick: u64) -> Chunk {
    with_state(|s| s.keyframe_before(tick))
}

#[ic_cdk::query]
fn leaderboard() -> Vec<LeaderRow> {
    with_state(|s| s.leaderboard_view())
}

#[ic_cdk::query]
fn me() -> Option<MeView> {
    let who = ic_cdk::api::msg_caller();
    with_state(|s| s.me_view(&who))
}

// ------------------------------------------------------------------ endpoints: updates

#[ic_cdk::update]
fn join(name: String) -> Result<u16, String> {
    let who = ic_cdk::api::msg_caller();
    with_state_mut(|s| s.join(who, name))
}

#[ic_cdk::update]
fn queue_seed(x: u32, y: u32) -> Result<(), String> {
    let who = ic_cdk::api::msg_caller();
    with_state_mut(|s| s.queue_seed(who, x, y))
}

#[ic_cdk::update]
fn tend(dir: u8) -> Result<(), String> {
    let who = ic_cdk::api::msg_caller();
    with_state_mut(|s| s.tend(who, dir))
}

ic_cdk::export_candid!();
