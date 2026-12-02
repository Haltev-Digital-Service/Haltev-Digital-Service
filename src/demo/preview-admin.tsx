"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { AssetGallery } from "@/demo/asset-gallery";
import { ASSET_MAX_MB, ASSET_TYPES, deleteAsset, saveAssets, type Asset } from "@/demo/assets";
import { ConfirmDelete } from "@/demo/confirm-delete";
import {
    EDITABLE_PREVIEW,
    PACKAGE_RUNNING,
    PREVIEW,
    isItemComplete,
    packageStatus,
    type DemoItem as Item,
    type DemoPlan as Plan,
} from "@/demo/store";

export type PreviewPackage = { plan: Plan; items: Item[] };
export type PreviewPatch = { goal: string; caption: string; linkUrl: string };
export type PreviewUpdate = { id: string; patch: PreviewPatch; assets: Asset[] };

const TABS: [string, string][] = [
    ["Semua", ""],
    ["Perlu dilengkapi", PREVIEW.todo],
    ["Revisi", PREVIEW.revision],
    ["Menunggu client", PREVIEW.waiting],
    ["Disetujui", PREVIEW.approved],
    ["Berjalan", PACKAGE_RUNNING],
    ["Tayang", PREVIEW.live],
];
// Setelah paket disetujui: Disetujui, lalu Produksi, lalu Tayang (per konten, dijalankan admin Haltev).
const NEXT: Record<string, { to: string; label: string }> = {
    [PREVIEW.approved]: { to: PREVIEW.production, label: "Mulai produksi" },
    [PREVIEW.production]: { to: PREVIEW.live, label: "Tandai tayang" },
};

const fullDate = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
        new Date(`${date}T12:00:00`),
    );
const text = (value: FormDataEntryValue | null) => String(value ?? "").trim();
export const hasHttpLink = (url: string) => /^https?:\/\//i.test(url);
const byDate = (a: Item, b: Item) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);

export function PreviewAdmin({
    packages,
    clientName,
    statusClass,
    onSave,
    onAssets,
    onSend,
    onStatus,
    onDelete,
}: {
    packages: PreviewPackage[];
    clientName: (id: string) => string;
    statusClass: (status: string) => string;
    onSave: (updates: PreviewUpdate[]) => void;
    onAssets: (id: string, assets: Asset[]) => void;
    onSend: (planId: string) => void;
    onStatus: (id: string, status: string) => void;
    onDelete: (id: string) => void;
}) {
    const [tab, setTab] = useState("");
    const [openId, setOpenId] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const open = packages.find((pkg) => pkg.plan.id === openId);
    const withStatus = packages.map((pkg) => ({ ...pkg, status: packageStatus(pkg.items) }));
    const shown = withStatus.filter((pkg) => !tab || pkg.status === tab);

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!open) return;
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        const editable = open.items.filter((item) => EDITABLE_PREVIEW.includes(item.status));
        setError("");
        setNotice("");

        const patches = editable.map((item) => ({
            item,
            patch: { goal: text(form.get(`goal-${item.id}`)), caption: text(form.get(`caption-${item.id}`)), linkUrl: text(form.get(`linkUrl-${item.id}`)) },
            files: form.getAll(`assets-${item.id}`).filter((file): file is File => file instanceof File && file.size > 0),
        }));
        const badLink = patches.find(({ patch }) => patch.linkUrl && !hasHttpLink(patch.linkUrl));
        if (badLink) {
            setError(`Link konten “${badLink.item.title}” harus diawali http:// atau https://`);
            return;
        }

        setSaving(true);
        const updates: PreviewUpdate[] = [];
        try {
            for (const { item, patch, files } of patches) updates.push({ id: item.id, patch, assets: await saveAssets(files) });
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "File gagal disimpan.");
            return;
        } finally {
            setSaving(false);
        }
        onSave(updates);
        for (const { item } of patches) {
            const input = formElement.elements.namedItem(`assets-${item.id}`) as HTMLInputElement | null;
            if (input) input.value = "";
        }
        if (intent !== "send") {
            setNotice("Perubahan tersimpan.");
            return;
        }
        const incomplete = updates
            .filter((update) => {
                const item = editable.find((candidate) => candidate.id === update.id)!;
                return !isItemComplete({ ...item, ...update.patch, assets: [...(item.assets ?? []), ...update.assets] });
            })
            .map((update) => editable.find((candidate) => candidate.id === update.id)!.title);
        if (incomplete.length) {
            setError(`Belum lengkap (butuh caption dan minimal satu asset atau link): ${incomplete.join(", ")}.`);
            return;
        }
        onSend(open.plan.id);
        setOpenId(null);
    }

    if (open) {
        const status = packageStatus(open.items);
        const items = [...open.items].sort(byDate);
        const hasEditable = items.some((item) => EDITABLE_PREVIEW.includes(item.status));
        const complete = items.filter(isItemComplete).length;

        const itemHeader = (item: Item, index: number) => (
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="font-semibold">
                        {String(index + 1).padStart(2, "0")}. {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.format} · {item.pillar} · {item.channel} · {fullDate(item.date)} · {item.time}
                    </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(item.status)}`}>
                    {item.status}
                </span>
            </div>
        );
        const briefBox = (item: Item) => (
            <dl className="mt-3 grid gap-2 rounded-xl bg-surface-2 p-3 text-xs sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">Brief (visual dan konsep)</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words">{item.description || "—"}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Aset yang dibutuhkan</dt>
                    <dd className="mt-0.5 break-words">{item.assetsNeeded || "—"}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Catatan untuk client</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words">{item.clientNote || "—"}</dd>
                </div>
            </dl>
        );
        const readOnly = (item: Item) => (
            <div className="mt-3 space-y-2 text-sm">
                <p>
                    <strong>Goals:</strong> {item.goal || "—"}
                </p>
                <p className="whitespace-pre-wrap break-words">
                    <strong>Caption:</strong> {item.caption || "—"}
                </p>
                <p className="break-all">
                    <strong>Link konten:</strong> {item.linkUrl || "—"}
                </p>
                <AssetGallery assets={item.assets} />
                {NEXT[item.status] && (
                    <button
                        type="button"
                        onClick={() => onStatus(item.id, NEXT[item.status].to)}
                        className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                    >
                        {NEXT[item.status].label}
                    </button>
                )}
            </div>
        );

        const body = (
            <>
                {items.map((item, index) => (
                    <article key={item.id} className="rounded-2xl border bg-card p-5 shadow-card">
                        {itemHeader(item, index)}
                        {briefBox(item)}
                        {EDITABLE_PREVIEW.includes(item.status) ? (
                            <div className="mt-3 space-y-3 rounded-xl bg-surface-2 p-3">
                                <label className="block space-y-1.5">
                                    <span className="text-sm font-medium">Goals konten</span>
                                    <textarea
                                        name={`goal-${item.id}`}
                                        rows={2}
                                        defaultValue={item.goal}
                                        placeholder="Tujuan konten ini"
                                        className="select h-auto py-2"
                                    />
                                </label>
                                <label className="block space-y-1.5">
                                    <span className="text-sm font-medium">Caption</span>
                                    <textarea
                                        name={`caption-${item.id}`}
                                        rows={6}
                                        defaultValue={item.caption}
                                        placeholder="Caption final yang akan diposting"
                                        className="select h-auto py-2"
                                    />
                                </label>
                                <label className="block space-y-1.5">
                                    <span className="text-sm font-medium">Link konten (opsional)</span>
                                    <input
                                        name={`linkUrl-${item.id}`}
                                        type="url"
                                        defaultValue={item.linkUrl}
                                        placeholder="https://drive.google.com/…"
                                        className="select"
                                    />
                                </label>
                                <div>
                                    <span className="text-sm font-medium">Asset (foto atau video)</span>
                                    <AssetGallery
                                        assets={item.assets}
                                        onRemove={(asset) => {
                                            onAssets(item.id, (item.assets ?? []).filter((a) => a.id !== asset.id));
                                            void deleteAsset(asset.id).catch(() => {});
                                        }}
                                    />
                                    <input
                                        name={`assets-${item.id}`}
                                        type="file"
                                        multiple
                                        accept={ASSET_TYPES.join(",")}
                                        className="select mt-2 h-auto py-2"
                                    />
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        Gambar atau video, maksimal {ASSET_MAX_MB} MB per file.
                                    </span>
                                </div>
                                <ConfirmDelete message="Hapus konten ini dari paket?" onConfirm={() => onDelete(item.id)} />
                            </div>
                        ) : (
                            readOnly(item)
                        )}
                    </article>
                ))}
            </>
        );

        return (
            <div className="max-w-4xl space-y-4">
                <button
                    type="button"
                    onClick={() => {
                        setOpenId(null);
                        setError("");
                        setNotice("");
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                    <ArrowLeft size={15} /> Kembali
                </button>
                <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight">{open.plan.title}</h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {clientName(open.plan.clientId)} · {open.plan.period} · {complete} dari {items.length} konten
                                lengkap
                            </p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(status)}`}>
                            {status}
                        </span>
                    </div>
                    {open.plan.description && (
                        <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                            {open.plan.description}
                        </p>
                    )}
                    {open.plan.previewNote && (
                        <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-warning-tint p-3 text-sm text-warning-text">
                            <strong>Revisi dari client:</strong> {open.plan.previewNote}
                        </p>
                    )}
                    {status === PREVIEW.waiting && (
                        <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-muted-foreground">
                            Paket sedang direview client. Tunggu persetujuan atau revisi sebelum mengubahnya.
                        </p>
                    )}
                </section>
                {hasEditable ? (
                    <form onSubmit={submit} className="space-y-4">
                        {body}
                        {error && (
                            <p role="alert" className="rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger-text">
                                {error}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-4 shadow-card">
                            <p role="status" className="text-xs text-success-text">
                                {notice}
                            </p>
                            <div className="ml-auto flex gap-2">
                                <button
                                    type="submit"
                                    name="intent"
                                    value="save"
                                    disabled={saving}
                                    className="h-10 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-surface-2"
                                >
                                    Simpan
                                </button>
                                <button
                                    type="submit"
                                    name="intent"
                                    value="send"
                                    disabled={saving}
                                    className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                                >
                                    {status === PREVIEW.revision
                                        ? "Simpan & kirim ulang paket ke client"
                                        : "Simpan & kirim paket ke client"}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4">{body}</div>
                )}
            </div>
        );
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap gap-2">
                {TABS.map(([label, value]) => (
                    <button
                        key={label}
                        onClick={() => setTab(value)}
                        aria-pressed={tab === value}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium ${tab === value ? "border-primary bg-secondary text-primary" : "text-muted-foreground hover:bg-surface-2"}`}
                    >
                        {label} ({value ? withStatus.filter((pkg) => pkg.status === value).length : withStatus.length})
                    </button>
                ))}
            </div>
            {shown.length === 0 ? (
                <div className="rounded-2xl border bg-card p-12 text-center shadow-card">
                    <CalendarDays size={24} className="mx-auto text-muted-foreground" />
                    <p className="mt-3 font-medium">Belum ada paket di sini</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Content plan yang sudah disetujui client akan pindah ke menu ini.
                    </p>
                </div>
            ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                    {shown.map(({ plan, items, status }) => (
                        <article key={plan.id} className="rounded-2xl border bg-card p-5 shadow-card">
                            <div className="flex items-start gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                                    <CalendarDays size={18} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-semibold">{plan.title}</h3>
                                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(status)}`}>
                                            {status}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {clientName(plan.clientId)} <span className="mx-1">·</span>
                                        {plan.period}
                                    </p>
                                </div>
                            </div>
                            {plan.description && (
                                <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">
                                    {plan.description}
                                </p>
                            )}
                            <div className="mt-5 flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">
                                    {items.filter(isItemComplete).length} dari {items.length} konten lengkap
                                </span>
                                <span className="font-medium">
                                    {Math.round((items.filter(isItemComplete).length / items.length) * 100)}%
                                </span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${(items.filter(isItemComplete).length / items.length) * 100}%` }}
                                />
                            </div>
                            {plan.previewNote && (
                                <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-warning-tint px-3 py-2 text-xs text-warning-text">
                                    <strong>Revisi dari client:</strong> {plan.previewNote}
                                </p>
                            )}
                            <button
                                onClick={() => {
                                    setOpenId(plan.id);
                                    setError("");
                                    setNotice("");
                                }}
                                className="mt-4 text-xs font-medium text-primary hover:underline"
                            >
                                Lihat detail <ArrowRight size={13} className="ml-1 inline" />
                            </button>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}
