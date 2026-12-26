//! Shot validation, report data and shared clip export interfaces.

mod encode;
mod report;
#[cfg(test)]
mod tests;
mod timing;

use crate::media::video::sources::Source;
pub(crate) use report::{directory, write_shots};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
pub(crate) use timing::Index;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shot {
    title: String,
    start_us: i64,
    duration_us: i64,
    transition: String,
    head_us: i64,
    tail_us: i64,
    clips: Vec<Clip>,
}

#[derive(Deserialize)]
struct Clip {
    role: String,
    source: Source,
}

#[derive(Default, Serialize)]
pub struct Report {
    pub(crate) folder: PathBuf,
    pub(crate) written: usize,
    pub(crate) missing: usize,
    pub(crate) failed: usize,
    pub(crate) short: usize,
    pub(crate) cancelled: bool,
}

/// Returns the display message for I/O error `e`.
fn io(e: std::io::Error) -> String {
    e.to_string()
}

/// Returns whether `shots` have supported durations and handle lengths.
pub(crate) fn valid_shots(shots: &[Shot]) -> bool {
    !shots.iter().any(|s| {
        !(1..=86_400_000_000).contains(&s.duration_us)
            || !(0..=86_400_000_000).contains(&s.head_us)
            || !(0..=s.duration_us).contains(&s.tail_us)
    })
}
