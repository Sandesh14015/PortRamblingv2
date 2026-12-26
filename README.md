# PortRambling

PortRambling is a desktop port management app inspired by [PortPal](https://github.com/wisher567/Portpal). This repository currently contains the phase-one foundation: a Tauri 2 native window and a React/TypeScript interface.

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
- [ ] Phase 2: local port scanner and process controls
- [ ] Phase 3: live dashboard
- [ ] Phase 4: traffic, events, and service grouping
- [ ] Phase 5: interactive port map
- [ ] Phase 6: packaging and cross-platform verification

The project uses its own name and code. PortPal is licensed under the MIT License; see its [license](https://github.com/wisher567/Portpal/blob/main/LICENSE).
