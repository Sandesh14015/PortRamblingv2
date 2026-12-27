#[tauri::command]
pub async fn port_command(
    action: String,
    pid: u32,
    port: u16,
    stamp: String,
) -> Result<String, String> {
    if !cfg!(windows) {
        return Err("Port discovery currently requires Windows.".into());
    }
    if !matches!(action.as_str(), "list" | "stop" | "restart") {
        return Err("Unknown port action".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = std::process::Command::new("powershell.exe");
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000);
        }
        let output = cmd
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                include_str!("ports.ps1"),
            ])
            .env("PR_ACTION", action)
            .env("PR_PID", pid.to_string())
            .env("PR_PORT", port.to_string())
            .env("PR_STAMP", stamp)
            .output()
            .map_err(|e| e.to_string())?;
        if output.status.success() {
            Ok(String::from_utf8_lossy(&output.stdout).trim().into())
        } else {
            Err(String::from_utf8_lossy(&output.stderr)
                .lines()
                .next()
                .unwrap_or("Port command failed")
                .into())
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(all(test, windows))]
mod tests {
    use super::*;

    #[test]
    fn desktop_command_finds_a_local_listener() {
        let listener = std::net::TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let port = listener.local_addr().unwrap().port();
        let json = tauri::async_runtime::block_on(port_command("list".into(), 0, 0, String::new()))
            .unwrap();
        assert!(json.starts_with('['));
        assert!(json.contains(&format!(r#""port":{port},"pid":{}"#, std::process::id())));
    }
}
