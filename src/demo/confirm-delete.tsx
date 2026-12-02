"use client";

import { useState } from "react";

// Konfirmasi hapus di tempat (tanpa popup): tombol berubah menjadi pertanyaan "Ya, hapus / Batal".
export function ConfirmDelete({
    message,
    onConfirm,
    label = "Hapus",
}: {
    message: string;
    onConfirm: () => void;
    label?: string;
}) {
    const [open, setOpen] = useState(false);
    if (!open)
        return (
            <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-danger-text hover:underline">
                {label}
            </button>
        );
    return (
        <span
            role="alert"
            className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-danger-tint px-3 py-2 text-xs text-danger-text"
        >
            {message}
            <button type="button" onClick={onConfirm} className="font-semibold underline">
                Ya, hapus
            </button>
            <button type="button" onClick={() => setOpen(false)} className="font-medium">
                Batal
            </button>
        </span>
    );
}
