import Ports from "./Ports";
import { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

type Page = "Dashboard" | "Ports" | "Traffic" | "Map" | "Services" | "Logs" | "Settings";

const pages: { label: Page; icon: string }[] = [
  { label: "Dashboard", icon: "▦" },
  { label: "Ports", icon: "◉" },
  { label: "Traffic", icon: "⌁" },
  { label: "Map", icon: "◇" },
  { label: "Services", icon: "▤" },
  { label: "Logs", icon: "≡" },
  { label: "Settings", icon: "⚙" },
];

const desktop = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export default function App() {
  const [page, setPage] = useState<Page>("Dashboard");

  async function windowAction(action: "minimize" | "toggleMaximize" | "close") {
    if (!desktop) return;
    const appWindow = getCurrentWindow();
    await appWindow[action]();
  }

  return (
    <div className="app-shell">
      <header className="titlebar" data-tauri-drag-region>
        <div className="brand" data-tauri-drag-region>
          <span className="brand-mark">⌘</span>
          <span>PortRambling</span>
          <span className="version">v0.1</span>
        </div>
        <div className="window-controls">
          <button aria-label="Minimize" onClick={() => void windowAction("minimize")}>−</button>
          <button aria-label="Maximize" onClick={() => void windowAction("toggleMaximize")}>□</button>
          <button aria-label="Close" className="close" onClick={() => void windowAction("close")}>×</button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-label">WORKSPACE</div>
          <nav aria-label="Main navigation">
            {pages.map(({ label, icon }) => (
              <button
                key={label}
                className={`nav-item ${page === label ? "active" : ""}`}
                onClick={() => setPage(label)}
                aria-current={page === label ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true">{icon}</span>
                {label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="status-dot" />
            Desktop shell ready
          </div>
        </aside>

        <main className="content">
          <div className="eyebrow">PORT MANAGEMENT / {page.toUpperCase()}</div>
          <div className="page-heading">
            <div>
              <h1>{page}</h1>
              <p>{page === "Dashboard" ? "Your local development command center." : `${page} workspace`}</p>
            </div>

          </div>

          {page === "Ports" ? <Ports /> : page === "Dashboard" ? <section className="welcome-panel"><div className="panel-content"><h2>Local port activity</h2><p>Inspect listening TCP ports and manage development processes.</p><button className="port-link" onClick={() => setPage("Ports")}>Open ports</button></div></section> : <p>This view is planned for a later phase.</p>}
        </main>
      </div>
    </div>
  );
}
