//! Per-shot rendering, output paths and edit list reporting.

use super::{
    encode::render,
    io,
    timing::{sec, Index, Range},
    Report, Shot,
};
use crate::media::video::sources::{self, Source};
use std::{
    collections::HashMap,
    fs,
    io::Write,
    path::{Path, PathBuf},
};

/// Returns a safe directory label derived from `value`.
fn label(value: &str) -> String {
    value
        .chars()
        .take(56)
        .map(|c| {
            if c.is_alphanumeric() || " -_".contains(c) {
                c
            } else {
                '_'
            }
        })
        .collect::<String>()
        .trim()
        .to_owned()
}

/// Creates and returns a unique child of `root` based on `title`, or a file system error.
pub(crate) fn directory(root: &Path, title: &str) -> Result<PathBuf, String> {
    let name = format!("Frameboard - {}", label(title))
        .trim_end_matches([' ', '-'])
        .to_owned();
    for n in 1..=9999 {
        let path = root.join(if n == 1 {
            name.clone()
        } else {
            format!("{name} ({n})")
        });
        match fs::create_dir(&path) {
            Ok(()) => return Ok(path),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(io(e)),
        }
    }
    Err("ERR:badFile".into())
}

/// Returns `value` quoted for CSV with spreadsheet formulas neutralized.
fn cell(value: &str) -> String {
    let safe = value.replace(['\n', '\r'], " ").replace('"', "\"\"");
    let prefix = if safe.trim_start().starts_with(['=', '+', '-', '@']) {
        "'"
    } else {
        ""
    };
    format!("\"{prefix}{safe}\"")
}

/// Exports `shots` under `root` using `resolve` for sources and `progress` for counts.
/// Returns a report including cancellation when `active` becomes false, or an I/O error.
pub(crate) fn write_shots(
    root: PathBuf,
    shots: &[Shot],
    resolve: impl Fn(&Source) -> Result<Index, String>,
    active: impl Fn() -> bool,
    progress: impl Fn(usize, usize),
) -> Result<Report, String> {
    let mut report = Report {
        folder: root.clone(),
        ..Report::default()
    };
    let mut csv = fs::File::create_new(root.join("Schnittliste.csv")).map_err(io)?;
    writeln!(
        csv,
        concat!(
            "Scene;Title;TimelineStart_s;Duration_s;Transition;",
            "HeadRequested_s;TailRequested_s;Role;Source;SourceFrame_1based;",
            "SourceMark_s;File;ClipIn_s;ClipOut_s;InFrame_0based;",
            "SourceStart_s;SourceEnd_s;Head_s;Tail_s;Status",
        )
    )
    .map_err(io)?;
    let mut indices = HashMap::new();
    let mut current = 0;
    let total = shots.iter().map(|s| s.clips.len()).sum();
    for (i, s) in shots.iter().enumerate() {
        if !active() {
            break;
        }
        let num = format!("{:04}", i + 1);
        let folder = format!("{num} - {}", label(&s.title))
            .trim_end_matches([' ', '-'])
            .to_owned();
        let dir = root.join(&folder);
        fs::create_dir(&dir).map_err(io)?;
        let base = format!(
            "{num};{};{};{};{};{};{}",
            cell(&s.title),
            sec(s.start_us),
            sec(s.duration_us),
            cell(&s.transition),
            sec(s.head_us),
            sec(s.tail_us)
        );
        if s.clips.is_empty() {
            report.missing += 1;
            writeln!(csv, "{base}{}no_video_source", ";".repeat(13)).map_err(io)?;
        }
        for (j, clip) in s.clips.iter().enumerate() {
            if !active() {
                break;
            }
            current += 1;
            progress(current, total);
            let source = &clip.source;
            let file = format!("{num}_{:02}_{}.mov", j + 1, label(&clip.role));
            let id = sources::key(&source.file, source.bytes, source.relative.as_deref());
            let result = (|| -> Result<Range, String> {
                let index = indices
                    .entry(id)
                    .or_insert_with(|| resolve(source))
                    .as_ref()
                    .map_err(Clone::clone)?;
                let range = index.range(source, s)?;
                render(index, &range, &dir.join(&file), &active)?;
                Ok(range)
            })();
            let (frame, at) = result
                .as_ref()
                .map(|r| (r.frame, r.start + r.in_time))
                .unwrap_or((source.frame, source.time_us));
            let prefix = format!(
                "{base};{};{};{};{}",
                cell(&clip.role),
                cell(source.relative.as_deref().unwrap_or(&source.file)),
                frame,
                sec(at)
            );
            match result {
                Ok(r) => {
                    report.written += 1;
                    let head = at - r.start;
                    let tail = r.end - at - s.duration_us;
                    let mut status = vec![];
                    if r.short_head {
                        status.push("short_head")
                    }
                    if r.short_body {
                        status.push("short_source")
                    } else if r.short_tail {
                        status.push("short_tail")
                    }
                    if status.is_empty() {
                        status.push("ok")
                    } else {
                        report.short += 1
                    }
                    writeln!(
                        csv,
                        "{prefix};{};{};{};{};{};{};{};{};{}",
                        cell(&format!("{folder}/{file}")),
                        sec(head),
                        sec(head + s.duration_us.min(r.end - at)),
                        r.mark,
                        sec(r.start),
                        sec(r.end),
                        sec(head),
                        sec(tail.max(0)),
                        status.join("+")
                    )
                    .map_err(io)?;
                }
                Err(e) => {
                    if !active() {
                        break;
                    }
                    report.failed += 1;
                    writeln!(csv, "{prefix}{}{}", ";".repeat(9), cell(&e)).map_err(io)?;
                }
            }
        }
    }
    report.cancelled = !active();
    Ok(report)
}
