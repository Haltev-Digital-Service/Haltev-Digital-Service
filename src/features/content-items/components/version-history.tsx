"use client";

import { diffWords } from "diff";
import { useState } from "react";
import { PLATFORM_LABELS, FORMAT_LABELS, KIND_LABELS } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";
import { BRIEF_FIELD_LABELS, changedFields, type BriefSnapshot } from "../snapshot";

type Version = { id: string; version: number; snapshot: BriefSnapshot; author: string; createdAt: Date };

function display(snapshot: BriefSnapshot, field: keyof BriefSnapshot, timezone: string): string {
  switch (field) {
    case "scheduledAt": return fmtDateTime(new Date(snapshot.scheduledAt), timezone);
    case "platforms": return snapshot.platforms.map((p) => PLATFORM_LABELS[p]).join(", ");
    case "format": return FORMAT_LABELS[snapshot.format];
    case "kind": return KIND_LABELS[snapshot.kind];
    case "assetProvider": return snapshot.assetProvider === "client" ? "Client" : snapshot.assetProvider === "haltev" ? "Haltev" : "";
    default: return String(snapshot[field] ?? "");
  }
}

export function VersionDiff({ before, after, timezone }: { before: BriefSnapshot; after: BriefSnapshot; timezone: string }) {
  const fields = changedFields(before, after);
  if (!fields.length) return <p className="text-sm text-muted-foreground">Tidak ada perbedaan isi.</p>;
  return (
    <dl className="space-y-3">
      {fields.map((field) => (
        <div key={field} className="border-l-[3px] border-warning pl-3">
          <dt className="label-mono text-muted-foreground">{BRIEF_FIELD_LABELS[field]}</dt>
          <dd className="text-sm whitespace-pre-wrap">
            {diffWords(display(before, field, timezone), display(after, field, timezone)).map((part, i) =>
              part.removed ? (
                <del key={i} className="bg-danger-tint text-danger-text">{part.value}</del>
              ) : part.added ? (
                <ins key={i} className="bg-success-tint text-success-text no-underline">{part.value}</ins>
              ) : (
                <span key={i}>{part.value}</span>
              ),
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** `versions` urut dari yang terbaru. */
export function VersionHistory({ versions, timezone }: { versions: Version[]; timezone: string }) {
  const [compareTo, setCompareTo] = useState(versions[1]?.version);
  if (!versions.length) return <p className="text-sm text-muted-foreground">Belum pernah dikirim.</p>;
  const latest = versions[0];
  const base = versions.find((v) => v.version === compareTo) ?? versions[1];
  return (
    <div className="space-y-4">
      <ul className="space-y-1 text-sm">
        {versions.map((v) => (
          <li key={v.id}>
            <span className="font-medium">v{v.version}</span>{" "}
            <span className="text-muted-foreground">{v.author} · {fmtDateTime(new Date(v.createdAt), timezone)}</span>
          </li>
        ))}
      </ul>
      {base && (
        <>
          <label className="flex items-center gap-2 text-sm">
            Bandingkan v{latest.version} dengan
            <select className="select !w-auto" value={base.version} onChange={(e) => setCompareTo(Number(e.target.value))}>
              {versions.slice(1).map((v) => <option key={v.id} value={v.version}>v{v.version}</option>)}
            </select>
          </label>
          <VersionDiff before={base.snapshot} after={latest.snapshot} timezone={timezone} />
        </>
      )}
    </div>
  );
}
