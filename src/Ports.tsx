import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";

type Listener = {
  port: number;
  address: string;
  pid: number;
  name: string | null;
  project: string | null;
  stamp: string | null;
  stop: boolean;
  restart: boolean;
};

type Action = "stop" | "restart";
type Filter = "all" | "manageable" | "view-only";
const desktop = isTauri();

function command(action: "list" | Action, row?: Listener) {
  return invoke<string>("port_command", {
    action,
    pid: row?.pid ?? 0,
    port: row?.port ?? 0,
    stamp: row?.stamp ?? "",
  });
}

export default function Ports({ dashboard }: { dashboard: boolean }) {
  const [rows, setRows] = useState<Listener[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date>();
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [actionMessage, setActionMessage] = useState<{ text: string; failed: boolean }>();
  const [pending, setPending] = useState<{ action: Action; row: Listener }>();
  const [acting, setActing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (!desktop || pending || acting) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function scan() {
      setScanning(true);
      try {
        const listeners: Listener[] = JSON.parse(await command("list"));
        if (active) {
          setRows(listeners);
          setUpdatedAt(new Date());
          setScanError("");
        }
      } catch (error) {
        if (active) setScanError(String(error));
      } finally {
        if (active) {
          setScanning(false);
          timer = setTimeout(scan, 10_000);
        }
      }
    }

    void scan();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [revision, pending, acting]);

  async function confirmAction() {
    if (!pending || acting) return;
    setActing(true);
    setActionMessage(undefined);
    try {
      await command(pending.action, pending.row);
      const result = pending.action === "stop" ? "Stopped" : "Sent restart request for";
      setActionMessage({ text: `${result} PID ${pending.row.pid}.`, failed: false });
    } catch (error) {
      setActionMessage({ text: String(error), failed: true });
    } finally {
      setPending(undefined);
      setActing(false);
    }
  }

  if (!desktop) return <p>Open PortRambling on Windows to inspect local listeners.</p>;

  const query = search.trim().toLowerCase();
  const visible = rows.filter(row => {
    if (filter === "manageable" && !row.stop) return false;
    if (filter === "view-only" && row.stop) return false;
    return [row.port, row.address, row.name, row.pid, row.project]
      .some(value => value != null && String(value).toLowerCase().includes(query));
  });

  const counts = [
    { label: "TCP listeners", value: rows.length },
    { label: "Identified processes", value: new Set(rows.filter(row => row.name).map(row => row.pid)).size },
    { label: "Manageable processes", value: new Set(rows.filter(row => row.stop).map(row => row.pid)).size },
  ];

  return <section className="listeners" aria-label={dashboard ? "Port dashboard" : "Port inventory"}>
    {dashboard && <dl className="metric-grid port-metrics">
      {counts.map(({ label, value }) => <div className="metric" key={label}>
        <dt className="metric-label">{label}</dt>
        <dd className="metric-value">{updatedAt ? value : "—"}</dd>
      </div>)}
    </dl>}
    <div className="section-heading">
      <h2>Listening TCP ports</h2>
      <div className="scan-status">
        <span role="status">{scanning ? "Scanning…" : updatedAt ? `Last scan ${updatedAt.toLocaleTimeString()}` : "No scan yet"}</span>
        <button disabled={scanning || !!pending || acting} onClick={() => setRevision(value => value + 1)}>Refresh</button>
      </div>
    </div>
    {scanError && <p role="alert" className="scan-notice">
      {updatedAt ? "Refresh failed. Showing the last successful scan. " : "Unable to scan ports. "}{scanError}
    </p>}
    {actionMessage && <p role={actionMessage.failed ? "alert" : "status"} className="scan-notice">{actionMessage.text}</p>}
    <div className="port-filters">
      <label>Search <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Port, process, PID, address or project" /></label>
      <label>Process access <select value={filter} onChange={event => setFilter(event.target.value as Filter)}>
        <option value="all">All listeners</option>
        <option value="manageable">Manageable</option>
        <option value="view-only">View only</option>
      </select></label>
      {updatedAt && <span>{visible.length} of {rows.length} listeners</span>}
    </div>
    {pending && <div className="port-confirm" role="group" aria-label="Confirm process action">
      <p>{pending.action === "stop" ? "Stop" : "Restart"} {pending.row.name} (PID {pending.row.pid})?
        This closes every listener owned by the process.
        {pending.action === "restart" && " The script will start from its project directory."}</p>
      <button disabled={acting} onClick={() => void confirmAction()}>Confirm</button>
      <button disabled={acting} onClick={() => setPending(undefined)}>Cancel</button>
    </div>}
    {updatedAt && !visible.length && <p className="scan-notice">
      {rows.length ? "No listeners match your search and filter." : "No listening TCP sockets found."}
    </p>}
    {!!visible.length && <div className="port-table"><table>
      <thead><tr><th>Port</th><th>Local address</th><th>Process / PID</th><th>Project</th><th>Actions</th></tr></thead>
      <tbody>{visible.map(row => <tr key={[row.address, row.port, row.pid].join("/")}>
        <td>{row.port}</td><td>{row.address}</td><td>{row.name ?? "Unknown"} / {row.pid}</td><td>{row.project ?? "—"}</td>
        <td>{row.stop ? <>
          <button disabled={scanning || !!pending || acting || !!scanError} onClick={() => setPending({ action: "stop", row })}>Stop</button>
          {row.restart && <button disabled={scanning || !!pending || acting || !!scanError} onClick={() => setPending({ action: "restart", row })}>Restart</button>}
        </> : "View only"}</td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}
