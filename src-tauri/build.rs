/// Prepares the embedded LAN editor and runs the Tauri build. Returns unit.
fn main() {
    std::fs::create_dir_all("../dist-editor").unwrap();
    println!("cargo:rerun-if-changed=../dist-editor");
    tauri_build::build()
}
