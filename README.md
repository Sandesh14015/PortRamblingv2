# PortRambling

PortRambling is a desktop port management app inspired by [PortPal](https://github.com/wisher567/Portpal). The Windows Ports view lists local TCP listeners, their processes, and recognized Node projects. The Dashboard and Ports views refresh automatically after each scan, with a manual refresh button and search by port, address, process, PID, or project. Stop is available for Node, Python, Deno, and Bun processes owned by the current user in the same session. Restart supports direct Node launches with one absolute script argument and starts the script in its project directory.

## Run locally

Install Node.js 18+, Rust, and the [Tauri prerequisites for your operating system](https://v2.tauri.app/start/prerequisites/). Then run:

```sh
npm install
npm run tauri dev
```

`npm run build` checks and builds the frontend. The interface can also be previewed in a browser with `npm run dev`; window controls only operate inside Tauri.

On Windows, use a 64-bit Rust and C/C++ toolchain. A 32-bit MinGW installation cannot build the native app for a 64-bit Rust target.

## Progress

- [x] Phase 1: native app shell, frontend, navigation, and build configuration
- [x] Phase 2: local port scanner and process controls
- [x] Phase 3: live dashboard
- [ ] Phase 4: traffic, events, and service grouping
- [ ] Phase 5: interactive port map
- [ ] Phase 6: packaging and cross-platform verification

The project uses its own name and code. PortPal is licensed under the MIT License; see its [license](https://github.com/wisher567/Portpal/blob/main/LICENSE).
