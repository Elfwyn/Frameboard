//! Clip export tests with synthetic timestamp data and FFmpeg fixtures.

use super::{directory, encode::render, write_shots, Clip, Index, Shot, Source};
use crate::media::video::Video;
use std::{fs, process::Command};

/// Returns a test shot referencing `frame` at timestamp `at` in microseconds.
fn scene(frame: usize, at: i64) -> Shot {
    Shot {
        title: "Train / Station".into(),
        start_us: 0,
        duration_us: 600_000,
        head_us: 200_000,
        tail_us: 400_000,
        transition: "Überblendung".into(),
        clips: vec![Clip {
            role: "main".into(),
            source: Source {
                file: "train.mkv".into(),
                relative: None,
                frame,
                time_us: at,
                offset_us: 0,
                bytes: 0,
            },
        }],
    }
}

/// Checks sorting and truncated handles at file boundaries. Returns unit.
#[test]
fn presentation_order_and_short_handles() {
    let raw = concat!(
        "packet|pts_time=1.500|flags=K__\n",
        "packet|pts_time=1.400|flags=___\n",
        "packet|pts_time=1.600|flags=__D\n",
        "packet|pts_time=1.750|flags=___\n",
        "format|format_name=mpegts|start_time=1.400",
    );
    let idx = Index::parse("test".into(), raw).unwrap();
    let s = scene(2, 100_000);
    let r = idx.range(&s.clips[0].source, &s).unwrap();
    assert_eq!((r.start, r.end, r.frames, r.mark), (0, 600_000, 3, 1));
    assert!(r.short_head && r.short_body);
    let mut split = scene(1, 0);
    split.clips[0].source.offset_us = 360_000;
    let r = idx.range(&split.clips[0].source, &split).unwrap();
    assert_eq!((r.frame, r.start + r.in_time), (3, 350_000));
    assert!(idx.range(&scene(3, 100_000).clips[0].source, &s).is_err());
}

/// Checks variable frame timing against a shifted stream origin. Returns unit.
#[test]
fn nonzero_stream_offset_with_variable_timestamps() {
    let tmp = tempfile::tempdir().unwrap();
    let src = tmp.path().join("stream.ts");
    assert!(Command::new("ffmpeg")
        .args([
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "testsrc2=size=160x90:rate=24000/1001:duration=5",
            "-vf",
            "select=not(eq(mod(n\\,5)\\,3))",
            "-fps_mode",
            "vfr",
            "-c:v",
            "libx264",
            "-g",
            "12",
            "-f",
            "mpegts"
        ])
        .arg(&src)
        .status()
        .unwrap()
        .success());
    let raw = Video::default().clip_index(&src, || true).unwrap();
    let idx = Index::parse(src, &raw).unwrap();
    assert!(idx.transport && idx.offset > 0);
    let s = scene(59, idx.pts[58]);
    let range = idx.range(&s.clips[0].source, &s).unwrap();
    let output = tmp.path().join("clip.mov");
    render(&idx, &range, &output, &|| true).unwrap();
    assert!(range.in_time >= 200_000);
    assert!(output.exists());
    let cancelled = tmp.path().join("cancelled.mov");
    assert!(render(&idx, &range, &cancelled, &|| false).is_err());
    assert!(!cancelled.exists());
}

/// Checks exported ProRes frame counts and handle timing. Returns unit.
#[test]
fn export_prores_with_handles() {
    for audio in [false, true] {
        let tmp = tempfile::tempdir().unwrap();
        let src = tmp.path().join("train.mkv");
        let mut make = Command::new("ffmpeg");
        make.args([
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "testsrc2=size=160x90:rate=25:duration=3",
        ]);
        if audio {
            make.args([
                "-f",
                "lavfi",
                "-i",
                "sine=frequency=440:duration=3",
                "-c:a",
                "pcm_s16le",
            ]);
        }
        assert!(make
            .args(["-c:v", "libx264", "-g", "50"])
            .arg(&src)
            .status()
            .unwrap()
            .success());
        let s = scene(26, 1_000_000);
        let mut other = scene(1, 0);
        other.clips.clear();
        let out = directory(tmp.path(), "Test").unwrap();
        assert_ne!(out, directory(tmp.path(), "Test").unwrap());
        let result = write_shots(
            out.clone(),
            &[other, s, scene(26, 1_111_111)],
            |_| {
                let raw = Video::default().clip_index(&src, || true)?;
                Index::parse(src.clone(), &raw)
            },
            || true,
            |_, _| {},
        )
        .unwrap();
        let csv = fs::read_to_string(out.join("Schnittliste.csv")).unwrap();
        assert_eq!(
            (result.written, result.missing, result.failed, result.short),
            (1, 1, 1, 0),
            "{csv}"
        );
        assert!(csv.lines().all(|l| l.split(';').count() == 20));
        assert!(csv.contains(";0.200000;0.800000;5;0.800000;2.000000;0.200000;0.400000;ok"));
        let mov = out.join("0002 - Train _ Station/0002_01_main.mov");
        let probe = Command::new("ffprobe")
            .args([
                "-v",
                "error",
                "-show_entries",
                "stream=codec_name,nb_frames,duration",
                "-of",
                "compact",
            ])
            .arg(mov)
            .output()
            .unwrap();
        let info = String::from_utf8_lossy(&probe.stdout);
        assert!(
            info.contains("prores")
                && info.contains("nb_frames=30")
                && info.contains("duration=1.200000"),
            "{info}"
        );
        assert_eq!(info.contains("pcm_s24le"), audio);
    }
}
