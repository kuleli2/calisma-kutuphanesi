import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listApprovals, type Approval } from "@/modules/approvals";
import { findKnight } from "@/modules/core";
import { approveAction, rejectAction } from "./actions";

const fmt = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

const STATUS: Record<Approval["status"], string> = {
  pending: "bekliyor",
  approved: "onaylandı",
  rejected: "reddedildi",
  executed: "uygulandı",
};

function title(a: Approval): string {
  const t = a.payload.title;
  return typeof t === "string" ? t : a.actionType;
}

export default async function ApprovalsPage() {
  await requireSession();
  const approvals = await listApprovals(getDb());
  const pending = approvals.filter((a) => a.status === "pending");
  const done = approvals.filter((a) => a.status !== "pending");

  return (
    <div className="page">
      <span className="eyebrow">ONAYLAR · SON SÖZ SENDE</span>
      <h1 className="page-title">Kararını bekleyenler</h1>
      <p className="muted">
        Onaysız hiçbir işlem yürütülmez. Onay ya da ret kaydedilir (audit log); geri alınamaz.
      </p>

      {pending.length === 0 ? (
        <p className="muted">Bekleyen karar yok.</p>
      ) : (
        <ul className="list">
          {pending.map((a) => (
            <li key={a.id} className="card" style={{ display: "grid", gap: 12, marginBottom: 12 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                {a.payload.demo === true && <span className="demo-badge">DEMO</span>}
                <span className="muted">
                  {findKnight(a.requestedBy)?.name ?? a.requestedBy} getirdi ·{" "}
                  {fmt.format(a.createdAt)}
                </span>
              </div>
              <strong className="serif" style={{ fontSize: 24, fontWeight: 400 }}>
                {title(a)}
              </strong>
              <form style={{ display: "grid", gap: 10 }}>
                {/* Disabled default button: pressing Enter in the note never decides anything. */}
                <button type="submit" disabled hidden aria-hidden="true" />
                <input type="hidden" name="id" value={a.id} />
                <label className="field">
                  Not (isteğe bağlı)
                  <input name="note" maxLength={500} />
                </label>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" type="submit" formAction={approveAction}>
                    Onayla
                  </button>
                  <button className="btn" type="submit" formAction={rejectAction}>
                    Reddet
                  </button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <>
          <span className="eyebrow" style={{ marginTop: 16 }}>
            KARAR VERİLENLER
          </span>
          <ul className="list">
            {done.map((a) => (
              <li key={a.id} className="list-row">
                <span>
                  {a.payload.demo === true && <span className="demo-badge">DEMO</span>} {title(a)}
                </span>
                <span className="muted">
                  {STATUS[a.status]}
                  {a.decidedAt ? ` · ${fmt.format(a.decidedAt)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
