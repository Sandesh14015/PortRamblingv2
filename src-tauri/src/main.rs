#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ports;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![ports::port_command])
        .run(tauri::generate_context!())
        .expect("error while running PortRambling");
}
