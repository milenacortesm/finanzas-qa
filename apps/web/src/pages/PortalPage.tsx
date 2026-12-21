import { useEffect, useMemo, useState } from "react";
import { api, setToken } from "../api";
import { MetricCard } from "../components/MetricCard";
import type { Dashboard, Entry, Month, MonthDetail, User } from "../types";

type Props = { user: User; onLogout: () => void };

export function PortalPage({ user, onLogout }: Props) {
  const [months, setMonths] = useState<Month[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<MonthDetail | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Month[]>("/months")
      .then(data => {
        setMonths(data);
        if (data.length) setSelectedId(data[data.length - 1].id);
      })
      .catch(showError);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    Promise.all([
      api<MonthDetail>(`/months/${selectedId}`),
      api<Dashboard>(`/dashboard/${selectedId}`)
    ]).then(([month, summary]) => {
      setDetail(month);
      setDashboard(summary);
    }).catch(showError);
  }, [selectedId]);

  function showError(reason: unknown) {
    setError(reason instanceof Error ? reason.message : "Ha ocurrido un error.");
  }

  async function updateEntry(entry: Entry, patch: Partial<Entry>) {
    const updated = await api<Entry>(`/months/${selectedId}/entries/${entry.id}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
    setDetail(current => current ? {
      ...current,
      entries: current.entries.map(item => item.id === updated.id ? updated : item)
    } : current);
    setDashboard(await api<Dashboard>(`/dashboard/${selectedId}`));
  }

  async function createMonth() {
    const name = window.prompt("Nombre del nuevo mes:");
    if (!name) return;
    const created = await api<Month>("/months", {
      method: "POST",
      body: JSON.stringify({ name, copyFromMonthId: selectedId || undefined })
    });
    setMonths(current => [...current, created]);
    setSelectedId(created.id);
  }

  const groups = useMemo(() => {
    const entries = detail?.entries ?? [];
    return {
      ANA: entries.filter(entry => entry.owner === "ANA"),
      LEO: entries.filter(entry => entry.owner === "LEO"),
      SHARED: entries.filter(entry => entry.owner === "SHARED")
    };
  }, [detail]);

  function logout() {
    setToken(null);
    onLogout();
  }

  return (
    <div className="portal">
      <aside>
        <div className="brand">Finanzas familiares</div>
        <div className="user-name">{user.displayName}</div>
        <select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
          {months.map(month => <option key={month.id} value={month.id}>{month.name}</option>)}
        </select>
        <button onClick={createMonth}>+ Crear nuevo mes</button>
        <button className="secondary" onClick={logout}>Cerrar sesión</button>
      </aside>

      <main>
        <header>
          <div>
            <h1>{detail?.name ?? "Finanzas"}</h1>
            <p>QA · Datos ficticios de Ana y Leo.</p>
          </div>
        </header>

        {error && <div className="error">{error}</div>}

        {dashboard && (
          <>
            <section className="metrics">
              <MetricCard label="Ingresos familiares" value={dashboard.family.income} />
              <MetricCard label="Gastos del hogar" value={dashboard.family.household} />
              <MetricCard label="Ahorro conjunto" value={dashboard.family.savings} />
              <MetricCard
                label="Disponible"
                value={dashboard.family.income - dashboard.family.household - dashboard.family.savings}
              />
            </section>

            <section className="people-summary">
              <Summary name="Ana" values={dashboard.ana} />
              <Summary name="Leo" values={dashboard.leo} />
            </section>
          </>
        )}

        {detail && (
          <section className="editor">
            <h2>Datos del mes</h2>
            <EntryTable title="Ana" entries={groups.ANA} onUpdate={updateEntry} />
            <EntryTable title="Leo" entries={groups.LEO} onUpdate={updateEntry} />
            <EntryTable title="Compartidos" entries={groups.SHARED} onUpdate={updateEntry} />
          </section>
        )}
      </main>
    </div>
  );
}

function Summary({ name, values }: { name: string; values: Dashboard["ana"] }) {
  return (
    <article className="summary-card">
      <h2>{name}</h2>
      <dl>
        <div><dt>Ingresos</dt><dd>{format(values.income)}</dd></div>
        <div><dt>Impuestos</dt><dd>{format(values.taxes)}</dd></div>
        <div><dt>Hogar</dt><dd>{format(values.household)}</dd></div>
        <div><dt>Personal</dt><dd>{format(values.personal)}</dd></div>
        <div><dt>Ahorro</dt><dd>{format(values.savings)}</dd></div>
      </dl>
    </article>
  );
}

function EntryTable({
  title,
  entries,
  onUpdate
}: {
  title: string;
  entries: Entry[];
  onUpdate: (entry: Entry, patch: Partial<Entry>) => Promise<void>;
}) {
  if (!entries.length) return null;

  return (
    <div className="entry-group">
      <h3>{title}</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Sección</th><th>Concepto</th><th>Importe</th><th>Moneda</th></tr></thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.id}>
                <td>{entry.section}</td>
                <td>{entry.label}</td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={entry.amount ?? ""}
                    onBlur={event => {
                      const value = event.target.value === "" ? null : Number(event.target.value);
                      if (value !== entry.amount) void onUpdate(entry, { amount: value });
                    }}
                  />
                </td>
                <td>{entry.currency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function format(value: number) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR"
  }).format(value);
}
