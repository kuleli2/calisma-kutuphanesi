"use client";

import { useActionState } from "react";
import { createProjectAction, type ActionState } from "./actions";

export function NewProjectForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProjectAction, {});
  return (
    <form action={action} className="card" style={{ display: "grid", gap: 12, maxWidth: 520 }}>
      <label className="field">
        Proje adı
        <input name="title" required maxLength={200} />
      </label>
      <label className="field">
        Kısa açıklama (isteğe bağlı)
        <input name="description" maxLength={500} />
      </label>
      {state.error && <p className="form-error">{state.error}</p>}
      <button
        className="btn btn-primary"
        type="submit"
        disabled={pending}
        style={{ justifySelf: "start" }}
      >
        Proje ekle
      </button>
    </form>
  );
}
