//! Wire formats shared by the canister and the browser client. Pure, no dependencies.
//! The TypeScript twin lives in `frontend/src/lib/codec.ts`. Keep them in sync.
//!
//! Formats (see docs/DESIGN.md section 5):
//! - varint: unsigned LEB128
//! - owners RLE: repeated (varint run, varint owner), covering exactly width*height cells
//! - terrain RLE: repeated (varint run, u8 terrain), same coverage
//! - delta: varint count, then count pairs (varint gap, varint owner).
//!   cell index = previous index + gap, previous starts at 0, so the first gap is the index itself.
//!   Indexes are strictly ascending, so every gap after the first is at least 1.

#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum CodecError {
    /// Input ended in the middle of a value.
    Truncated,
    /// Varint longer than 10 bytes or larger than u64.
    VarintTooLong,
    /// RLE did not cover exactly the expected number of cells.
    LengthMismatch,
    /// A run of length 0 (never produced by the encoder).
    ZeroRun,
    /// Owner id does not fit in u16.
    OwnerTooLarge,
    /// Delta index is out of the grid, or does not fit in u32.
    IndexOutOfRange,
    /// Delta indexes are not strictly ascending.
    NotAscending,
    /// Bytes left over after the last expected value.
    TrailingBytes,
}

// ---------------------------------------------------------------- varint

pub fn put_varint(out: &mut Vec<u8>, mut v: u64) {
    while v >= 0x80 {
        out.push((v as u8 & 0x7F) | 0x80);
        v >>= 7;
    }
    out.push(v as u8);
}

pub fn get_varint(buf: &[u8], pos: &mut usize) -> Result<u64, CodecError> {
    let mut result: u64 = 0;
    for i in 0..10u32 {
        let b = *buf.get(*pos).ok_or(CodecError::Truncated)?;
        *pos += 1;
        let low = (b & 0x7F) as u64;
        // The 10th byte may only carry the single remaining bit of a u64.
        if i == 9 && low > 1 {
            return Err(CodecError::VarintTooLong);
        }
        result |= low << (7 * i);
        if b & 0x80 == 0 {
            return Ok(result);
        }
    }
    Err(CodecError::VarintTooLong)
}

fn get_owner(buf: &[u8], pos: &mut usize) -> Result<u16, CodecError> {
    let v = get_varint(buf, pos)?;
    u16::try_from(v).map_err(|_| CodecError::OwnerTooLarge)
}

// ---------------------------------------------------------------- owners RLE

pub fn encode_owners_rle(owners: &[u16]) -> Vec<u8> {
    let mut out = Vec::new();
    let mut i = 0;
    while i < owners.len() {
        let o = owners[i];
        let mut j = i + 1;
        while j < owners.len() && owners[j] == o {
            j += 1;
        }
        put_varint(&mut out, (j - i) as u64);
        put_varint(&mut out, o as u64);
        i = j;
    }
    out
}

pub fn decode_owners_rle(bytes: &[u8], expected_len: usize) -> Result<Vec<u16>, CodecError> {
    let mut out: Vec<u16> = Vec::with_capacity(expected_len);
    let mut pos = 0;
    while pos < bytes.len() {
        let run = get_varint(bytes, &mut pos)?;
        if run == 0 {
            return Err(CodecError::ZeroRun);
        }
        let owner = get_owner(bytes, &mut pos)?;
        // Check before allocating, so a hostile run length cannot exhaust memory.
        if run > (expected_len - out.len()) as u64 {
            return Err(CodecError::LengthMismatch);
        }
        out.resize(out.len() + run as usize, owner);
    }
    if out.len() != expected_len {
        return Err(CodecError::LengthMismatch);
    }
    Ok(out)
}

// ---------------------------------------------------------------- terrain RLE

pub fn encode_terrain_rle(terrain: &[u8]) -> Vec<u8> {
    let mut out = Vec::new();
    let mut i = 0;
    while i < terrain.len() {
        let t = terrain[i];
        let mut j = i + 1;
        while j < terrain.len() && terrain[j] == t {
            j += 1;
        }
        put_varint(&mut out, (j - i) as u64);
        out.push(t);
        i = j;
    }
    out
}

pub fn decode_terrain_rle(bytes: &[u8], expected_len: usize) -> Result<Vec<u8>, CodecError> {
    let mut out: Vec<u8> = Vec::with_capacity(expected_len);
    let mut pos = 0;
    while pos < bytes.len() {
        let run = get_varint(bytes, &mut pos)?;
        if run == 0 {
            return Err(CodecError::ZeroRun);
        }
        let t = *bytes.get(pos).ok_or(CodecError::Truncated)?;
        pos += 1;
        if run > (expected_len - out.len()) as u64 {
            return Err(CodecError::LengthMismatch);
        }
        out.resize(out.len() + run as usize, t);
    }
    if out.len() != expected_len {
        return Err(CodecError::LengthMismatch);
    }
    Ok(out)
}

// ---------------------------------------------------------------- delta

/// A delta as a list of (cell index, new owner), strictly ascending by index.
pub type Delta = Vec<(u32, u16)>;

/// Cells whose owner differs between `old` and `new`. Slices must have equal length.
pub fn diff(old: &[u16], new: &[u16]) -> Delta {
    debug_assert_eq!(old.len(), new.len());
    let mut d = Vec::new();
    for (i, (a, b)) in old.iter().zip(new.iter()).enumerate() {
        if a != b {
            d.push((i as u32, *b));
        }
    }
    d
}

/// `pairs` must be strictly ascending by index. Not checked here; `decode_delta` checks.
pub fn encode_delta(pairs: &[(u32, u16)]) -> Vec<u8> {
    let mut out = Vec::with_capacity(pairs.len() * 3 + 2);
    put_varint(&mut out, pairs.len() as u64);
    let mut prev: u32 = 0;
    for (k, &(idx, owner)) in pairs.iter().enumerate() {
        let gap = if k == 0 { idx } else { idx - prev };
        put_varint(&mut out, gap as u64);
        put_varint(&mut out, owner as u64);
        prev = idx;
    }
    out
}

pub fn decode_delta(bytes: &[u8]) -> Result<Delta, CodecError> {
    let mut pos = 0;
    let count = get_varint(bytes, &mut pos)?;
    // Every pair takes at least 2 bytes, so this bounds the allocation by the input size.
    if count > (bytes.len() / 2) as u64 {
        return Err(CodecError::Truncated);
    }
    let mut out: Delta = Vec::with_capacity(count as usize);
    let mut prev: u64 = 0;
    for k in 0..count {
        let gap = get_varint(bytes, &mut pos)?;
        let owner = get_owner(bytes, &mut pos)?;
        if k > 0 && gap == 0 {
            return Err(CodecError::NotAscending);
        }
        let idx = prev.checked_add(gap).ok_or(CodecError::IndexOutOfRange)?;
        let idx32 = u32::try_from(idx).map_err(|_| CodecError::IndexOutOfRange)?;
        out.push((idx32, owner));
        prev = idx;
    }
    if pos != bytes.len() {
        return Err(CodecError::TrailingBytes);
    }
    Ok(out)
}

/// Decode `bytes` and write the new owners into `owners`. If this returns an error,
/// `owners` is unchanged (the whole delta is validated first).
pub fn apply_delta(owners: &mut [u16], bytes: &[u8]) -> Result<(), CodecError> {
    let pairs = decode_delta(bytes)?;
    if let Some(&(last, _)) = pairs.last() {
        if last as usize >= owners.len() {
            return Err(CodecError::IndexOutOfRange);
        }
    }
    for (idx, owner) in pairs {
        owners[idx as usize] = owner;
    }
    Ok(())
}

/// Combine two deltas applied one after the other (`a` first, then `b`) into one.
/// Where both touch the same cell, `b` wins. The result may contain cells whose final
/// owner equals the original owner (a then b undoing it). That is harmless.
pub fn merge_deltas(a: &[(u32, u16)], b: &[(u32, u16)]) -> Delta {
    let mut out = Vec::with_capacity(a.len() + b.len());
    let (mut i, mut j) = (0, 0);
    while i < a.len() && j < b.len() {
        if a[i].0 < b[j].0 {
            out.push(a[i]);
            i += 1;
        } else if a[i].0 > b[j].0 {
            out.push(b[j]);
            j += 1;
        } else {
            out.push(b[j]);
            i += 1;
            j += 1;
        }
    }
    out.extend_from_slice(&a[i..]);
    out.extend_from_slice(&b[j..]);
    out
}

// ---------------------------------------------------------------- tests

#[cfg(test)]
mod tests {
    use super::*;

    /// Tiny deterministic generator so tests need no dependencies.
    struct Rng(u64);
    impl Rng {
        fn next(&mut self) -> u64 {
            self.0 ^= self.0 << 13;
            self.0 ^= self.0 >> 7;
            self.0 ^= self.0 << 17;
            self.0
        }
    }

    #[test]
    fn varint_roundtrip() {
        for &v in &[0u64, 1, 127, 128, 300, 16383, 16384, u32::MAX as u64, u64::MAX] {
            let mut b = Vec::new();
            put_varint(&mut b, v);
            let mut pos = 0;
            assert_eq!(get_varint(&b, &mut pos), Ok(v));
            assert_eq!(pos, b.len());
        }
    }

    #[test]
    fn varint_known_bytes() {
        let mut b = Vec::new();
        put_varint(&mut b, 300);
        assert_eq!(b, vec![0xAC, 0x02]);
    }

    #[test]
    fn varint_errors() {
        let mut pos = 0;
        assert_eq!(get_varint(&[0x80], &mut pos), Err(CodecError::Truncated));
        let mut pos = 0;
        assert_eq!(get_varint(&[], &mut pos), Err(CodecError::Truncated));
        let mut pos = 0;
        assert_eq!(get_varint(&[0x80; 11], &mut pos), Err(CodecError::VarintTooLong));
        // 10th byte carrying more than 1 bit overflows u64.
        let mut over = vec![0xFF; 9];
        over.push(0x02);
        let mut pos = 0;
        assert_eq!(get_varint(&over, &mut pos), Err(CodecError::VarintTooLong));
    }

    #[test]
    fn owners_rle_roundtrip_and_compression() {
        let mut v = vec![0u16; 1000];
        v.extend(vec![7u16; 500]);
        v.extend(vec![65535u16; 3]);
        v.push(0);
        let enc = encode_owners_rle(&v);
        assert!(enc.len() < 20, "should compress, got {}", enc.len());
        assert_eq!(decode_owners_rle(&enc, v.len()), Ok(v));
    }

    #[test]
    fn owners_rle_random_roundtrip() {
        let mut r = Rng(0x1234_5678_9ABC_DEF1);
        for _ in 0..50 {
            let n = (r.next() % 400) as usize;
            let v: Vec<u16> = (0..n).map(|_| (r.next() % 4) as u16).collect();
            let enc = encode_owners_rle(&v);
            assert_eq!(decode_owners_rle(&enc, n), Ok(v));
        }
    }

    #[test]
    fn owners_rle_empty() {
        assert_eq!(encode_owners_rle(&[]), Vec::<u8>::new());
        assert_eq!(decode_owners_rle(&[], 0), Ok(vec![]));
        assert_eq!(decode_owners_rle(&[], 5), Err(CodecError::LengthMismatch));
    }

    #[test]
    fn owners_rle_errors() {
        // run too long for expected length
        let enc = encode_owners_rle(&[1, 1, 1]);
        assert_eq!(decode_owners_rle(&enc, 2), Err(CodecError::LengthMismatch));
        // too short
        assert_eq!(decode_owners_rle(&enc, 4), Err(CodecError::LengthMismatch));
        // zero run
        assert_eq!(decode_owners_rle(&[0, 1], 1), Err(CodecError::ZeroRun));
        // owner does not fit u16 (65536 = 0x80 0x80 0x04)
        assert_eq!(decode_owners_rle(&[1, 0x80, 0x80, 0x04], 1), Err(CodecError::OwnerTooLarge));
        // truncated: run but no owner
        assert_eq!(decode_owners_rle(&[1], 1), Err(CodecError::Truncated));
        // hostile huge run must fail fast, not allocate
        let mut huge = Vec::new();
        put_varint(&mut huge, u64::MAX);
        put_varint(&mut huge, 1);
        assert_eq!(decode_owners_rle(&huge, 10), Err(CodecError::LengthMismatch));
    }

    #[test]
    fn terrain_rle_roundtrip_and_errors() {
        let t: Vec<u8> = [vec![0u8; 100], vec![4u8; 7], vec![1u8; 1], vec![2u8; 300]].concat();
        let enc = encode_terrain_rle(&t);
        assert_eq!(decode_terrain_rle(&enc, t.len()), Ok(t.clone()));
        assert_eq!(decode_terrain_rle(&enc, t.len() - 1), Err(CodecError::LengthMismatch));
        assert_eq!(decode_terrain_rle(&[3], 3), Err(CodecError::Truncated));
        assert_eq!(decode_terrain_rle(&[0, 1], 1), Err(CodecError::ZeroRun));
    }

    #[test]
    fn delta_roundtrip() {
        let d: Delta = vec![(0, 5), (1, 0), (300, 65535), (70_000, 2)];
        let enc = encode_delta(&d);
        assert_eq!(decode_delta(&enc), Ok(d));
    }

    #[test]
    fn delta_empty_is_one_byte() {
        let enc = encode_delta(&[]);
        assert_eq!(enc, vec![0]);
        assert_eq!(decode_delta(&enc), Ok(vec![]));
    }

    #[test]
    fn delta_first_index_zero_is_ok_but_second_gap_zero_is_not() {
        // count=2, (gap 0, owner 1), (gap 0, owner 2): second gap 0 means same index
        assert_eq!(decode_delta(&[2, 0, 1, 0, 2]), Err(CodecError::NotAscending));
        assert_eq!(decode_delta(&[1, 0, 1]), Ok(vec![(0, 1)]));
    }

    #[test]
    fn delta_errors() {
        // trailing byte
        assert_eq!(decode_delta(&[1, 3, 1, 9]), Err(CodecError::TrailingBytes));
        // count says 5 but input is tiny
        assert_eq!(decode_delta(&[5, 1, 1]), Err(CodecError::Truncated));
        // truncated pair
        assert_eq!(decode_delta(&[1, 3]), Err(CodecError::Truncated));
        // owner too large
        assert_eq!(decode_delta(&[1, 3, 0x80, 0x80, 0x04]), Err(CodecError::OwnerTooLarge));
        // index overflows u32: gap = 2^32
        let mut b = vec![1];
        put_varint(&mut b, 1u64 << 32);
        put_varint(&mut b, 1);
        assert_eq!(decode_delta(&b), Err(CodecError::IndexOutOfRange));
        // empty input
        assert_eq!(decode_delta(&[]), Err(CodecError::Truncated));
    }

    #[test]
    fn apply_delta_checks_bounds_and_is_atomic() {
        let mut owners = vec![0u16; 10];
        let enc = encode_delta(&[(2, 1), (50, 2)]);
        assert_eq!(apply_delta(&mut owners, &enc), Err(CodecError::IndexOutOfRange));
        assert_eq!(owners, vec![0u16; 10], "must be unchanged after an error");
        let ok = encode_delta(&[(2, 1), (9, 2)]);
        assert_eq!(apply_delta(&mut owners, &ok), Ok(()));
        assert_eq!(owners[2], 1);
        assert_eq!(owners[9], 2);
    }

    #[test]
    fn diff_then_apply_reproduces_new() {
        let mut r = Rng(42);
        for _ in 0..30 {
            let n = 1 + (r.next() % 500) as usize;
            let old: Vec<u16> = (0..n).map(|_| (r.next() % 3) as u16).collect();
            let new: Vec<u16> = (0..n).map(|_| (r.next() % 3) as u16).collect();
            let enc = encode_delta(&diff(&old, &new));
            let mut got = old.clone();
            apply_delta(&mut got, &enc).unwrap();
            assert_eq!(got, new);
        }
    }

    #[test]
    fn merge_equals_sequential_apply() {
        let mut r = Rng(7);
        for _ in 0..40 {
            let n = 1 + (r.next() % 300) as usize;
            let s0: Vec<u16> = (0..n).map(|_| (r.next() % 4) as u16).collect();
            let s1: Vec<u16> = (0..n).map(|_| (r.next() % 4) as u16).collect();
            let s2: Vec<u16> = (0..n).map(|_| (r.next() % 4) as u16).collect();
            let a = diff(&s0, &s1);
            let b = diff(&s1, &s2);
            let m = merge_deltas(&a, &b);
            // ascending and unique
            assert!(m.windows(2).all(|w| w[0].0 < w[1].0));
            let mut got = s0.clone();
            for (i, o) in m {
                got[i as usize] = o;
            }
            assert_eq!(got, s2);
        }
    }

    #[test]
    fn delta_size_estimate_matches_design_doc() {
        // DESIGN.md assumes about 3 to 4 bytes per changed cell. Sparse changes in a 512x512 grid.
        let mut pairs = Vec::new();
        for k in 0..2000u32 {
            pairs.push((k * 130, 3u16));
        }
        let enc = encode_delta(&pairs);
        let per = enc.len() as f64 / pairs.len() as f64;
        assert!(per >= 2.0 && per <= 4.0, "bytes per change = {per}");
    }
}
