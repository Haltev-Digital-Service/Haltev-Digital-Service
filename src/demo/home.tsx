"use client";

import { useSyncExternalStore } from "react";
import { ClientPortal } from "@/demo/client-portal";
import { DemoDashboard } from "@/demo/dashboard";
import { ADMIN_SESSION_KEY } from "@/demo/session";

const subscribe = () => () => {};

export function DemoHome() {
    const role = useSyncExternalStore(
        subscribe,
        () => localStorage.getItem(ADMIN_SESSION_KEY),
        () => undefined,
    );
    // Saat hidrasi sesi belum terbaca; jangan pasang dashboard admin dulu karena ia akan mengalihkan client.
    if (role === undefined) return null;
    // Tanpa sesi, DemoDashboard yang mengarahkan ke /login.
    return role === "client" ? <ClientPortal /> : <DemoDashboard />;
}
