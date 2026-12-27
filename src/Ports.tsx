import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";

type Listener = {
  port: number; address: string; pid: number; name: string | null;
  project: string | null; stamp: string | null; stop: boolean; restart: boolean;
};
type Action = "list" | "stop" | "restart";

function command(action: Action, row?: Listener) {
  return invoke<string>("port_command", {
    action, pid: row?.pid ?? 0, port: row?.port ?? 0, stamp: row?.stamp ?? "",
  });
}

export default function Ports() {
  const [rows, setRows] = useState<Listener[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{ action: "stop" | "restart"; row: Listener }>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    if (!isTauri()) { setBusy(false); return; }
    async function load() {
      try {
        const listeners: Listener[] = JSON.parse(await command("list"));
        if (active) setRows(listeners);
      } catch (e) { if (active) setError(String(e)); }
      finally { if (active) setBusy(false); }
    }
    void load();
    return () => { active = false; };
  }, [revision]);

  function refresh() {
    setPending(undefined);
    setBusy(true);
    setRevision(value => value + 1);
  }

  async function confirmAction() {
    if (!pending) return;
    setBusy(true);
    setError("");
    try { await command(pending.action, pending.row); }
    catch (e) { setError(String(e)); }
    finally { refresh(); }
  }

  if (!isTauri()) return <p>Open PortRambling on Windows to inspect local listeners.</p>;
  return <section className="listeners">
    <div className="section-heading"><h2>TCP listeners</h2>
      <button disabled={busy} onClick={() => { setError(""); refresh(); }}>Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {pending && <div className="port-confirm" role="group" aria-label="Confirm process action">
      <p>{pending.action === "stop" ? "Stop" : "Restart"} {pending.row.name} (PID {pending.row.pid})?
        This closes every listener owned by the process.
        {pending.action === "restart" && " The script will start from its project directory."}</p>
      <button disabled={busy} onClick={() => void confirmAction()}>Confirm</button>
      <button disabled={busy} onClick={() => setPending(undefined)}>Cancel</button>
    </div>}
    {busy && <p role="status">Reading local processes…</p>}
    {!busy && !error && !rows.length && <p>No listening TCP sockets found.</p>}
    {!!rows.length && <table><thead><tr><th>Local address</th><th>Port</th><th>Process / PID</th><th>Project</th><th>Actions</th></tr></thead>
      <tbody>{rows.map(row => <tr key={[row.address,row.port,row.pid].join("/")}>
        <td>{row.address}</td><td>{row.port}</td><td>{row.name ?? "Unknown"} / {row.pid}</td><td>{row.project ?? "—"}</td>
        <td>{row.stop ? <><button disabled={busy} onClick={() => setPending({action:"stop",row})}>Stop</button>
          {row.restart && <button disabled={busy} onClick={() => setPending({action:"restart",row})}>Restart</button>}</> : "View only"}</td>
      </tr>)}</tbody></table>}
  </section>;
}
