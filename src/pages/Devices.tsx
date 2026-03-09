import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, ArrowUpRight } from "lucide-react";
import type { Device } from "@/data/simulatedData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { createDevice, ensureDemoAuth, fetchDevices, fetchLatestTelemetry, mapBackendDeviceToUI } from "@/lib/backend";

export default function Devices() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [form, setForm] = useState({
    external_id: "",
    name: "",
    type: "server",
    location: "",
    ip: "",
    connection_method: "agent",
  });
  const navigate = useNavigate();

  const loadDevices = async (mounted = true) => {
    try {
      await ensureDemoAuth();
      const list = await fetchDevices();
      const latest = await Promise.all(
        list.map(async (d) => {
          try {
            return await fetchLatestTelemetry(d.id);
          } catch {
            return undefined;
          }
        })
      );
      if (!mounted) return;
      setDevices(list.map((d, i) => mapBackendDeviceToUI(d, latest[i])));
    } catch (err) {
      console.error("Devices load error", err);
    }
  };

  useEffect(() => {
    let mounted = true;
    loadDevices(mounted);
    const iv = setInterval(() => loadDevices(mounted), 5000);
    return () => {
      mounted = false;
      clearInterval(iv);
    };
  }, []);

  const filtered = devices.filter(
    (d) => d.name.toLowerCase().includes(search.toLowerCase()) || d.location.toLowerCase().includes(search.toLowerCase())
  );

  const onAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setAddError("");
    try {
      const externalId = form.external_id.trim() || form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await createDevice({
        ...form,
        external_id: externalId,
      });
      setShowAdd(false);
      setForm({
        external_id: "",
        name: "",
        type: "server",
        location: "",
        ip: "",
        connection_method: "agent",
      });
      await loadDevices(true);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to add device");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1200px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">Devices</h1>
          <p className="text-[13px] text-muted-foreground mt-1">{devices.length} devices registered</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium flex items-center gap-2 hover:bg-primary/90 transition-all duration-200 shadow-premium"
        >
          <Plus style={{ width: 14, height: 14 }} /> Add Device
        </button>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={onAddSubmit} className="w-full max-w-xl rounded-xl bg-card border-glass p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Add Device</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-8 px-3 rounded-lg border border-border text-[12px] text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                placeholder="Name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
                required
              />
              <input
                placeholder="External ID (optional)"
                value={form.external_id}
                onChange={(e) => setForm((s) => ({ ...s, external_id: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
              />
              <input
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm((s) => ({ ...s, location: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
              />
              <input
                placeholder="IP Address"
                value={form.ip}
                onChange={(e) => setForm((s) => ({ ...s, ip: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
              />
              <select
                value={form.type}
                onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
              >
                {["server", "gpu-workstation", "industrial-motor", "cnc-machine", "network-switch"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={form.connection_method}
                onChange={(e) => setForm((s) => ({ ...s, connection_method: e.target.value }))}
                className="h-10 rounded-lg bg-surface-elevated border border-border px-3 text-[13px]"
              >
                <option value="agent">agent</option>
                <option value="manual">manual</option>
              </select>
            </div>

            {addError && <p className="text-[12px] text-status-critical">{addError}</p>}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 px-4 rounded-lg border border-border text-[12px] font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adding}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium disabled:opacity-60"
              >
                {adding ? "Adding..." : "Create Device"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" style={{ width: 15, height: 15 }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search devices..."
          className="w-full pl-10 pr-4 h-10 rounded-xl bg-card border-glass text-[13px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
        />
      </div>

      <div className="rounded-xl bg-card border-glass overflow-hidden">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-border/50">
              {["Name", "Location", "IP", "Status", "Health", "CPU", "Temp"].map((h) => (
                <th key={h} className="text-left px-5 py-3.5 text-[10px] text-muted-foreground/60 uppercase tracking-[0.1em] font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr
                key={d.id}
                onClick={() => navigate(`/devices/${d.id}`)}
                className="group border-b border-border/30 last:border-0 hover:bg-surface-hover/40 cursor-pointer transition-all duration-200"
              >
                <td className="px-5 py-3.5 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    {d.name}
                    <ArrowUpRight style={{ width: 12, height: 12 }} className="text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </td>
                <td className="px-5 py-3.5 text-muted-foreground">{d.location}</td>
                <td className="px-5 py-3.5 font-mono text-[11px] text-muted-foreground/70">{d.ip}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={d.status} />
                </td>
                <td className="px-5 py-3.5 font-mono font-medium">{Math.round(d.healthScore)}</td>
                <td className="px-5 py-3.5 font-mono text-[12px]">{Math.round(d.metrics.cpuUtil)}%</td>
                <td className="px-5 py-3.5 font-mono text-[12px]">{Math.round(d.metrics.cpuTemp)}°C</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
