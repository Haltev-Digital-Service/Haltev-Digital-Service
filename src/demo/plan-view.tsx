"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ConfirmDelete } from "@/demo/confirm-delete";
import type { DemoItem as Item, DemoPlan as Plan } from "@/demo/store";

export type Submission = Pick<Item, "date" | "time" | "title" | "format" | "pillar" | "channel" | "description" | "assetsNeeded" | "clientNote">;

const FORMATS = ["Carousel", "Reels", "Static", "Story"];
const CHANNELS = ["Instagram", "TikTok", "Facebook", "Instagram · TikTok", "Instagram · Facebook"];

const dayLabel = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" }).format(
        new Date(`${date}T12:00:00`),
    );

export function PlanView({
    plan,
    clientName,
    items,
    onSubmit,
    onUpdate,
    movedCount,
    locked,
    onDeleteItem,
    onSend,
    onClose,
    initialEditId,
}: {
    plan: Plan;
    clientName: string;
    items: Item[];
    onSubmit: (input: Submission) => void;
    onUpdate: (id: string, input: Submission) => void;
    movedCount: number;
    locked: boolean;
    onDeleteItem: (id: string) => void;
    onSend: () => void;
    onClose: () => void;
    initialEditId?: string | null;
}) {
    const [date, setDate] = useState(() => items.find((item) => item.id === initialEditId)?.date ?? plan.periodStart);
    const [added, setAdded] = useState("");
    const [editing, setEditing] = useState<Item | null>(() => items.find((item) => item.id === initialEditId) ?? null);
    const sorted = [...items].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        const titleInput = formElement.elements.namedItem("title") as HTMLInputElement;
        const title = String(form.get("title")).trim();
        if (!title) {
            titleInput.value = "";
            titleInput.reportValidity();
            return;
        }
        const input = {
            title,
            date,
            time: String(form.get("time")).replace(":", "."),
            format: String(form.get("format")),
            pillar: String(form.get("pillar")).trim(),
            description: String(form.get("description")).trim(),
            assetsNeeded: String(form.get("assetsNeeded")).trim(),
            clientNote: String(form.get("clientNote")).trim(),
            channel: String(form.get("channel")),
        };
        if (editing) {
            onUpdate(editing.id, input);
            setAdded(`“${title}” disimpan.`);
            setEditing(null);
            return;
        }
        onSubmit(input);
        (formElement.elements.namedItem("description") as HTMLTextAreaElement).value = "";
        (formElement.elements.namedItem("assetsNeeded") as HTMLInputElement).value = "";
        (formElement.elements.namedItem("clientNote") as HTMLTextAreaElement).value = "";
        setAdded(`“${title}” ditambahkan.`);
        // Tanggal, format, dan platform dipertahankan agar pengisian sebulan lebih cepat.
        titleInput.value = "";
        titleInput.focus();
    }

    return (
        <div className="max-w-3xl">
            <button
                type="button"
                onClick={onClose}
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
                <ArrowLeft size={15} /> Kembali
            </button>
            <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                <h1 className="text-xl font-semibold tracking-tight">{plan.title}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {clientName} · {plan.period} · {plan.status}
                </p>
                {plan.status === "Draft" && (
                    <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-muted-foreground">
                        Plan ini masih Draft: brief di bawah <strong>belum terlihat oleh client</strong> sampai
                        content plan dikirim.
                    </p>
                )}
                {plan.description && (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {plan.description}
                    </p>
                )}
                {plan.revisionNote && (
                    <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-warning-tint p-3 text-sm text-warning-text">
                        <strong>Revisi dari client:</strong> {plan.revisionNote}
                    </p>
                )}
                {(plan.status === "Draft" || plan.status === "Revisi diminta") && (
                    <button
                        type="button"
                        onClick={onSend}
                        className="mt-3 h-10 rounded-lg border border-primary px-4 text-sm font-medium text-primary hover:bg-secondary"
                    >
                        {plan.status === "Draft" ? "Kirim content plan ke client" : "Kirim ulang content plan ke client"}
                    </button>
                )}

                {locked ? (
                    <p className="mt-5 rounded-xl bg-surface-2 p-4 text-sm text-muted-foreground">
                        Content plan ini sudah disetujui client. Seluruh kontennya dilengkapi di menu{" "}
                        <strong>Preview Content</strong>. Untuk menambah konten baru, buat content plan baru.
                    </p>
                ) : (
                <form key={editing?.id ?? "new"} onSubmit={submit} className="mt-5 space-y-4 rounded-xl bg-surface-2 p-4">
                    <h3 className="text-sm font-semibold">{editing ? "Edit brief" : "Ajukan konten"}</h3>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Judul konten</span>
                        <input name="title" required autoFocus defaultValue={editing?.title} placeholder="Judul atau ide konten" className="select" />
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">Tanggal tayang</span>
                            <input
                                type="date"
                                required
                                min={plan.periodStart}
                                max={plan.periodEnd}
                                value={date}
                                onChange={(event) => setDate(event.target.value)}
                                className="select"
                            />
                        </label>
                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">Waktu</span>
                            <input name="time" type="time" required defaultValue={editing?.time.replace(".", ":") ?? "18:30"} className="select" />
                        </label>
                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">Format</span>
                            <select name="format" defaultValue={editing?.format} className="select">
                                {FORMATS.map((format) => (
                                    <option key={format}>{format}</option>
                                ))}
                            </select>
                        </label>
                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">Platform</span>
                            <select name="channel" defaultValue={editing?.channel} className="select">
                                {CHANNELS.map((channel) => (
                                    <option key={channel}>{channel}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Kategori</span>
                        <input name="pillar" required defaultValue={editing?.pillar} placeholder="Contoh: Education" className="select" />
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Deskripsi</span>
                        <textarea
                            name="description"
                            rows={4}
                            defaultValue={editing?.description}
                            placeholder="Visual, konsep, atau arahan untuk konten ini"
                            className="select h-auto py-2"
                        />
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Aset yang dibutuhkan</span>
                        <input
                            name="assetsNeeded"
                            defaultValue={editing?.assetsNeeded}
                            placeholder="Contoh: In-house, tanpa foto"
                            className="select"
                        />
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Catatan untuk client</span>
                        <textarea
                            name="clientNote"
                            rows={3}
                            defaultValue={editing?.clientNote}
                            placeholder="Catatan atau pertimbangan yang perlu client ketahui"
                            className="select h-auto py-2"
                        />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p role="status" className="text-xs text-success-text">
                            {added}
                        </p>
                        {editing && (
                            <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="ml-auto h-10 rounded-lg border bg-card px-4 text-sm"
                            >
                                Batal
                            </button>
                        )}
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                        >
                            {editing ? "Simpan perubahan" : "Tambah pengajuan"}
                        </button>
                    </div>
                </form>
                )}

                <h3 className="mt-5 text-sm font-semibold">
                    Brief di plan ini ({sorted.length + movedCount} dari target {plan.count})
                </h3>
                {movedCount > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                        {movedCount} brief sudah disetujui dan pindah ke menu Preview Content.
                    </p>
                )}
                {sorted.length ? (
                    <ul className="mt-2 divide-y">
                        {sorted.map((item) => (
                            <li key={item.id} className="flex items-start gap-3 py-3">
                                <div className="w-24 shrink-0 text-xs">
                                    <p className="font-semibold">{dayLabel(item.date)}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.time}</p>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="break-words text-sm font-medium">{item.title}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {item.format} · {item.pillar} · {item.channel}
                                    </p>
                                    {item.description && (
                                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                                            {item.description}
                                        </p>
                                    )}
                                    {item.assetsNeeded && (
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Aset yang dibutuhkan: {item.assetsNeeded}
                                        </p>
                                    )}
                                    {item.clientNote && (
                                        <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                                            Catatan untuk client: {item.clientNote}
                                        </p>
                                    )}
                                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                                        {
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditing(item);
                                                    setDate(item.date);
                                                    setAdded("");
                                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                                }}
                                                className="text-xs font-medium text-primary hover:underline"
                                            >
                                                Edit brief
                                            </button>
                                        }
                                        <ConfirmDelete
                                            message={
                                                item.status === "Menunggu review"
                                                    ? "Hapus brief ini? Client sudah melihatnya."
                                                    : "Hapus brief ini?"
                                            }
                                            onConfirm={() => {
                                                if (editing?.id === item.id) setEditing(null);
                                                onDeleteItem(item.id);
                                            }}
                                        />
                                    </div>
                                    {item.revisionNote && (
                                        <div className="mt-2 rounded-xl bg-warning-tint p-3 text-xs text-warning-text">
                                            <p className="whitespace-pre-wrap break-words">
                                                <strong>Revisi dari client:</strong> {item.revisionNote}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditing(item);
                                                    setDate(item.date);
                                                    setAdded("");
                                                }}
                                                className="mt-2 font-semibold underline"
                                            >
                                                Perbaiki brief
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <span className="shrink-0 text-xs text-muted-foreground">{item.status}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Belum ada konten yang diajukan.</p>
                )}
            </section>
        </div>
    );
}
