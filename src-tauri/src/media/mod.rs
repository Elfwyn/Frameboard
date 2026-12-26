//! Native playback and shared access to bundled media tools.

pub(crate) mod audio;
pub(crate) mod video;

/// Returns a silent command for `program`, preferring the bundled executable.
pub(crate) fn media_command(program: &str) -> std::process::Command {
    let local = std::env::current_exe().ok().and_then(|exe| {
        let path = exe
            .parent()?
            .join("tools")
            .join(format!("{program}{}", std::env::consts::EXE_SUFFIX));
        path.is_file().then_some(path)
    });
    let command = std::process::Command::new(local.unwrap_or_else(|| program.into()));
    #[cfg(windows)]
    let command = {
        use std::os::windows::process::CommandExt;
        let mut command = command;
        // A console window on every single frame step would steal focus from the scrubber.
        command.creation_flags(0x08000000);
        command
    };
    command
}
