"use client";

import { useSyncExternalStore } from "react";
import type { Asset } from "@/demo/assets";
import demoData from "@/demo/data.json";
import { CLIENT_ACCOUNT } from "@/demo/session";

// Data demo disimpan di localStorage supaya akun admin dan client melihat data yang sama di browser ini.
const KEY = "haltev-demo-data-v1";
const CHANGE = "haltev-demo-data-change";

export type DemoPlan = (typeof demoData.plans)[number] & {
    revisionNote?: string;
    description?: string;
    previewNote?: string;
};
// Alur konten: fase "brief" (diajukan, menunggu persetujuan client) lalu, setelah disetujui, fase "preview"
// (admin melengkapi asset dan caption, lalu client menyetujui atau meminta revisi).
export type ItemPhase = "brief" | "preview";
export const PREVIEW = {
    todo: "Perlu dilengkapi",
    waiting: "Preview menunggu review",
    revision: "Preview revisi diminta",
    approved: "Preview disetujui",
    production: "Produksi",
    live: "Tayang",
} as const;
export type DemoItem = (typeof demoData.items)[number] & {
    revisionNote?: string;
    assets?: Asset[];
    description?: string;
    phase?: ItemPhase;
    assetsNeeded?: string;
    clientNote?: string;
    goal?: string;
    caption?: string;
    linkUrl?: string;
};
export const isPreviewItem = (item: DemoItem) => item.phase === "preview";
export const isItemComplete = (item: DemoItem) =>
    !!item.caption?.trim() && ((item.assets?.length ?? 0) > 0 || !!item.linkUrl?.trim());
export const EDITABLE_PREVIEW: string[] = [PREVIEW.todo, PREVIEW.revision];

// Konten dikerjakan dan direview sebagai satu paket (satu content plan). Status paket dihitung dari kontennya.
export const PACKAGE_RUNNING = "Berjalan";
export function packageStatus(items: DemoItem[]): string {
    if (items.length === 0) return "";
    const has = (status: string) => items.some((item) => item.status === status);
    if (has(PREVIEW.revision)) return PREVIEW.revision;
    if (has(PREVIEW.todo)) return PREVIEW.todo;
    if (has(PREVIEW.waiting)) return PREVIEW.waiting;
    if (items.every((item) => item.status === PREVIEW.live)) return PREVIEW.live;
    if (items.some((item) => item.status === PREVIEW.production || item.status === PREVIEW.live)) return PACKAGE_RUNNING;
    return PREVIEW.approved;
}

// Data lama tanpa fase: "Brief disetujui" kini berarti "perlu dilengkapi" di Preview Content.
function normalizeItem(item: DemoItem): DemoItem {
    if (item.phase) return item;
    if (item.status === "Brief disetujui") return { ...item, phase: "preview", status: PREVIEW.todo };
    if (item.status === "Produksi" || item.status === "Tayang") return { ...item, phase: "preview" };
    return { ...item, phase: "brief" };
}

export const CLIENT_ROLES = ["Owner", "Staf"] as const;
export type ClientRole = (typeof CLIENT_ROLES)[number];
// role kosong atau role lama (Reviewer, Viewer) diperlakukan sebagai Staf.
export type DemoAccount = { email: string; password: string; name: string; clientId: string;
    role?: ClientRole;
    contactPerson?: string;
    phone?: string;
};

const seed = {
    accounts: [
        {
            email: CLIENT_ACCOUNT.email,
            password: CLIENT_ACCOUNT.password,
            name: CLIENT_ACCOUNT.name,
            clientId: CLIENT_ACCOUNT.clientId,
            role: "Owner",
        },
    ] as DemoAccount[],
    clients: demoData.clients,
    plans: demoData.plans as DemoPlan[],
    items: (demoData.items as DemoItem[]).map(normalizeItem),
    notifications: demoData.notifications,
};
type DemoState = typeof seed;

let cachedRaw: string | null = null;
let cached: DemoState = seed;

function read(): DemoState {
    const raw = localStorage.getItem(KEY);
    if (raw !== cachedRaw) {
        cachedRaw = raw;
        try {
            const stored: Partial<DemoState> = raw ? JSON.parse(raw) : {};
            cached = {
                ...seed,
                ...stored,
                items: (stored.items ?? seed.items).map(normalizeItem),
                accounts: (stored.accounts ?? seed.accounts).map((account) => ({
                    ...account,
                    role: CLIENT_ROLES.find((role) => role === account.role) ?? (account.email === CLIENT_ACCOUNT.email ? "Owner" : "Staf"),
                })),
            };
        } catch {
            cached = seed;
        }
    }
    return cached;
}

function subscribe(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(CHANGE, onChange);
    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(CHANGE, onChange);
    };
}

function update<K extends keyof DemoState>(key: K, next: (current: DemoState[K]) => DemoState[K]) {
    const state = read();
    localStorage.setItem(KEY, JSON.stringify({ ...state, [key]: next(state[key]) }));
    window.dispatchEvent(new Event(CHANGE));
}

export const readAccounts = () => read().accounts;
const setAccounts = (next: (current: DemoState["accounts"]) => DemoState["accounts"]) => update("accounts", next);
const setClients = (next: (current: DemoState["clients"]) => DemoState["clients"]) => update("clients", next);
const setPlans = (next: (current: DemoState["plans"]) => DemoState["plans"]) => update("plans", next);
const setContentItems = (next: (current: DemoState["items"]) => DemoState["items"]) => update("items", next);
const setNotifications = (next: (current: DemoState["notifications"]) => DemoState["notifications"]) =>
    update("notifications", next);

export function useDemoStore() {
    const state = useSyncExternalStore(subscribe, read, () => seed);
    return { ...state, setAccounts, setClients, setPlans, setContentItems, setNotifications };
}
