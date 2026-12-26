//! Presentation timestamps, frame selection and handle calculation.

use super::{Shot, Source};
use std::path::PathBuf;

pub(crate) struct Index {
    pub(super) path: PathBuf,
    pub(super) pts: Vec<i64>,
    pub(super) offset: i64,
    pub(super) transport: bool,
}

/// Returns seconds in `s` as rounded microseconds, or None for invalid input.
pub(super) fn micros(s: &str) -> Option<i64> {
    let v = s.parse::<f64>().ok()?;
    (v.is_finite() && v.abs() < 1e10).then(|| (v * 1e6).round() as i64)
}

impl Index {
    /// Returns a presentation index for `path` from `raw` FFprobe output or a parsing error.
    /// Keep packet filtering and timestamp normalization in sync with src/media/video/decode.ts.
    pub(crate) fn parse(path: PathBuf, raw: &str) -> Result<Self, String> {
        let format = raw
            .lines()
            .find(|line| line.starts_with("format|"))
            .unwrap_or("");
        let offset = format
            .split('|')
            .find_map(|s| micros(s.strip_prefix("start_time=")?))
            .unwrap_or(0);
        let mut pts = vec![];
        for line in raw
            .lines()
            .filter_map(|s| s.strip_prefix("packet|pts_time="))
        {
            let Some((timestamp, flags)) = line.split_once("|flags=") else {
                continue;
            };
            if flags.split('|').next().unwrap_or("").contains('D') {
                continue;
            }
            let time = micros(timestamp).ok_or("invalid_pts")? - offset;
            if time >= 0 {
                pts.push(time)
            }
        }
        pts.sort_unstable();
        if pts.is_empty() || pts.windows(2).any(|p| p[0] == p[1]) {
            return Err("invalid_index".into());
        }
        Ok(Self {
            path,
            pts,
            offset,
            transport: format.contains("format_name=mpegts"),
        })
    }

    /// Returns frame bounds and available handles for `source` in `shot`, or a mismatch error.
    pub(super) fn range(&self, source: &Source, shot: &Shot) -> Result<Range, String> {
        let mark = source.frame.checked_sub(1).ok_or("invalid_mark")?;
        if self.pts.get(mark) != Some(&source.time_us) {
            return Err("frame_time_mismatch".into());
        }
        // Keep the original frame for identity checks. A split can start
        // inside a variable-duration frame, just like preview playback.
        if !(0..=86_400_000_000).contains(&source.offset_us) {
            return Err("invalid_mark".into());
        }
        let target = source.time_us + source.offset_us;
        let mark = self.pts.partition_point(|&t| t <= target) - 1;
        let at = self.pts[mark];
        let start = at - shot.head_us;
        let end = at + shot.duration_us + shot.tail_us;
        let first = self.pts.partition_point(|&t| t <= start).saturating_sub(1);
        let stop = self.pts.partition_point(|&t| t < end);
        let last = *self.pts.last().unwrap();
        let limit = last + self.pts.iter().rev().nth(1).map(|p| last - p).unwrap_or(1);
        let out = self.pts.get(stop).copied().unwrap_or(limit);
        if target >= limit {
            return Err("short_source".into());
        }
        Ok(Range {
            frame: mark + 1,
            start: self.pts[first],
            end: out,
            in_time: at - self.pts[first],
            frames: stop - first,
            mark: mark - first,
            short_head: self.pts[first] > start,
            short_tail: out < end,
            short_body: out < at + shot.duration_us,
        })
    }
}

#[derive(Debug)]
pub(super) struct Range {
    pub(super) frame: usize,
    pub(super) start: i64,
    pub(super) end: i64,
    pub(super) in_time: i64,
    pub(super) frames: usize,
    pub(super) mark: usize,
    pub(super) short_head: bool,
    pub(super) short_tail: bool,
    pub(super) short_body: bool,
}

/// Returns `us` microseconds as a decimal seconds string for FFmpeg.
pub(super) fn sec(us: i64) -> String {
    format!("{:.6}", us as f64 / 1e6)
}
