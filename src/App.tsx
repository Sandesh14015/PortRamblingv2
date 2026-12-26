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
            <span className="phase-badge">PHASE 1 · FOUNDATION</span>
          </div>

          <section className="welcome-panel" aria-labelledby="welcome-title">
            <div className="panel-glow" />
            <div className="panel-content">
              <span className="panel-kicker">PORT RAMBLING</span>
              <h2 id="welcome-title">The workspace is ready.</h2>
              <p>
                The native app and interface are in place. Live port discovery and process
                controls arrive in phase two.
              </p>
              <div className="milestones">
                <span><b>✓</b> Desktop shell</span>
                <span><b>✓</b> Navigation</span>
                <span><b className="pending">○</b> Live port scan</span>
              </div>
            </div>
            <div className="orbit" aria-hidden="true"><i /><i /><i /></div>
          </section>

          <div className="section-heading">
            <h2>Overview</h2>
            <span>Live metrics begin in phase two</span>
          </div>
          <div className="metric-grid">
            <Metric label="Listening ports" icon="◉" />
            <Metric label="Active connections" icon="⌁" />
            <Metric label="Detected services" icon="▤" />
          </div>

          <section className="empty-panel">
            <span className="empty-icon">◎</span>
            <h3>No port data yet</h3>
            <p>The next phase connects this dashboard to the local port scanner.</p>
          </section>
        </main>
      </div>
    </div>
  );
}

function Metric({ label, icon }: { label: string; icon: string }) {
  return (
    <div className="metric">
      <span className="metric-icon" aria-hidden="true">{icon}</span>
      <span className="metric-value">—</span>
      <span className="metric-label">{label}</span>
    </div>
  );
}
