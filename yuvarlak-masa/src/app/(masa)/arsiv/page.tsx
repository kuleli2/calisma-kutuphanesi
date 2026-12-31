import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listTrashedProjects } from "@/modules/projects";
import { restoreProjectAction } from "../projeler/actions";

const fmt = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export default async function ArchivePage() {
  await requireSession();
  const trashed = await listTrashedProjects(getDb());
  return (
    <div className="page">
      <span className="eyebrow">ARŞİV</span>
      <h1 className="page-title">Arşiv ve çöp kutusu</h1>
      <p className="muted">
        Silinen hiçbir şey yok olmaz; önce buraya gelir ve geri alınabilir. Kalıcı silme henüz yok.
      </p>
      {trashed.length === 0 ? (
        <p className="muted">Çöp kutusu boş.</p>
      ) : (
        <ul className="list">
          {trashed.map((p) => (
            <li key={p.id} className="list-row">
              <div>
                <strong>{p.title}</strong>
                <p className="muted">Silinme: {p.deletedAt ? fmt.format(p.deletedAt) : "—"}</p>
              </div>
              <form action={restoreProjectAction}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn" type="submit">
                  Geri al
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
