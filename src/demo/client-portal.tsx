"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Bell,
    CalendarDays,
    Check,
    Eye,
    LayoutDashboard,
    ListChecks,
    LogOut,
} from "lucide-react";
import logo from "@/assets/haltev.png";
import { AssetGallery } from "@/demo/asset-gallery";
import { DetailDialog, MetaAdsView, type DetailRecord } from "@/demo/dashboard";
import demoData from "@/demo/data.json";
import { MetaAdsLive } from "@/features/meta-ads/components/meta-ads-live";
import { ADMIN_SESSION_KEY, CLIENT_EMAIL_KEY } from "@/demo/session";
import {
    PREVIEW,
    isPreviewItem,
    packageStatus,
    useDemoStore,
    type DemoAccount,
    type DemoItem as Item,
    type DemoPlan as Plan,
} from "@/demo/store";

type Section = "Ringkasan" | "Content Plan" | "Preview Content" | "Perlu Review" | "Meta Ads";

const NAV: { name: Section; icon: typeof LayoutDashboard }[] = [
    { name: "Ringkasan", icon: LayoutDashboard },
    { name: "Content Plan", icon: CalendarDays },
    { name: "Preview Content", icon: Eye },
    { name: "Perlu Review", icon: ListChecks },
    { name: "Meta Ads", icon: BarChart3 },
];

const fullDate = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
        new Date(`${date}T12:00:00`),
    );
const dayLabel = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" }).format(
        new Date(`${date}T12:00:00`),
    );

export function ClientPortal() {
    const router = useRouter();
    const { accounts } = useDemoStore();
    const [email] = useState(() => localStorage.getItem(CLIENT_EMAIL_KEY));
    const account = accounts.find((candidate) => candidate.email === email);
    useEffect(() => {
        if (account) return;
        localStorage.removeItem(ADMIN_SESSION_KEY);
        router.replace("/login");
    }, [account, router]);
    return account ? <ClientWorkspace account={account} /> : null;
}

function ClientWorkspace({ account }: { account: DemoAccount }) {
    const router = useRouter();
    const { clients, plans, items, notifications, setPlans, setContentItems, setNotifications } = useDemoStore();
    const [section, setSection] = useState<Section>("Ringkasan");
    const [openPlanId, setOpenPlanId] = useState<string | null>(null);
    const [openPackageId, setOpenPackageId] = useState<string | null>(null);
    const [detail, setDetail] = useState<DetailRecord | null>(null);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    // Client hanya melihat miliknya sendiri; plan Draft belum dikirim oleh admin.
    const myPlans = plans.filter((plan) => plan.clientId === account.clientId && plan.status !== "Draft");
    // Brief di plan yang belum dikirim (Draft) belum terlihat oleh client.
    const myItems = items.filter(
        (item) =>
            item.clientId === account.clientId &&
            item.status !== "Draft" &&
            (!item.planId || myPlans.some((plan) => plan.id === item.planId)),
    );
    const pendingPlans = myPlans.filter((plan) => plan.status === "Menunggu review");
    // Konten dikerjakan dan direview sebagai satu paket (satu content plan).
    const myPackages = myPlans
        .map((plan) => ({
            plan,
            items: myItems
                .filter((item) => item.planId === plan.id && isPreviewItem(item))
                .sort((x, y) => `${x.date} ${x.time}`.localeCompare(`${y.date} ${y.time}`)),
        }))
        .filter((pkg) => pkg.items.length > 0);
    // Paket baru terlihat setelah Haltev melengkapi dan mengirimnya.
    const visiblePackages = myPackages.filter((pkg) => packageStatus(pkg.items) !== PREVIEW.todo);
    const pendingPackages = visiblePackages.filter((pkg) => packageStatus(pkg.items) === PREVIEW.waiting);
    const preparing = myPackages.length - visiblePackages.length;
    const pendingCount = pendingPlans.length + pendingPackages.length;
    const openPackage = visiblePackages.find((pkg) => pkg.plan.id === openPackageId);
    const openPlan = myPlans.find((plan) => plan.id === openPlanId);
    const openPlanItems = myItems.filter((item) => item.planId === openPlanId);
    const planTitle = (id: string) => plans.find((plan) => plan.id === id)?.title ?? "—";

    const role = account.role ?? "Staf";
    // Hanya Owner yang menyetujui; Staf bisa melihat dan meminta revisi.
    const canApprove = role === "Owner";
    const clientLabel = clients.find((client) => client.id === account.clientId)?.name ?? "Client";
    const myNotifications = notifications.filter((n) => n.clientId === account.clientId);
    const unread = myNotifications.filter((n) => !n.read).length;
    const markRead = (id?: string) =>
        setNotifications((current) =>
            current.map((n) =>
                n.clientId === account.clientId && (!id || n.id === id) ? { ...n, read: true } : n,
            ),
        );
    const go = (name: Section) => {
        setSection(name);
        setOpenPlanId(null);
        setOpenPackageId(null);
    };
    const notify = (title: string, description: string) =>
        setNotifications((current) => [
            { id: `notice-${Date.now()}`, title, description, time: "Baru saja", read: false },
            ...current,
        ]);
    const approvePlan = (plan: Plan) => {
        if (!canApprove) return;
        setPlans((current) => current.map((p) => (p.id === plan.id ? { ...p, status: "Disetujui", revisionNote: undefined } : p)));
        // Seluruh paket kembali ke Haltev di Preview Content untuk dilengkapi (asset, caption, goals, dan lainnya).
        setContentItems((current) =>
            current.map((i) =>
                i.planId === plan.id && !isPreviewItem(i) && i.status !== "Draft"
                    ? { ...i, phase: "preview" as const, status: PREVIEW.todo, revisionNote: undefined }
                    : i,
            ),
        );
        notify("Content plan disetujui", `${account.name} menyetujui ${plan.title}. Seluruh konten pindah ke Preview Content untuk dilengkapi.`);
    };
    const revisePlan = (plan: Plan, note: string) => {
        setPlans((current) =>
            current.map((p) => (p.id === plan.id ? { ...p, status: "Revisi diminta", revisionNote: note } : p)),
        );
        notify("Revisi content plan diminta", `${plan.title}: ${note}`);
    };
    const approvePackage = (plan: Plan) => {
        if (!canApprove) return;
        setContentItems((current) =>
            current.map((i) => (i.planId === plan.id && i.status === PREVIEW.waiting ? { ...i, status: PREVIEW.approved } : i)),
        );
        notify("Preview konten disetujui", `${account.name} menyetujui paket ${plan.title}.`);
    };
    const revisePackage = (plan: Plan, note: string) => {
        setContentItems((current) =>
            current.map((i) => (i.planId === plan.id && i.status === PREVIEW.waiting ? { ...i, status: PREVIEW.revision } : i)),
        );
        setPlans((current) => current.map((p) => (p.id === plan.id ? { ...p, previewNote: note } : p)));
        notify("Revisi preview konten diminta", `${plan.title}: ${note}`);
    };
    const logout = () => {
        localStorage.removeItem(ADMIN_SESSION_KEY);
        router.replace("/login");
    };

    const planCard = (plan: Plan) => (
        <article key={plan.id} className="rounded-2xl border bg-card p-5 shadow-card">
            <h3 className="font-semibold">{plan.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
                {plan.period} · {plan.count} konten · {plan.status}
            </p>
            {plan.description && (
                <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">
                    {plan.description}
                </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => setOpenPlanId(plan.id)} className="text-xs font-medium text-primary hover:underline">
                    Lihat detail <ArrowRight size={13} className="ml-1 inline" />
                </button>
                {canApprove && plan.status === "Menunggu review" && (
                    <ApproveButton label="Setujui content plan" onClick={() => approvePlan(plan)} />
                )}
                {plan.status === "Menunggu review" && (
                    <RevisionForm onSubmit={(note) => revisePlan(plan, note)} />
                )}
            </div>
            <RevisionNote note={plan.revisionNote} />
        </article>
    );

    const previewCard = (item: Item, index: number) => (
        <article key={item.id} className="rounded-2xl border bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-lg font-semibold">
                    {String(index + 1).padStart(2, "0")}. {item.format} – {fullDate(item.date)}
                </h3>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium">{item.status}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
                {item.title} · {item.channel} · Jam {item.time} WIB
            </p>
            {item.goal && (
                <p className="mt-3 whitespace-pre-wrap break-words text-sm">
                    <strong className="text-primary">Goals Konten:</strong> {item.goal}
                </p>
            )}
            {item.caption && (
                <div className="mt-3 overflow-hidden rounded-xl border">
                    <p className="bg-primary px-3 py-2 text-sm font-semibold text-white">Caption</p>
                    <p className="whitespace-pre-wrap break-words bg-surface-2 p-3 text-sm">{item.caption}</p>
                </div>
            )}
            {item.linkUrl && (
                <p className="mt-3 break-all text-sm">
                    <strong>Link Konten:</strong>{" "}
                    {/^https?:\/\//i.test(item.linkUrl) ? (
                        <a href={item.linkUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                            {item.linkUrl}
                        </a>
                    ) : (
                        item.linkUrl
                    )}
                </p>
            )}
            <AssetGallery assets={item.assets} />
            <RevisionNote note={item.revisionNote} />
        </article>
    );

    const packageActions = (pkg: { plan: Plan; items: Item[] }) =>
        packageStatus(pkg.items) === PREVIEW.waiting && (
            <>
                {canApprove && <ApproveButton label="Setujui preview paket" onClick={() => approvePackage(pkg.plan)} />}
                <RevisionForm
                    key={pkg.plan.id}
                    label="Ajukan revisi paket"
                    onSubmit={(note) => revisePackage(pkg.plan, note)}
                />
            </>
        );
    const packageCard = (pkg: { plan: Plan; items: Item[] }) => (
        <article key={pkg.plan.id} className="rounded-2xl border bg-card p-5 shadow-card">
            <h3 className="font-semibold">{pkg.plan.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
                {pkg.plan.period} · {pkg.items.length} konten · {packageStatus(pkg.items)}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                    onClick={() => setOpenPackageId(pkg.plan.id)}
                    className="text-xs font-medium text-primary hover:underline"
                >
                    Lihat detail <ArrowRight size={13} className="ml-1 inline" />
                </button>
                {packageActions(pkg)}
            </div>
            {packageStatus(pkg.items) === PREVIEW.revision && <RevisionNote note={pkg.plan.previewNote} />}
        </article>
    );

    const itemList = (list: Item[], empty: string) => (
        <div className="divide-y rounded-2xl border bg-card shadow-card">
            {list.length === 0 && <p className="p-5 text-sm text-muted-foreground">{empty}</p>}
            {list.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <div className="w-24 shrink-0 text-xs">
                        <p className="font-semibold">{dayLabel(item.date)}</p>
                        <p className="mt-0.5 text-muted-foreground">{item.time}</p>
                    </div>
                    <div className="min-w-40 flex-1">
                        <p className="break-words text-sm font-medium">{item.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {item.format} · {item.pillar} · {item.channel}
                        </p>
                        {item.description && (
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                                {item.description}
                            </p>
                        )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                        {item.status === PREVIEW.todo ? "Disetujui · konten sedang disiapkan" : item.status}
                    </span>
                    <RevisionNote note={item.revisionNote} />
                    {item.assetsNeeded && (
                        <p className="w-full text-xs text-muted-foreground">Aset yang dibutuhkan: {item.assetsNeeded}</p>
                    )}
                    {item.clientNote && (
                        <p className="w-full whitespace-pre-wrap break-words rounded-xl border border-primary/30 p-3 text-xs">
                            <strong>Catatan untuk {clientLabel}:</strong> {item.clientNote}
                        </p>
                    )}
                    <details className="w-full">
                        <summary className="cursor-pointer text-xs font-medium text-primary">Detail brief</summary>
                        <DataGrid
                            rows={[
                                ["Judul", item.title],
                                ["Content plan", planTitle(item.planId)],
                                ["Tanggal tayang", fullDate(item.date)],
                                ["Waktu", item.time],
                                ["Format", item.format],
                                ["Kategori", item.pillar],
                                ["Deskripsi", item.description || "—"],
                                ["Aset yang dibutuhkan", item.assetsNeeded || "—"],
                                ["Catatan untuk client", item.clientNote || "—"],
                                ["Platform", item.channel],
                                ["Status", item.status],
                            ]}
                        />
                    </details>
                </div>
            ))}
        </div>
    );

    return (
        <div className="min-h-svh bg-background text-foreground">
            <aside className="fixed inset-y-0 z-30 hidden w-[248px] flex-col overflow-y-auto border-r bg-card p-4 md:flex">
                <div className="flex items-center gap-3 px-1 py-2">
                    <Image src={logo} alt="" width={40} height={40} className="size-10 shrink-0" loading="eager" />
                    <div>
                        <div className="font-semibold tracking-tight">haltev</div>
                        <div className="text-xs text-muted-foreground">Portal Client</div>
                    </div>
                </div>
                <nav className="mt-8 space-y-1">
                    {NAV.map(({ name, icon: Icon }) => (
                        <button
                            key={name}
                            onClick={() => go(name)}
                            className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm ${section === name ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-surface-2"}`}
                        >
                            <Icon size={18} strokeWidth={1.8} />
                            {name}
                            {name === "Perlu Review" && pendingCount > 0 && (
                                <span className="ml-auto rounded-full bg-danger px-2 py-0.5 text-[11px] font-medium text-white">
                                    {pendingCount}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="mt-auto pt-4">
                    <p className="truncate px-2 text-sm font-medium">{account.name}</p>
                    <p className="px-2 text-xs text-muted-foreground">{role} · {clientLabel}</p>
                    <button
                        onClick={logout}
                        className="mt-2 flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-danger-text hover:bg-danger-tint"
                    >
                        <LogOut size={16} /> Keluar
                    </button>
                </div>
            </aside>

            <div className="md:pl-[248px]">
                <header className="sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-8">
                    <span className="flex items-center gap-2 text-sm font-semibold md:hidden">
                        <Image src={logo} alt="" width={32} height={32} className="size-8" /> Portal Client
                    </span>
                    <button
                        onClick={() => setNotificationsOpen((open) => !open)}
                        className="relative ml-auto rounded-lg border bg-card p-2.5 text-muted-foreground hover:text-foreground"
                        aria-label={`Notifikasi, ${unread} belum dibaca`}
                        aria-expanded={notificationsOpen}
                    >
                        <Bell size={17} />
                        {unread > 0 && (
                            <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-semibold text-white">
                                {unread}
                            </span>
                        )}
                    </button>
                    <button onClick={logout} className="flex items-center gap-1 text-xs font-medium text-danger-text md:hidden">
                        <LogOut size={16} /> Keluar
                    </button>
                    {notificationsOpen && (
                        <section
                            aria-label="Daftar notifikasi"
                            className="absolute right-4 top-[calc(100%-4px)] z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border bg-card shadow-overlay"
                        >
                            <div className="flex items-center justify-between border-b px-4 py-3">
                                <div>
                                    <h2 className="text-sm font-semibold">Notifikasi</h2>
                                    <p className="text-xs text-muted-foreground">
                                        {unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}
                                    </p>
                                </div>
                                <button
                                    disabled={!unread}
                                    onClick={() => markRead()}
                                    className="text-xs font-medium text-primary disabled:text-muted-foreground"
                                >
                                    Tandai dibaca
                                </button>
                            </div>
                            <div className="max-h-80 overflow-y-auto">
                                {myNotifications.length === 0 && (
                                    <p className="p-8 text-center text-sm text-muted-foreground">Belum ada notifikasi.</p>
                                )}
                                {myNotifications.map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => {
                                            markRead(n.id);
                                            setNotificationsOpen(false);
                                            setDetail({
                                                title: n.title,
                                                subtitle: n.time,
                                                rows: [{ label: "Keterangan", value: n.description }],
                                            });
                                        }}
                                        className={`block w-full border-b px-4 py-3 text-left last:border-0 hover:bg-surface-2 ${n.read ? "opacity-70" : "bg-blue-50/50"}`}
                                    >
                                        <span className="block text-sm font-medium">{n.title}</span>
                                        <span className="mt-0.5 block text-xs text-muted-foreground">{n.description}</span>
                                        <span className="mt-1 block text-[11px] text-muted-foreground">{n.time}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}
                </header>
                <main
                    className={`mx-auto space-y-6 p-4 pb-24 md:p-8 ${section === "Meta Ads" ? "max-w-[1440px]" : "max-w-4xl"}`}
                >
                    {openPackage ? (
                        <>
                            <button
                                onClick={() => setOpenPackageId(null)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                                <ArrowLeft size={15} /> Kembali
                            </button>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h1 className="text-2xl font-semibold tracking-tight">{openPackage.plan.title}</h1>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {openPackage.plan.period} · {openPackage.items.length} konten ·{" "}
                                        {packageStatus(openPackage.items)}
                                    </p>
                                </div>
                                {packageActions(openPackage)}
                            </div>
                            {packageStatus(openPackage.items) === PREVIEW.revision && (
                                <RevisionNote note={openPackage.plan.previewNote} />
                            )}
                            <div className="grid gap-4">{openPackage.items.map(previewCard)}</div>
                        </>
                    ) : openPlan ? (
                        <>
                            <button
                                onClick={() => setOpenPlanId(null)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                                <ArrowLeft size={15} /> Kembali
                            </button>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h1 className="text-2xl font-semibold tracking-tight">{openPlan.title}</h1>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {openPlan.period} · {openPlan.status}
                                    </p>
                                </div>
                                {canApprove && openPlan.status === "Menunggu review" && (
                                    <ApproveButton label="Setujui content plan" onClick={() => approvePlan(openPlan)} />
                                )}
                                {openPlan.status === "Menunggu review" && (
                                    <RevisionForm
                                        key={openPlan.id}
                                        label="Ajukan revisi content plan"
                                        onSubmit={(note) => revisePlan(openPlan, note)}
                                    />
                                )}
                                <RevisionNote note={openPlan.revisionNote} />
                            </div>
                            <section className="rounded-2xl border bg-card p-5 shadow-card">
                                <h2 className="font-semibold">Detail content plan</h2>
                                {openPlan.description && (
                                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                                        {openPlan.description}
                                    </p>
                                )}
                                <DataGrid
                                    rows={[
                                        ["Tanggal mulai", fullDate(openPlan.periodStart)],
                                        ["Tanggal selesai", fullDate(openPlan.periodEnd)],
                                        ["Status", openPlan.status],
                                        ["Progres", `${openPlan.progress}%`],
                                        ["Target konten", String(openPlan.count)],
                                        ["Brief diterima", String(openPlanItems.length)],
                                        [
                                            "Menunggu review",
                                            String(openPlanItems.filter((i) => i.status === "Menunggu review").length),
                                        ],
                                    ]}
                                />
                            </section>
                            <h2 className="font-semibold">Daftar brief</h2>
                            {itemList(openPlanItems, "Belum ada brief di plan ini.")}
                        </>
                    ) : (
                        <>
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {section === "Ringkasan" ? `Halo, ${account.name}` : section}
                            </h1>
                            {!canApprove && (
                                <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground shadow-card">
                                    Akun kamu berperan sebagai Staf: bisa melihat dan meminta revisi, sedangkan
                                    persetujuan hanya bisa dilakukan oleh Owner.
                                </p>
                            )}
                            {section === "Ringkasan" && (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {[
                                            { label: "Perlu review", value: pendingCount, to: "Perlu Review" as const },
                                            { label: "Content plan", value: myPlans.length, to: "Content Plan" as const },
                                        ].map((card) => (
                                            <button
                                                key={card.label}
                                                onClick={() => go(card.to)}
                                                className="rounded-2xl border bg-card p-5 text-left shadow-card hover:shadow-raised"
                                            >
                                                <span className="text-sm text-muted-foreground">{card.label}</span>
                                                <span className="mt-3 block text-3xl font-semibold">{card.value}</span>
                                            </button>
                                        ))}
                                    </div>
                                    <h2 className="font-semibold">Jadwal konten</h2>
                                    {itemList(myItems, "Belum ada konten.")}
                                </>
                            )}
                            {section === "Content Plan" && (
                                <div className="grid gap-3 lg:grid-cols-2">
                                    {myPlans.length ? (
                                        myPlans.map(planCard)
                                    ) : (
                                        <p className="text-sm text-muted-foreground">Belum ada content plan dikirim.</p>
                                    )}
                                </div>
                            )}
                            {section === "Meta Ads" && (
                                <MetaAdsLive
                                    key={account.clientId}
                                    clientId={account.clientId}
                                    onShowDetails={setDetail}
                                    fallback={
                                        account.clientId === "bestkids" ? (
                                            <MetaAdsView ads={demoData.clientMetaAds} onShowDetails={setDetail} />
                                        ) : (
                                            <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground shadow-card">
                                                Akun Meta Ads untuk {clientLabel} belum dihubungkan. Hubungi tim Haltev.
                                            </p>
                                        )
                                    }
                                />
                            )}
                            {section === "Preview Content" && (
                                <>
                                    <p className="text-sm text-muted-foreground">
                                        Paket konten dari Haltev berdasarkan content plan yang sudah kamu setujui.
                                        {preparing > 0 && ` ${preparing} paket sedang disiapkan.`}
                                    </p>
                                    {visiblePackages.length ? (
                                        <div className="grid gap-3 lg:grid-cols-2">{visiblePackages.map(packageCard)}</div>
                                    ) : (
                                        <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground shadow-card">
                                            Belum ada paket yang dikirim. Paket muncul setelah Haltev melengkapi konten
                                            dari content plan yang sudah kamu setujui.
                                        </p>
                                    )}
                                </>
                            )}
                            {section === "Perlu Review" && (
                                <>
                                    <h2 className="font-semibold">Content plan</h2>
                                    {pendingPlans.length ? (
                                        <div className="grid gap-3 lg:grid-cols-2">{pendingPlans.map(planCard)}</div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Tidak ada content plan yang menunggu.
                                        </p>
                                    )}
                                    <h2 className="font-semibold">Preview konten</h2>
                                    {pendingPackages.length ? (
                                        <div className="grid gap-3 lg:grid-cols-2">{pendingPackages.map(packageCard)}</div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Tidak ada preview yang menunggu.
                                        </p>
                                    )}
                                </>
                            )}
                        </>
                    )}
                    {detail && <DetailDialog record={detail} onClose={() => setDetail(null)} />}
                </main>
            </div>
            <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t bg-card md:hidden">
                {NAV.map(({ name, icon: Icon }) => (
                    <button
                        key={name}
                        onClick={() => go(name)}
                        className={`flex flex-col items-center justify-center gap-1 text-[11px] ${section === name ? "font-medium text-primary" : "text-muted-foreground"}`}
                    >
                        <Icon size={19} />
                        {name === "Perlu Review" && pendingCount > 0 ? `${name} (${pendingCount})` : name}
                    </button>
                ))}
            </nav>
        </div>
    );
}

function DataGrid({ rows }: { rows: [string, string][] }) {
    return (
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {rows.map(([label, value]) => (
                <div key={label} className="rounded-xl bg-surface-2 p-3">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
                </div>
            ))}
        </dl>
    );
}


function RevisionForm({ label = "Ajukan revisi", onSubmit }: { label?: string; onSubmit: (note: string) => void }) {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState("");
    if (!open)
        return (
            <button
                onClick={() => setOpen(true)}
                className="h-9 rounded-lg border px-3 text-xs font-medium hover:bg-surface-2"
            >
                {label}
            </button>
        );
    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                if (note.trim()) onSubmit(note.trim());
            }}
            className="w-full space-y-2 rounded-xl bg-surface-2 p-3"
        >
            <label className="block space-y-1.5">
                <span className="text-xs font-medium">Catatan revisi</span>
                <textarea
                    required
                    autoFocus
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Jelaskan bagian yang perlu diperbaiki"
                    className="select h-auto py-2"
                />
            </label>
            <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border px-3 text-xs">
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={!note.trim()}
                    className="h-9 rounded-lg bg-primary px-3 text-xs font-medium text-white disabled:opacity-50"
                >
                    Kirim revisi
                </button>
            </div>
        </form>
    );
}

function RevisionNote({ note }: { note?: string }) {
    if (!note) return null;
    return (
        <p className="mt-2 w-full whitespace-pre-wrap break-words rounded-xl bg-warning-tint p-3 text-xs text-warning-text">
            <strong>Catatan revisi:</strong> {note}
        </p>
    );
}

function ApproveButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-white hover:bg-primary-hover"
        >
            <Check size={14} /> {label}
        </button>
    );
}
