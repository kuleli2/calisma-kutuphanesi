import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listProjects } from "@/modules/projects";
import { trashProjectAction } from "./actions";
import { NewProjectForm } from "./new-project-form";

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });

export default async function ProjectsPage() {
  await requireSession();
  const projects = await listProjects(getDb());
  return (
    <div className="page">
      <span className="eyebrow">PROJELER</span>
      <h1 className="page-title">Projeler</h1>
      <p className="muted">
        Kitap, albüm, araştırma… Şövalyeler ileride bu projeler üzerinde çalışacak.
      </p>
      <NewProjectForm />
      {projects.length === 0 ? (
        <p className="muted">Henüz proje yok.</p>
      ) : (
        <ul className="list">
          {projects.map((p) => (
            <li key={p.id} className="list-row">
              <div>
                <strong>{p.title}</strong>
                {p.description && <p className="muted">{p.description}</p>}
                <p className="muted">{fmt.format(p.createdAt)}</p>
              </div>
              <form action={trashProjectAction}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn" type="submit">
                  Çöp kutusuna taşı
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
