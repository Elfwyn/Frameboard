"""Build the isolated desktop fixture and create its private display."""

import os
import secrets
import struct
import subprocess as sp
import tempfile
import time
from pathlib import Path


def instrument():
    """Add consent and selection controls to the isolated test build.

    :returns: None.
    """
    p = Path("src-tauri/src/media/video/mod.rs")
    s = p.read_text()
    s += """
    /// Consumes the next test step for `video` and returns the command or an empty string.
    #[tauri::command]
    pub fn test_command(video: tauri::State<'_,Video>) -> String {
        let path=crate::workspace::folder().join("step");
        let Ok(step)=std::fs::read_to_string(&path) else {return String::new();};
        std::fs::remove_file(path).unwrap();
        if step=="share" {
            let file=crate::workspace::folder().join("film.mkv");
            video.select("fixture".into(),file.clone());
            return format!("share:{}",file.metadata().unwrap().len());
        }
        step
    }
    """
    p.write_text(s)
    p = Path("src-tauri/src/app/mod.rs")
    p.write_text(
        p.read_text().replace(
            "            video::pick_video,",
            "            video::pick_video,\n            video::test_command,",
        )
    )
    p = Path("src/api/localApi.ts")
    p.write_text(
        "import { inspect } from '@/media/video/decode'\n"
        + p.read_text().replace(
            "  provide(control,",
            """  /**
   * Apply the next isolated test instruction.
   * @returns A promise that resolves after scheduling another poll.
   */
  async function pollFixture() {
        try {
          const command=await invoke<string>('test_command')
          if(command==='read' || command==='write' || command==='off') await change(command==='off'?'':command)
          if(command==='protect') invalidate()
          if(command.startsWith('share:')) {
            const fixture = {token:'fixture', file:'film.mkv', bytes:Number(command.slice(6)),relative:'Test/film.mkv'}
            await shareVideo(fixture,await inspect('fixture'))
            await invoke('close_video',{token:'fixture'})
          }
        } finally {setTimeout(pollFixture,100)}
      }
      setTimeout(pollFixture,900)
      provide(control,""",
        )
    )


def build(root, tree):
    """Compile the instrumented desktop bundle.

    :param root: Temporary checkout.
    :param tree: Trusted Git tree to archive.
    :returns: None.
    """
    with tempfile.TemporaryFile() as archive:
        sp.run(["git", "archive", tree], stdout=archive, check=True)
        archive.seek(0)
        sp.run(["tar", "-x", "-C", root], stdin=archive, check=True)
    os.chdir(root)
    instrument()
    sp.run(["npm", "ci", "--prefer-offline", "--no-fund", "--no-audit"], check=True)
    sp.run(["npm", "run", "build"], check=True)
    sp.run(
        [
            "cargo",
            "build",
            "--locked",
            "--manifest-path",
            "src-tauri/Cargo.toml",
            "--features",
            "tauri/custom-protocol",
        ],
        check=True,
        env={**os.environ, "CARGO_TARGET_DIR": str(root / "src-tauri/target")},
    )


def private_display(root):
    """Start an authenticated private X server.

    :param root: Directory for credentials.
    :returns: Display process.
    """
    number = str(200 + secrets.randbelow(30000))

    def field(data):
        """Encode one Xauthority field.

        :param data: Field contents.
        :returns: Length-prefixed bytes.
        """
        return struct.pack(">H", len(data)) + data

    auth = root / "xauth"
    auth.write_bytes(
        b"\xff\xff" + b"".join(map(field, [b"", number.encode(), b"MIT-MAGIC-COOKIE-1", os.urandom(16)]))
    )
    os.environ.update(DISPLAY=":" + number, XAUTHORITY=str(auth))
    display = sp.Popen(
        [
            "Xvfb",
            ":" + number,
            "-auth",
            str(auth),
            "-nolisten",
            "tcp",
            "-extension",
            "XTEST",
            "-screen",
            "0",
            "1450x970x24",
        ]
    )
    time.sleep(0.6)
    if display.poll() is not None:
        raise RuntimeError("Private display failed")
    return display
