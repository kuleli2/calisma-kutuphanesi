#!/usr/bin/env node
// Vaka planını doğrular ve Supabase'e yüklenecek SQL dosyasını üretir.
// Kullanım:  node tools/case-to-sql.mjs content/cases/deneme-01.json
// Çıktı:     supabase/seed/<vaka-id>.sql  (Supabase SQL Editor'e yapıştırılır)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function validateCase(plan) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };

  for (const k of ["id", "title", "city", "briefing", "total_turns", "start", "nodes", "evidence", "truth"])
    need(plan[k] !== undefined, `Eksik alan: ${k}`);
  if (errors.length) return errors;
  need(plan.nodes[plan.start], `Başlangıç düğümü yok: ${plan.start}`);

  const SPECS = ["gozlem", "analiz", "teknoloji", "iletisim", "arsiv"];
  const revealed = new Set(); // hikâyeyle açılabilen katmanlar ("delil:uzmanlık")

  for (const [id, node] of Object.entries(plan.nodes)) {
    need(typeof node.text === "string" && node.text.length > 0, `${id}: metin yok`);
    if (node.text && node.text.length > 700) errors.push(`${id}: metin çok uzun (${node.text.length} > 700)`);
    if (node.end) continue;
    need(Array.isArray(node.options) && node.options.length >= 3, `${id}: en az 3 seçenek gerekli`);
    for (const o of node.options ?? []) {
      need(o.id && o.type && o.label && o.result, `${id}: seçenek alanları eksik (${o.id})`);
      need(plan.nodes[o.next], `${id}/${o.id}: sonraki düğüm yok (${o.next})`);
      for (const ev of o.effects?.add_evidence ?? [])
        need(plan.evidence[ev], `${id}/${o.id}: tanımsız delil ${ev}`);
      if (o.requires?.specialty) need(SPECS.includes(o.requires.specialty), `${id}/${o.id}: bilinmeyen uzmanlık ${o.requires.specialty}`);
      for (const rl of o.effects?.reveal_layers ?? []) {
        const [ev, sp] = rl.split(":");
        need(plan.evidence[ev]?.layers?.some((l) => l.specialty === sp), `${id}/${o.id}: tanımsız katman ${rl}`);
        revealed.add(rl);
      }
    }
    const types = new Set((node.options ?? []).map((o) => o.type));
    need(types.size >= 2, `${id}: seçenekler en az 2 farklı türde olmalı`);
  }

  // Gizli katmanlar: geçerli uzmanlık, metin; ve (aksi belirtilmedikçe) uzman
  // olmayan ekip için hikâyede dolambaçlı bir yol (K-15: hiçbir şey tek yola bağlı değil).
  for (const [ev, e] of Object.entries(plan.evidence)) {
    for (const l of e.layers ?? []) {
      need(SPECS.includes(l.specialty), `${ev}: katmanda bilinmeyen uzmanlık ${l.specialty}`);
      need(typeof l.text === "string" && l.text.length > 0, `${ev}: katman metni yok`);
      if (!l.only_expert) need(revealed.has(`${ev}:${l.specialty}`),
        `${ev}:${l.specialty}: uzman olmayanlar için dolambaçlı yol (reveal_layers) yok`);
    }
  }

  // Tüm yolları simüle et: her ulaşılabilir durumda, oyuncunun uzmanlığı ne olursa
  // olsun tam 3 görünür seçenek olmalı ve her yol bir bitiş düğümüne varmalı.
  const cond = (r, flags, spec) => !r || (
    (!r.flag || flags.has(r.flag)) && (!r.not_flag || !flags.has(r.not_flag)) &&
    (!r.specialty || r.specialty === spec));
  const visible = (node, flags, spec) => {
    const ok = node.options.filter((o) => cond(o.requires, flags, spec));
    const general = ok.filter((o) => !o.requires?.specialty);
    const expert = ok.find((o) => o.requires?.specialty);
    if (expert && general.length >= 2) return [...general.slice(0, 2), expert];
    return general.slice(0, 3);
  };

  const seen = new Set();
  let paths = 0;
  const walk = (nodeId, flags, depth) => {
    if (depth > 100) { errors.push(`Döngü şüphesi: ${nodeId}`); return; }
    const node = plan.nodes[nodeId];
    if (!node) return;
    const key = nodeId + "|" + [...flags].sort().join(",");
    if (seen.has(key)) return;
    seen.add(key);
    if (node.end) { paths++; return; }
    const next = new Map();
    for (const spec of SPECS) {
      const opts = visible(node, flags, spec);
      if (opts.length !== 3) errors.push(`${nodeId}: bayraklar [${[...flags]}], uzmanlık ${spec} iken ${opts.length} seçenek görünüyor (3 olmalı)`);
      for (const o of opts) next.set(o.id, o);
    }
    for (const o of next.values()) {
      const f = new Set(flags);
      (o.effects?.flags_add ?? []).forEach((x) => f.add(x));
      (o.effects?.flags_remove ?? []).forEach((x) => f.delete(x));
      walk(o.next, f, depth + 1);
    }
  };
  walk(plan.start, new Set(), 0);
  need(paths > 0, "Hiçbir yol bitişe ulaşmıyor");
  return errors;
}

const sq = (s) => "'" + String(s).replace(/'/g, "''") + "'";

export function caseToSql(plan) {
  const { truth, ...rest } = plan; // tümü gizli tabloya gider; truth dahil
  return `-- Otomatik üretildi: ${plan.id}
insert into public.cases_public (id, title, city, briefing, total_turns)
values (${sq(plan.id)}, ${sq(plan.title)}, ${sq(plan.city)}, ${sq(plan.briefing)}, ${plan.total_turns})
on conflict (id) do update set title = excluded.title, city = excluded.city,
  briefing = excluded.briefing, total_turns = excluded.total_turns;

insert into public.case_secrets (case_id, plan)
values (${sq(plan.id)}, ${sq(JSON.stringify({ ...rest, truth }))}::jsonb)
on conflict (case_id) do update set plan = excluded.plan;
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = process.argv[2];
  if (!file) { console.error("Kullanım: node tools/case-to-sql.mjs <vaka.json>"); process.exit(1); }
  const plan = JSON.parse(readFileSync(file, "utf8"));
  const errors = validateCase(plan);
  if (errors.length) {
    console.error("❌ Vaka planında hatalar var:\n - " + errors.join("\n - "));
    process.exit(1);
  }
  const out = join(root, "supabase", "seed", `${plan.id}.sql`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, caseToSql(plan));
  console.log(`✅ Vaka geçerli. SQL dosyası: ${out}`);
}
