"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
    Activity,
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Bell,
    CalendarDays,
    Check,
    Eye,
    ChevronDown,
    Command,
    FileText,
    Filter,
    LayoutDashboard,
    LogOut,
    Menu,
    Plus,
    Search,
    Settings2,
    Sparkles,
    TrendingUp,
    Users,
    X,
} from "lucide-react";
import logo from "@/assets/haltev.png";
import { ADS_MAX, ADS_MIN, adsForRange } from "@/demo/ads-range";
import demoData from "@/demo/data.json";
import { PlanView, type Submission } from "@/demo/plan-view";
import { ADMIN_ACCOUNT, ADMIN_SESSION_KEY } from "@/demo/session";
import { deleteAsset, type Asset } from "@/demo/assets";
import { MetaAdsLive } from "@/features/meta-ads/components/meta-ads-live";
import { ConfirmDelete } from "@/demo/confirm-delete";
import { PreviewAdmin, type PreviewUpdate } from "@/demo/preview-admin";
import {
    CLIENT_ROLES,
    PREVIEW,
    isPreviewItem,
    packageStatus,
    useDemoStore,
    type ClientRole,
    type DemoAccount,
    type DemoItem,
    type DemoPlan,
} from "@/demo/store";

type Section = "Ringkasan" | "Client" | "Content Plan" | "Preview Content" | "Meta Ads" | "Pengaturan";
const nav: { name: Section; icon: typeof LayoutDashboard }[] = [
    { name: "Ringkasan", icon: LayoutDashboard },
    { name: "Client", icon: Users },
    { name: "Content Plan", icon: CalendarDays },
    { name: "Preview Content", icon: Eye },
    { name: "Meta Ads", icon: BarChart3 },
    { name: "Pengaturan", icon: Settings2 },
];
const statusTone: Record<string, string> = {
    "Menunggu review": "bg-warning-tint text-warning-text",
    "Brief disetujui": "bg-success-tint text-success-text",
    Disetujui: "bg-success-tint text-success-text",
    "Revisi diminta": "bg-warning-tint text-warning-text",
    [PREVIEW.todo]: "bg-surface-2 text-muted-foreground",
    [PREVIEW.waiting]: "bg-warning-tint text-warning-text",
    [PREVIEW.revision]: "bg-warning-tint text-warning-text",
    [PREVIEW.approved]: "bg-success-tint text-success-text",
    Produksi: "bg-info-tint text-info-text",
    Tayang: "bg-neutral-tint text-neutral-text",
    Draft: "bg-surface-2 text-muted-foreground",
};
const dateLabel = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00`));
const formatPlanDate = (date: string) =>
    new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(
        new Date(`${date}T12:00:00`),
    );
type DemoClient = (typeof demoData.clients)[number];
export type DetailRecord = { title: string; subtitle?: string; rows: { label: string; value: string }[] };

export function DemoDashboard() {
    const router = useRouter();
    const [sessionReady, setSessionReady] = useState(false);
    const [section, setSection] = useState<Section>("Ringkasan");
    const {
        accounts,
        setAccounts,
        clients,
        plans,
        items: contentItems,
        notifications: allNotifications,
        setClients,
        setPlans,
        setContentItems,
        setNotifications,
    } = useDemoStore();
    const [openPlanId, setOpenPlanId] = useState<string | null>(null);
    const [clientId, setClientId] = useState<string>("all");
    const [query, setQuery] = useState("");
    const [mobileNav, setMobileNav] = useState(false);
    const [profileMenu, setProfileMenu] = useState(false);
    const [createDialog, setCreateDialog] = useState<"client" | "plan" | "account" | null>(null);
    const [accountNotice, setAccountNotice] = useState<{
        email: string;
        password: string;
        client: string;
        role: ClientRole;
    } | null>(null);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [presetClient, setPresetClient] = useState<string | null>(null);
    const [editItemId, setEditItemId] = useState<string | null>(null);
    const [editing, setEditing] = useState<{ mode: "client" | "plan" | "account"; id: string } | null>(null);
    const [contentFilterOpen, setContentFilterOpen] = useState(false);
    const [contentFilter, setContentFilter] = useState({ status: "", format: "", channel: "" });
    const [detailRecord, setDetailRecord] = useState<DetailRecord | null>(null);
    useEffect(() => {
        if (localStorage.getItem(ADMIN_SESSION_KEY) !== "admin") router.replace("/login");
        else {
            const frame = window.requestAnimationFrame(() => setSessionReady(true));
            return () => window.cancelAnimationFrame(frame);
        }
    }, [router]);
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [createDialog, editing, openPlanId, editItemId]);
    const clientName = (id: string) => clients.find((client) => client.id === id)?.name ?? "Client";
    const items = contentItems.filter(
        (item) =>
            (clientId === "all" || item.clientId === clientId) &&
            `${item.title} ${clientName(item.clientId)} ${item.pillar}`.toLowerCase().includes(query.toLowerCase()),
    );
    const previewPackages = plans
        .filter((plan) => clientId === "all" || plan.clientId === clientId)
        .map((plan) => ({ plan, items: contentItems.filter((item) => item.planId === plan.id && isPreviewItem(item)) }))
        .filter(
            ({ plan, items: packageItems }) =>
                packageItems.length > 0 &&
                `${plan.title} ${clientName(plan.clientId)} ${packageItems.map((item) => item.title).join(" ")}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
        );
    const previewTodo = plans.filter((plan) => {
        const status = packageStatus(contentItems.filter((item) => item.planId === plan.id && isPreviewItem(item)));
        return status === PREVIEW.todo || status === PREVIEW.revision;
    }).length;
    const filterFields = [
        { key: "status", label: "Status" },
        { key: "format", label: "Format" },
        { key: "channel", label: "Platform" },
    ] as const;
    const listItems = items.filter((item) => !isPreviewItem(item)).filter((item) => filterFields.every(({ key }) => !contentFilter[key] || item[key] === contentFilter[key]));
    const activeFilters = filterFields.filter(({ key }) => contentFilter[key]).length + (clientId === "all" ? 0 : 1);
    const clientPlan = (id: string) =>
        plans.find((plan) => plan.clientId === id && plan.status !== "Draft") ??
        plans.find((plan) => plan.clientId === id) ?? {
            id: `empty-${id}`,
            clientId: id,
            title: "Belum ada content plan",
            periodStart: "",
            periodEnd: "",
            period: "Buat plan pertama",
            status: "Belum ada",
            count: 0,
            progress: 0,
        };
    const editRecord = createDialog
        ? undefined
        : editing?.mode === "client"
          ? clients.find((client) => client.id === editing.id)
          : editing?.mode === "plan"
            ? plans.find((plan) => plan.id === editing.id)
            : editing?.mode === "account"
              ? accounts.find((account) => account.email === editing.id)
              : undefined;
    const formMode = createDialog ?? (editRecord ? editing!.mode : null);
    const notifications = allNotifications.filter((notification) => !notification.clientId);
    const unreadNotifications = notifications.filter((notification) => !notification.read).length;
    const go = (name: Section) => {
        setSection(name);
        setMobileNav(false);
        setCreateDialog(null);
        setEditing(null);
        setOpenPlanId(null);
        setEditItemId(null);
        setPresetClient(null);
        setAccountNotice(null);
    };
    const addAccount = (input: Required<DemoAccount>) => {
        setAccounts((current) => [...current, input]);
        setAccountNotice({
            email: input.email,
            password: input.password,
            client: clientName(input.clientId),
            role: input.role,
        });
        setSection("Client");
        setCreateDialog(null);
        setPresetClient(null);
    };
    const addClient = (input: { name: string; category: string; contact: string; email: string }) => {
        const id = `client-${Date.now()}`;
        setClients((current) => [...current, { id, ...input, status: "Aktif", accent: "from-sky-400 to-blue-600" }]);
        setClientId(id);
        setSection("Client");
        setCreateDialog(null);
        setOpenPlanId(null);
        setNotifications((current) => [
            {
                id: `notice-${id}`,
                title: "Client berhasil ditambahkan",
                description: `${input.name} sekarang ada di workspace Haltev.`,
                time: "Baru saja",
                read: false,
            },
            ...current,
        ]);
    };
    const addPlan = (input: {
        clientId: string;
        title: string;
        periodStart: string;
        periodEnd: string;
        count: number;
        description: string;
    }) => {
        const id = `plan-${Date.now()}`;
        const plan = {
            id,
            clientId: input.clientId,
            title: input.title,
            period: `${formatPlanDate(input.periodStart)} – ${formatPlanDate(input.periodEnd)}`,
            periodStart: input.periodStart,
            periodEnd: input.periodEnd,
            status: "Draft",
            count: input.count,
            description: input.description,
            progress: 0,
        };
        setPlans((current) => [plan, ...current]);
        setClientId(input.clientId);
        setSection("Content Plan");
        setCreateDialog(null);
        setOpenPlanId(null);
        setNotifications((current) => [
            {
                id: `notice-${id}`,
                title: "Content plan berhasil dibuat",
                description: `${input.title} disimpan sebagai draft.`,
                time: "Baru saja",
                read: false,
            },
            ...current,
        ]);
    };
    // Client baru melihat brief setelah plan-nya dikirim dan briefnya bukan Draft.
    const visibleToClient = (item: DemoItem) =>
        item.status !== "Draft" && plans.find((plan) => plan.id === item.planId)?.status !== "Draft";
    const editBrief = (item: DemoItem) => {
        setEditItemId(item.id);
        setOpenPlanId(item.planId);
    };
    const notifyClient = (target: string, title: string, description: string) =>
        setNotifications((current) => [
            { id: `notice-client-${Date.now()}-${Math.random()}`, clientId: target, title, description, time: "Baru saja", read: false },
            ...current,
        ]);
    const dropAssets = (list: DemoItem[]) =>
        list.forEach((item) => item.assets?.forEach((asset) => void deleteAsset(asset.id).catch(() => {})));

    const updateClient = (id: string, input: { name: string; category: string; contact: string; email: string }) => {
        setClients((current) => current.map((client) => (client.id === id ? { ...client, ...input } : client)));
        setEditing(null);
    };
    const deleteClient = (id: string) => {
        dropAssets(contentItems.filter((item) => item.clientId === id));
        setContentItems((current) => current.filter((item) => item.clientId !== id));
        setPlans((current) => current.filter((plan) => plan.clientId !== id));
        setAccounts((current) => current.filter((account) => account.clientId !== id));
        setNotifications((current) => current.filter((notification) => notification.clientId !== id));
        setClients((current) => current.filter((client) => client.id !== id));
        if (clientId === id) setClientId("all");
    };
    const updatePlan = (
        id: string,
        input: { title: string; periodStart: string; periodEnd: string; count: number; description: string },
    ) => {
        const plan = plans.find((p) => p.id === id);
        if (!plan) return;
        // Setelah paket masuk Preview Content, periode dan target tidak bisa diubah lagi.
        if (contentItems.some((item) => item.planId === id && isPreviewItem(item)))
            input = { ...input, periodStart: plan.periodStart, periodEnd: plan.periodEnd, count: plan.count };
        // Periode atau target berubah pada plan yang sudah dikirim: client perlu menyetujui ulang.
        const scopeChanged =
            plan.periodStart !== input.periodStart || plan.periodEnd !== input.periodEnd || plan.count !== input.count;
        const needsReview = scopeChanged && plan.status !== "Draft";
        setPlans((current) =>
            current.map((p) =>
                p.id === id
                    ? {
                          ...p,
                          ...input,
                          period: `${formatPlanDate(input.periodStart)} – ${formatPlanDate(input.periodEnd)}`,
                          status: needsReview ? "Menunggu review" : p.status,
                          revisionNote: scopeChanged ? undefined : p.revisionNote,
                      }
                    : p,
            ),
        );
        if (plan.status !== "Draft")
            notifyClient(
                plan.clientId,
                needsReview ? "Content plan diubah, mohon review ulang" : "Content plan diperbarui",
                `${input.title} telah diperbarui oleh Haltev.`,
            );
        setEditing(null);
    };
    const deletePlan = (id: string) => {
        const plan = plans.find((p) => p.id === id);
        if (!plan) return;
        dropAssets(contentItems.filter((item) => item.planId === id));
        setContentItems((current) => current.filter((item) => item.planId !== id));
        setPlans((current) => current.filter((p) => p.id !== id));
        if (plan.status !== "Draft")
            notifyClient(plan.clientId, "Content plan dihapus", `${plan.title} dihapus oleh Haltev.`);
        if (openPlanId === id) setOpenPlanId(null);
    };
    const deleteItem = (id: string) => {
        const item = contentItems.find((i) => i.id === id);
        if (!item) return;
        dropAssets([item]);
        setContentItems((current) => current.filter((i) => i.id !== id));
        if (visibleToClient(item)) notifyClient(item.clientId, "Brief dihapus", `${item.title} dihapus oleh Haltev.`);
    };
    const updateAccount = (email: string, input: Required<DemoAccount>) => {
        const old = accounts.find((account) => account.email === email);
        if (!old) return;
        const password = input.password || old.password;
        setAccounts((current) => current.map((account) => (account.email === email ? { ...input, password } : account)));
        if (input.password)
            setAccountNotice({ email: input.email, password, client: clientName(input.clientId), role: input.role });
        setEditing(null);
    };
    const deleteAccount = (email: string) => setAccounts((current) => current.filter((account) => account.email !== email));

    const markNotificationRead = (id: string) =>
        setNotifications((current) =>
            current.map((notification) => (notification.id === id ? { ...notification, read: true } : notification)),
        );
    const markAllNotificationsRead = () =>
        setNotifications((current) =>
            current.map((notification) => (notification.clientId ? notification : { ...notification, read: true })),
        );
    const showDetails = (record: DetailRecord) => {
        setNotificationsOpen(false);
        setDetailRecord(record);
    };
    const showClientDetails = (client: (typeof demoData.clients)[number]) => {
        const plan = clientPlan(client.id);
        showDetails({
            title: client.name,
            subtitle: client.category,
            rows: [
                { label: "Status", value: client.status },
                { label: "Kontak", value: client.contact },
                { label: "Email", value: client.email },
                { label: "Content plan", value: plan.title },
                { label: "Periode plan", value: plan.period },
                { label: "Jumlah konten", value: String(plan.count) },
            ],
        });
    };
    const showItemDetails = (item: DemoItem) =>
        showDetails({
            title: item.title,
            subtitle: clientName(item.clientId),
            rows: [
                { label: "Tanggal tayang", value: formatPlanDate(item.date) },
                { label: "Waktu", value: item.time },
                { label: "Format", value: item.format },
                { label: "Kategori", value: item.pillar },
                ...(item.description ? [{ label: "Deskripsi", value: item.description }] : []),
                ...(item.assetsNeeded ? [{ label: "Aset yang dibutuhkan", value: item.assetsNeeded }] : []),
                ...(item.clientNote ? [{ label: "Catatan untuk client", value: item.clientNote }] : []),
                ...(item.goal ? [{ label: "Goals konten", value: item.goal }] : []),
                ...(item.caption ? [{ label: "Caption", value: item.caption }] : []),
                ...(item.linkUrl ? [{ label: "Link konten", value: item.linkUrl }] : []),
                { label: "Platform", value: item.channel },
                { label: "Status", value: item.status },
                ...(item.revisionNote ? [{ label: "Catatan revisi", value: item.revisionNote }] : []),
            ],
        });
    const openPlan = plans.find((plan) => plan.id === openPlanId);
    const addContent = (plan: (typeof demoData.plans)[number], input: Submission) => {
        const id = `content-${Date.now()}`;
        setContentItems((current) =>
            [...current, { id, clientId: plan.clientId, planId: plan.id, status: "Menunggu review", phase: "brief" as const, ...input }].sort(
                (x, y) => x.date.localeCompare(y.date),
            ),
        );
        setNotifications((current) => [
            {
                id: `notice-${id}`,
                title: "Konten berhasil diajukan",
                description: `${input.title} menunggu review.`,
                time: "Baru saja",
                read: false,
            },
            ...(plan.status === "Draft"
                ? []
                : [
                      {
                          id: `notice-client-${id}`,
                          clientId: plan.clientId,
                          title: "Brief baru dari Haltev",
                          description: `${input.title} menunggu persetujuan kamu.`,
                          time: "Baru saja",
                          read: false,
                      },
                  ]),
            ...current,
        ]);
    };
    const sendPlan = (plan: (typeof demoData.plans)[number]) => {
        setPlans((current) => current.map((p) => (p.id === plan.id ? { ...p, status: "Menunggu review", revisionNote: undefined } : p)));
        setNotifications((current) => [
            {
                id: `notice-send-${Date.now()}`,
                title: "Content plan dikirim ke client",
                description: `${plan.title} menunggu persetujuan client.`,
                time: "Baru saja",
                read: false,
            },
            {
                id: `notice-client-send-${Date.now()}`,
                clientId: plan.clientId,
                title: "Content plan baru dari Haltev",
                description: `${plan.title} menunggu persetujuan kamu.`,
                time: "Baru saja",
                read: false,
            },
            ...current,
        ]);
    };
    const updateContent = (itemId: string, input: Submission) => {
        const item = contentItems.find((i) => i.id === itemId);
        if (!item) return;
        setContentItems((current) =>
            current
                .map((i) =>
                    i.id === itemId
                        ? {
                              ...i,
                              ...input,
                              status: i.status === "Draft" ? "Draft" : "Menunggu review",
                              revisionNote: undefined,
                          }
                        : i,
                )
                .sort((x, y) => x.date.localeCompare(y.date)),
        );
        if (visibleToClient(item))
            notifyClient(item.clientId, "Brief diperbarui", `${input.title} menunggu persetujuan kamu.`);
    };
    // Preview Content: admin melengkapi seluruh konten dalam satu paket, lalu mengirim paketnya ke client.
    const savePreview = (updates: PreviewUpdate[]) =>
        setContentItems((current) =>
            current.map((i) => {
                const update = updates.find((u) => u.id === i.id);
                return update ? { ...i, ...update.patch, assets: [...(i.assets ?? []), ...update.assets] } : i;
            }),
        );
    const setPreviewAssets = (itemId: string, assets: Asset[]) =>
        setContentItems((current) => current.map((i) => (i.id === itemId ? { ...i, assets } : i)));
    // Setelah disetujui client: Produksi, lalu Tayang. Client diberi tahu di setiap langkah.
    const advancePreview = (itemId: string, status: string) => {
        const item = contentItems.find((i) => i.id === itemId);
        if (!item) return;
        setContentItems((current) => current.map((i) => (i.id === itemId ? { ...i, status } : i)));
        notifyClient(
            item.clientId,
            status === PREVIEW.live ? "Konten sudah tayang" : "Konten masuk produksi",
            status === PREVIEW.live ? `${item.title} sudah tayang.` : `${item.title} mulai diproduksi.`,
        );
    };
    const sendPackage = (planId: string) => {
        const plan = plans.find((p) => p.id === planId);
        if (!plan) return;
        setContentItems((current) =>
            current.map((i) =>
                i.planId === planId && (i.status === PREVIEW.todo || i.status === PREVIEW.revision)
                    ? { ...i, status: PREVIEW.waiting, revisionNote: undefined }
                    : i,
            ),
        );
        setPlans((current) => current.map((p) => (p.id === planId ? { ...p, previewNote: undefined } : p)));
        notifyClient(plan.clientId, "Preview konten siap direview", `Paket ${plan.title} menunggu persetujuan kamu.`);
    };
    const logout = () => {
        localStorage.removeItem(ADMIN_SESSION_KEY);
        router.replace("/login");
    };

    if (!sessionReady)
        return (
            <main className="grid min-h-svh place-items-center bg-background">
                <div
                    className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
                    aria-label="Memuat workspace"
                />
            </main>
        );

    return (
        <div className="min-h-svh bg-background text-foreground">
            <aside
                className={`${mobileNav ? "fixed inset-0 z-50 flex" : "hidden"} md:fixed md:inset-y-0 md:z-30 md:flex md:w-[248px] md:flex-col md:border-r md:bg-card`}
            >
                {mobileNav && (
                    <button
                        aria-label="Tutup navigasi"
                        onClick={() => setMobileNav(false)}
                        className="absolute inset-0 bg-slate-950/30 md:hidden"
                    />
                )}
                <div className="relative flex h-full w-[280px] flex-col overflow-y-auto border-r bg-card p-4 md:w-full md:border-0">
                    <div className="flex items-center gap-3 px-1 py-2">
                        <Image src={logo} alt="" width={40} height={40} className="size-10 shrink-0" loading="eager" />
                        <div>
                            <div className="font-semibold tracking-tight">haltev</div>
                            <div className="text-xs text-muted-foreground">Digital Service</div>
                        </div>
                        <button
                            className="ml-auto rounded-md p-2 text-muted-foreground md:hidden"
                            onClick={() => setMobileNav(false)}
                        >
                            <X size={18} />
                        </button>
                    </div>
                    <button className="mt-7 flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left shadow-card">
                        <div className="grid size-8 place-items-center rounded-lg bg-orange-50 text-orange-700">
                            <span className="text-xs font-bold">H</span>
                        </div>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">Haltev Studio</span>
                            <span className="block text-xs text-muted-foreground">Workspace Haltev Studio</span>
                        </span>
                        <ChevronDown size={15} className="text-muted-foreground" />
                    </button>
                    <div className="label-mono mb-2 mt-8 px-3 text-muted-foreground">WORKSPACE</div>
                    <nav className="space-y-1">
                        {nav.map(({ name, icon: Icon }) => (
                            <button
                                key={name}
                                onClick={() => go(name)}
                                className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors ${section === name ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"}`}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                {name}
                                {name === "Preview Content" && previewTodo > 0 && (
                                    <span className="ml-auto rounded-full bg-danger px-2 py-0.5 text-[11px] font-medium text-white">
                                        {previewTodo}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                    <div className="mt-8 flex items-center justify-between px-3">
                        <span className="label-mono text-muted-foreground">CLIENT AKTIF</span>
                        <button
                            title="Tambah client"
                            onClick={() => {
                                setCreateDialog("client");
                                setMobileNav(false);
                            }}
                            className="rounded-md p-1 text-muted-foreground hover:bg-surface-2"
                        >
                            <Plus size={15} />
                        </button>
                    </div>
                    <div className="mt-2 space-y-1">
                        {clients.map((client) => (
                            <button
                                key={client.id}
                                onClick={() => {
                                    setClientId(client.id);
                                    go("Ringkasan");
                                }}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${clientId === client.id ? "bg-surface-2 font-medium" : "text-muted-foreground hover:bg-surface-2"}`}
                            >
                                <span className={`size-2.5 rounded-full bg-gradient-to-br ${client.accent}`} />
                                <span className="flex-1 truncate">{client.name}</span>
                                <span className="text-xs text-muted-foreground">
                                    {contentItems.filter((i) => i.clientId === client.id).length}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-auto rounded-xl bg-surface-2 p-3">
                        <div className="flex items-center gap-2 text-xs font-medium">
                            <Sparkles size={15} className="text-primary" />
                            Haltev workspace
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                            Kelola client, content plan, konten, dan performa dalam satu tempat.
                        </p>
                        <button onClick={() => go("Pengaturan")} className="mt-2 text-xs font-medium text-primary">
                            Lihat pengaturan <ArrowRight size={12} className="inline" />
                        </button>
                    </div>
                    <div className="sticky -bottom-4 -mb-4 mt-3 bg-card pb-4 pt-2">
                        {profileMenu && (
                            <div className="absolute inset-x-0 bottom-full mb-2 rounded-xl border bg-card p-3 shadow-overlay">
                                <p className="truncate text-sm font-medium">Andrea Suryatanaya</p>
                                <p className="mt-1 text-xs text-muted-foreground">admin@haltev.local</p>
                                <p className="mt-2 text-xs text-muted-foreground">Admin Haltev</p>
                            </div>
                        )}
                        <div className="flex items-center gap-1">
                            <button
                                aria-expanded={profileMenu}
                                onClick={() => setProfileMenu((open) => !open)}
                                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-surface-2"
                            >
                                <div className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800">
                                    AS
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-medium">Andrea Suryatanaya</div>
                                    <div className="text-xs text-muted-foreground">Admin Haltev</div>
                                </div>
                                <ChevronDown
                                    size={15}
                                    className={`shrink-0 text-muted-foreground transition-transform ${profileMenu ? "rotate-180" : ""}`}
                                />
                            </button>
                            <button
                                title="Keluar"
                                aria-label="Keluar"
                                onClick={logout}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-2 text-danger-text transition hover:bg-danger-tint"
                            >
                                <LogOut size={16} />
                                <span className="text-xs font-medium">Keluar</span>
                            </button>
                        </div>
                    </div>
                </div>
            </aside>

            <div className="md:pl-[248px]">
                <header className="relative sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-8">
                    <button
                        className="rounded-lg p-2 hover:bg-surface-2 md:hidden"
                        aria-label="Buka navigasi"
                        onClick={() => setMobileNav(true)}
                    >
                        <Menu size={19} />
                    </button>
                    <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                        <span>Haltev Studio</span>
                        <span>/</span>
                        <span className="font-medium text-foreground">{section}</span>
                    </div>
                    <label className="ml-auto flex h-9 w-full max-w-[320px] items-center gap-2 rounded-lg border bg-card px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                        <Search size={16} />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Cari konten, client..."
                            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                        />
                        <kbd className="hidden rounded border bg-surface-2 px-1.5 py-0.5 text-[10px] sm:block">
                            <Command size={10} />
                        </kbd>
                    </label>
                    <button
                        onClick={() => setNotificationsOpen((open) => !open)}
                        className="relative rounded-lg border bg-card p-2.5 text-muted-foreground hover:text-foreground"
                        aria-label={`Notifikasi, ${unreadNotifications} belum dibaca`}
                        aria-expanded={notificationsOpen}
                    >
                        <Bell size={17} />
                        {unreadNotifications > 0 && (
                            <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-semibold text-white">
                                {unreadNotifications}
                            </span>
                        )}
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
                                        {unreadNotifications
                                            ? `${unreadNotifications} belum dibaca`
                                            : "Semua sudah dibaca"}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        disabled={!unreadNotifications}
                                        onClick={markAllNotificationsRead}
                                        className="text-xs font-medium text-primary disabled:text-muted-foreground"
                                    >
                                        Tandai dibaca
                                    </button>
                                    <button
                                        aria-label="Tutup notifikasi"
                                        onClick={() => setNotificationsOpen(false)}
                                        className="rounded p-1 text-muted-foreground hover:bg-surface-2"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            </div>
                            <div className="max-h-80 overflow-y-auto">
                                {notifications.length ? (
                                    notifications.map((notification) => (
                                        <button
                                            key={notification.id}
                                            onClick={() => {
                                                markNotificationRead(notification.id);
                                                showDetails({
                                                    title: notification.title,
                                                    subtitle: notification.time,
                                                    rows: [
                                                        { label: "Pesan", value: notification.description },
                                                        { label: "Status", value: "Sudah dibaca" },
                                                    ],
                                                });
                                            }}
                                            className={`flex w-full gap-3 border-b px-4 py-3 text-left last:border-0 hover:bg-surface-2 ${notification.read ? "opacity-70" : "bg-blue-50/50"}`}
                                        >
                                            <span
                                                className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.read ? "bg-border" : "bg-primary"}`}
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-medium">{notification.title}</span>
                                                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                                                    {notification.description}
                                                </span>
                                                <span className="mt-1 block text-[11px] text-muted-foreground">
                                                    {notification.time}
                                                </span>
                                            </span>
                                        </button>
                                    ))
                                ) : (
                                    <p className="p-8 text-center text-sm text-muted-foreground">
                                        Belum ada notifikasi.
                                    </p>
                                )}
                            </div>
                        </section>
                    )}
                    <div className="hidden size-9 place-items-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800 sm:grid">
                        AS
                    </div>
                </header>

                <main className="mx-auto max-w-[1440px] space-y-6 p-4 pb-24 md:p-8">
                    {formMode ? (
                        <CreateForm
                            key={`${formMode}-${editRecord ? editing?.id : "new"}`}
                            mode={formMode}
                            initial={editRecord}
                            clients={clients}
                            defaultClientId={presetClient ?? (clientId === "all" ? (clients[0]?.id ?? "") : clientId)}
                            onClose={() => {
                                setCreateDialog(null);
                                setEditing(null);
                                setPresetClient(null);
                            }}
                            accounts={accounts.filter((account) => account.email !== editing?.id || !editRecord)}
                            onCreateAccount={editRecord ? (input) => updateAccount(editing!.id, input) : addAccount}
                            onCreateClient={editRecord ? (input) => updateClient(editing!.id, input) : addClient}
                            scopeLocked={
                                !!editRecord &&
                                editing?.mode === "plan" &&
                                contentItems.some((item) => item.planId === editing.id && isPreviewItem(item))
                            }
                            onCreatePlan={editRecord ? (input) => updatePlan(editing!.id, input) : addPlan}
                        />
                    ) : openPlan ? (
                        <PlanView
                            key={`${openPlan.id}-${editItemId ?? ""}`}
                            initialEditId={editItemId}
                            plan={openPlan}
                            clientName={clientName(openPlan.clientId)}
                            items={contentItems.filter((item) => item.planId === openPlan.id && !isPreviewItem(item))}
                            locked={!["Draft", "Menunggu review", "Revisi diminta"].includes(openPlan.status)}
                            movedCount={contentItems.filter((item) => item.planId === openPlan.id && isPreviewItem(item)).length}
                            onSubmit={(input) => addContent(openPlan, input)}
                                onUpdate={updateContent}
                                onDeleteItem={deleteItem}
                                onSend={() => sendPlan(openPlan)}
                            onClose={() => {
                                    setOpenPlanId(null);
                                    setEditItemId(null);
                                }}
                        />
                    ) : (
                        <>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">
                                    {section === "Ringkasan" ? "Selamat pagi, Andrea" : section}
                                </h1>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {section === "Ringkasan"
                                        ? "Ini yang sedang terjadi di workspace kamu."
                                        : section === "Preview Content"
                                          ? "Lengkapi konten tiap paket content plan yang sudah disetujui, lalu kirim seluruh paketnya ke client."
                                          : `Kelola ${section.toLowerCase()} di workspace Haltev Studio.`}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <select
                                    aria-label="Pilih client"
                                    value={clientId}
                                    onChange={(e) => setClientId(e.target.value)}
                                    className="select h-9 w-auto min-w-36"
                                >
                                    <option value="all">Semua client</option>
                                    {clients.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                                {section !== "Preview Content" && (
                                <button
                                    onClick={() => setCreateDialog(section === "Client" ? "client" : "plan")}
                                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-white hover:bg-primary-hover"
                                >
                                    <Plus size={16} />
                                    <span className="hidden sm:inline">
                                        {section === "Client" ? "Tambah client" : "Buat content plan"}
                                    </span>
                                    <span className="sm:hidden">Tambah</span>
                                </button>
                                )}
                                {section === "Client" && (
                                    <button
                                        onClick={() => setCreateDialog("account")}
                                        className="inline-flex h-9 items-center gap-2 rounded-lg border bg-card px-3.5 text-sm font-medium hover:bg-surface-2"
                                    >
                                        <Plus size={16} />
                                        <span className="hidden sm:inline">Tambah akun client</span>
                                        <span className="sm:hidden">Akun</span>
                                    </button>
                                )}
                            </div>
                        </div>
                        {section === "Ringkasan" && (
                            <>
                                <section className="grid gap-4 sm:grid-cols-3">
                                    {[
                                        {
                                            label: "Client aktif",
                                            value: clients.length,
                                            note: "+1 bulan ini",
                                            icon: Users,
                                            color: "text-violet-600 bg-violet-50",
                                        },
                                        {
                                            label: "Konten bulan ini",
                                            value: "48",
                                            note: "di 3 content plan",
                                            icon: FileText,
                                            color: "text-blue-600 bg-blue-50",
                                        },
                                        {
                                            label: "Terjadwal minggu ini",
                                            value: "9",
                                            note: "2 sudah tayang",
                                            icon: CalendarDays,
                                            color: "text-emerald-600 bg-emerald-50",
                                        },
                                    ].map(({ label, value, note, icon: Icon, color }) => (
                                        <div key={label} className="rounded-2xl border bg-card p-5 shadow-card">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-muted-foreground">{label}</span>
                                                <span className={`grid size-9 place-items-center rounded-xl ${color}`}>
                                                    <Icon size={18} />
                                                </span>
                                            </div>
                                            <div className="mt-4 flex items-end justify-between">
                                                <span className="text-3xl font-semibold tracking-tight">{value}</span>
                                                <span className="mb-1 text-xs text-muted-foreground">{note}</span>
                                            </div>
                                        </div>
                                    ))}
                                </section>
                                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.8fr)]">
                                    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
                                        <div className="flex items-center justify-between border-b px-5 py-4">
                                            <div>
                                                <h2 className="font-semibold">Jadwal konten</h2>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Konten terbaru dari semua client
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => go("Content Plan")}
                                                className="text-sm font-medium text-primary"
                                            >
                                                Lihat semua <ArrowRight size={14} className="inline" />
                                            </button>
                                        </div>
                                        <div className="divide-y">
                                            {items.slice(0, 6).map((item) => (
                                                <ItemRow
                                                    key={item.id}
                                                    item={item}
                                                    client={clientName(item.clientId)}
                                                    onDetails={() => showItemDetails(item)}
                                                />
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => go("Content Plan")}
                                            className="w-full border-t py-3 text-sm font-medium text-muted-foreground hover:bg-surface-2"
                                        >
                                            Buka kalender konten <ArrowDown size={14} className="ml-1 inline" />
                                        </button>
                                    </section>
                                    <div className="space-y-5">
                                        <section className="rounded-2xl border bg-card p-5 shadow-card">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <h2 className="font-semibold">Aktivitas terbaru</h2>
                                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                                        Kabar dari workspace kamu
                                                    </p>
                                                </div>
                                                <Activity size={17} className="text-muted-foreground" />
                                            </div>
                                            <div className="mt-4 space-y-4">
                                                {demoData.activity.map((a) => (
                                                    <button
                                                        key={a.title}
                                                        onClick={() =>
                                                            showDetails({
                                                                title: a.title,
                                                                subtitle: a.when,
                                                                rows: [
                                                                    { label: "Aktivitas", value: a.detail },
                                                                    { label: "Pengguna", value: a.initials },
                                                                ],
                                                            })
                                                        }
                                                        className="flex w-full gap-3 text-left"
                                                    >
                                                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
                                                            {a.initials}
                                                        </span>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-sm font-medium">{a.title}</p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {a.detail}
                                                            </p>
                                                            <p className="mt-1 text-[11px] text-muted-foreground">
                                                                {a.when}
                                                            </p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </section>
                                    </div>
                                </div>
                                <section>
                                    <div className="mb-3 flex items-center justify-between">
                                        <div>
                                            <h2 className="font-semibold">Client kamu</h2>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Ringkasan progres content plan aktif
                                            </p>
                                        </div>
                                        <button onClick={() => go("Client")} className="text-sm font-medium text-primary">
                                            Semua client <ArrowRight size={14} className="inline" />
                                        </button>
                                    </div>
                                    <div className="grid gap-4 lg:grid-cols-3">
                                        {clients
                                            .filter((c) => clientId === "all" || c.id === clientId)
                                            .map((client) => (
                                                <ClientCard
                                                    key={client.id}
                                                    client={client}
                                                    plan={clientPlan(client.id)}
                                                    onClick={() => showClientDetails(client)}
                                                />
                                            ))}
                                    </div>
                                </section>
                            </>
                        )}
                        {section === "Client" && (
                            <>
                            <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                                {clients
                                    .filter(
                                        (c) =>
                                            (clientId === "all" || c.id === clientId) &&
                                            `${c.name} ${c.category} ${c.contact}`
                                                .toLowerCase()
                                                .includes(query.toLowerCase()),
                                    )
                                    .map((client) => (
                                        <div key={client.id}>
                                            <ClientCard
                                                client={client}
                                                plan={clientPlan(client.id)}
                                                onClick={() => showClientDetails(client)}
                                            />
                                            <div className="mt-2 flex flex-wrap items-center gap-3 px-1">
                                                <button
                                                    onClick={() => setEditing({ mode: "client", id: client.id })}
                                                    className="text-xs font-medium text-primary hover:underline"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setPresetClient(client.id);
                                                        setCreateDialog("account");
                                                    }}
                                                    className="text-xs font-medium text-primary hover:underline"
                                                >
                                                    Tambah akun
                                                </button>
                                                <ConfirmDelete
                                                    message={`Hapus ${client.name} beserta ${plans.filter((p) => p.clientId === client.id).length} plan, ${contentItems.filter((i) => i.clientId === client.id).length} konten, dan akun login-nya?`}
                                                    onConfirm={() => deleteClient(client.id)}
                                                />
                                            </div>
                                        </div>
                                    ))}
                            </section>
                            {accountNotice && (
                            <div role="status" className="rounded-2xl border border-success/20 bg-success-tint p-4 text-sm text-success-text">
                                <p className="font-medium">
                                    Akun {accountNotice.role} untuk {accountNotice.client} berhasil dibuat.
                                </p>
                                <p className="mt-1">
                                    Email: <strong>{accountNotice.email}</strong> · Password:{" "}
                                    <strong className="font-mono">{accountNotice.password}</strong>
                                </p>
                                <p className="mt-1 text-xs">Salin sekarang; password tidak ditampilkan lagi.</p>
                            </div>
                            )}
                            <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
                                <div className="border-b px-5 py-4">
                                    <h2 className="font-semibold">Akun client</h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Akun login yang dipakai client untuk mereview konten.
                                    </p>
                                </div>
                                <div className="divide-y">
                                    {accounts
                                        .filter(
                                            (account) =>
                                                (clientId === "all" || account.clientId === clientId) &&
                                                `${account.name} ${account.email} ${clientName(account.clientId)}`
                                                    .toLowerCase()
                                                    .includes(query.toLowerCase()),
                                        )
                                        .map((account) => (
                                            <div key={account.email} className="flex flex-wrap items-center gap-3 px-5 py-4">
                                                <span className="grid size-10 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                                    {account.name
                                                        .split(" ")
                                                        .map((word) => word[0])
                                                        .slice(0, 2)
                                                        .join("")
                                                        .toUpperCase()}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium">{account.name}</p>
                                                    <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                                                    {(account.contactPerson || account.phone) && (
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            Contact person: {account.contactPerson || "—"}
                                                            {account.phone ? ` · ${account.phone}` : ""}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="hidden rounded-full bg-surface-2 px-2.5 py-1 text-xs sm:block">
                                                    {clientName(account.clientId)}
                                                </span>
                                                <span className="min-w-16 text-right text-xs text-muted-foreground">
                                                    {account.role ?? "Staf"}
                                                </span>
                                                <span className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => setEditing({ mode: "account", id: account.email })}
                                                        className="text-xs font-medium text-primary hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <ConfirmDelete
                                                        message="Hapus akun ini? Pengguna tidak bisa masuk lagi."
                                                        onConfirm={() => deleteAccount(account.email)}
                                                    />
                                                </span>
                                            </div>
                                        ))}
                                    {accounts.length === 0 && (
                                        <p className="p-5 text-sm text-muted-foreground">Belum ada akun client.</p>
                                    )}
                                </div>
                            </section>
                            </>
                        )}
                        {section === "Content Plan" && (
                            <section>
                                <div className="mb-3">
                                    <h2 className="font-semibold">Daftar content plan</h2>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {plans.filter((plan) => clientId === "all" || plan.clientId === clientId).length}{" "}
                                        plan di workspace Haltev
                                    </p>
                                </div>
                                <div className="grid gap-3 lg:grid-cols-2">
                                    {plans
                                        .filter((plan) => clientId === "all" || plan.clientId === clientId)
                                        .map((plan) => (
                                            <article key={plan.id} className="rounded-2xl border bg-card p-5 shadow-card">
                                                <div className="flex items-start gap-3">
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                                                        <CalendarDays size={18} />
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="font-semibold">{plan.title}</h3>
                                                            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                                {plan.status}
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
                                                        {plan.count} konten direncanakan
                                                    </span>
                                                    <span className="font-medium">{plan.progress}%</span>
                                                </div>
                                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                                                    <div
                                                        className="h-full rounded-full bg-primary"
                                                        style={{ width: `${plan.progress}%` }}
                                                    />
                                                </div>
                                                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                                                    <button
                                                        onClick={() => setOpenPlanId(plan.id)}
                                                        className="text-xs font-medium text-primary hover:underline"
                                                    >
                                                        Lihat detail <ArrowRight size={13} className="ml-1 inline" />
                                                    </button>
                                                    <button
                                                        onClick={() => setEditing({ mode: "plan", id: plan.id })}
                                                        className="text-xs font-medium text-primary hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <ConfirmDelete
                                                        message={`Hapus plan ini beserta ${contentItems.filter((i) => i.planId === plan.id).length} brief di dalamnya?`}
                                                        onConfirm={() => deletePlan(plan.id)}
                                                    />
                                                </div>
                                            </article>
                                        ))}
                                </div>
                            </section>
                        )}
                        {section === "Content Plan" && (
                            <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                                    <div>
                                        <h2 className="font-semibold">
                                            Semua konten
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {listItems.length} konten ditemukan
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setContentFilterOpen((open) => !open)}
                                        aria-expanded={contentFilterOpen}
                                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-surface-2"
                                    >
                                        <Filter size={15} /> Filter{activeFilters ? ` (${activeFilters})` : ""}
                                    </button>
                                </div>
                                {contentFilterOpen && (
                                    <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
                                        <label className="flex items-center gap-2 text-xs">
                                            Client
                                            <select
                                                value={clientId}
                                                onChange={(event) => setClientId(event.target.value)}
                                                className="select h-9 w-auto"
                                            >
                                                <option value="all">Semua</option>
                                                {clients.map((client) => (
                                                    <option key={client.id} value={client.id}>
                                                        {client.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        {filterFields.map(({ key, label }) => (
                                            <label key={key} className="flex items-center gap-2 text-xs">
                                                {label}
                                                <select
                                                    value={contentFilter[key]}
                                                    onChange={(event) =>
                                                        setContentFilter((current) => ({
                                                            ...current,
                                                            [key]: event.target.value,
                                                        }))
                                                    }
                                                    className="select h-9 w-auto"
                                                >
                                                    <option value="">Semua</option>
                                                    {[...new Set(contentItems.filter((item) => !isPreviewItem(item)).map((item) => item[key]))].sort().map((option) => (
                                                        <option key={option}>{option}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        ))}
                                        <button
                                            onClick={() => {
                                                setContentFilter({ status: "", format: "", channel: "" });
                                                setClientId("all");
                                            }}
                                            className="text-xs font-medium text-primary"
                                        >
                                            Reset
                                        </button>
                                    </div>
                                )}
                                <div className="divide-y">
                                    {listItems.map((item) => (
                                        <ItemRow
                                            key={item.id}
                                            item={item}
                                            client={clientName(item.clientId)}
                                            onDetails={() => showItemDetails(item)}
                                            onEdit={plans.some((plan) => plan.id === item.planId) ? () => editBrief(item) : undefined}
                                        />
                                    ))}
                                </div>
                                {listItems.length === 0 && (
                                    <div className="p-12 text-center">
                                        <Check size={24} className="mx-auto text-success" />
                                        <p className="mt-3 font-medium">
                                            {activeFilters ? "Tidak ada konten yang cocok" : "Belum ada konten"}
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {activeFilters
                                                ? "Ubah atau reset filter untuk melihat konten lain."
                                                : "Konten yang diajukan akan muncul di sini."}
                                        </p>
                                    </div>
                                )}
                            </section>
                        )}
                        {section === "Preview Content" && (
                            <PreviewAdmin
                                packages={previewPackages}
                                clientName={clientName}
                                statusClass={(status) => statusTone[status] ?? "bg-surface-2"}
                                onSave={savePreview}
                                onAssets={setPreviewAssets}
                                onSend={sendPackage}
                                onStatus={advancePreview}
                                onDelete={deleteItem}
                            />
                        )}
                        {section === "Meta Ads" && (
                            <MetaAdsLive
                                onShowDetails={showDetails}
                                fallback={<MetaAdsView ads={demoData.metaAds} onShowDetails={showDetails} />}
                            />
                        )}
                        {section === "Pengaturan" && (
                            <section className="max-w-3xl rounded-2xl border bg-card p-5 shadow-card md:p-7">
                                <div className="flex items-start gap-4">
                                    <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
                                        <Sparkles size={20} />
                                    </span>
                                    <div>
                                        <h2 className="font-semibold">Preferensi workspace</h2>
                                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                            Data yang ditambahkan tersimpan di browser ini.
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                    {[
                                        { k: "Sumber data", v: "Data workspace" },
                                        { k: "Client", v: `${clients.length} workspace` },
                                        { k: "Content plan", v: `${plans.length} plan` },
                                        { k: "Konten terjadwal", v: `${contentItems.length} item konten` },
                                    ].map((x) => (
                                        <div key={x.k} className="rounded-xl bg-surface-2 p-4">
                                            <p className="text-xs text-muted-foreground">{x.k}</p>
                                            <p className="mt-1 font-medium">{x.v}</p>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-6 flex items-center gap-2 rounded-xl border border-success/20 bg-success-tint p-4 text-sm text-success-text">
                                    <Check size={17} /> Pengaturan workspace
                                </div>
                            </section>
                        )}
                        </>
                    )}
                    <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-xs text-muted-foreground">
                        <span>
                            Haltev Digital Service <span className="mx-1">·</span> Workspace Haltev Studio
                        </span>
                        <span>Content planning & performance</span>
                    </footer>
                    {detailRecord && <DetailDialog record={detailRecord} onClose={() => setDetailRecord(null)} />}
                </main>
            </div>
        </div>
    );
}

function CreateForm({
    mode,
    initial,
    scopeLocked,
    accounts,
    onCreateAccount,
    clients,
    defaultClientId,
    onClose,
    onCreateClient,
    onCreatePlan,
}: {
    mode: "client" | "plan" | "account";
    initial?: DemoClient | DemoPlan | DemoAccount;
    scopeLocked?: boolean;
    accounts: DemoAccount[];
    onCreateAccount: (input: Required<DemoAccount>) => void;
    clients: typeof demoData.clients;
    defaultClientId: string;
    onClose: () => void;
    onCreateClient: (input: { name: string; category: string; contact: string; email: string }) => void;
    onCreatePlan: (input: {
        clientId: string;
        title: string;
        periodStart: string;
        periodEnd: string;
        count: number;
        description: string;
    }) => void;
}) {
    const [error, setError] = useState("");
const isEdit = !!initial;
    const edited = initial as Partial<DemoClient & DemoPlan & DemoAccount> | undefined;
    const title = isEdit
        ? { client: "Edit client", plan: "Edit content plan", account: "Edit akun client" }[mode]
        : { client: "Tambah client", plan: "Buat content plan", account: "Tambah akun client" }[mode];
    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (mode === "account") {
            const email = String(form.get("email")).trim().toLowerCase();
            if (email === ADMIN_ACCOUNT.email || accounts.some((account) => account.email.toLowerCase() === email)) {
                setError("Email ini sudah dipakai akun lain.");
                return;
            }
            onCreateAccount({
                clientId: String(form.get("clientId")),
                name: String(form.get("name")).trim(),
                email,
                password: String(form.get("password")),
                role: String(form.get("role")) as ClientRole,
                contactPerson: String(form.get("contactPerson")).trim(),
                phone: String(form.get("phone")).trim(),
            });
            return;
        }
        if (mode === "plan" && String(form.get("periodEnd")) < String(form.get("periodStart"))) {
            setError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
            return;
        }
        if (mode === "client") {
            onCreateClient({
                name: String(form.get("name")).trim(),
                category: String(form.get("category")).trim(),
                contact: String(form.get("contact")).trim(),
                email: String(form.get("email")).trim(),
            });
            return;
        }
        onCreatePlan({
            clientId: String(form.get("clientId")),
            title: String(form.get("title")).trim(),
            periodStart: String(form.get("periodStart")),
            periodEnd: String(form.get("periodEnd")),
            count: Number(form.get("count")),
            description: String(form.get("description")).trim(),
        });
    }

    return (
        <div className="max-w-2xl">
            <button
                type="button"
                onClick={onClose}
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
                <ArrowLeft size={15} /> Kembali
            </button>
            <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {isEdit
                        ? "Ubah data lalu simpan."
                        : mode === "client"
                        ? "Tambahkan client ke workspace."
                        : mode === "account"
                          ? "Buat akun supaya client bisa masuk ke portal dan mereview konten."
                          : "Susun rencana konten baru untuk client."}
                </p>
                <form onSubmit={submit} className="mt-6 space-y-4">
                    {mode === "client" ? (
                        <>
                            <FormField label="Nama client">
                                <input name="name" required autoFocus defaultValue={edited?.name} placeholder="Nama client" className="select" />
                            </FormField>
                            <FormField label="Kategori bisnis">
                                <input name="category" required defaultValue={edited?.category} placeholder="Kategori bisnis" className="select" />
                            </FormField>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Nama kontak">
                                    <input name="contact" required defaultValue={edited?.contact} placeholder="Nama PIC" className="select" />
                                </FormField>
                                <FormField label="Email kontak">
                                    <input
                                        name="email"
                                        type="email"
                                        required
                                        defaultValue={edited?.email}
                                        placeholder="nama@client.id"
                                        className="select"
                                    />
                                </FormField>
                            </div>
                        </>
                    ) : mode === "account" ? (
                        <AccountFields
                            clients={clients}
                            defaultClientId={edited?.clientId ?? defaultClientId}
                            initial={initial as DemoAccount | undefined}
                        />
                    ) : (
                        <>
                            <FormField label="Client">
                                <select
                                    name="clientId"
                                    defaultValue={edited?.clientId ?? defaultClientId}
                                    required
                                    disabled={isEdit}
                                    className="select"
                                >
                                    {clients.map((client) => (
                                        <option key={client.id} value={client.id}>
                                            {client.name}
                                        </option>
                                    ))}
                                </select>
                                {isEdit && <input type="hidden" name="clientId" value={edited?.clientId} />}
                            </FormField>
                            <FormField label="Nama content plan">
                                <input
                                    name="title"
                                    required
                                    autoFocus
                                    defaultValue={edited?.title}
                                    placeholder="Nama content plan"
                                    className="select"
                                />
                            </FormField>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Tanggal mulai">
                                    <input
                                        name="periodStart"
                                        type="date"
                                        required
                                        readOnly={scopeLocked}
                                        defaultValue={edited?.periodStart ?? "2026-12-01"}
                                        className="select"
                                    />
                                </FormField>
                                <FormField label="Tanggal selesai">
                                    <input
                                        name="periodEnd"
                                        type="date"
                                        required
                                        readOnly={scopeLocked}
                                        defaultValue={edited?.periodEnd ?? "2026-12-31"}
                                        className="select"
                                    />
                                </FormField>
                            </div>
                            <FormField label="Deskripsi">
                                <textarea
                                    name="description"
                                    rows={4}
                                    defaultValue={edited?.description}
                                    placeholder="Tujuan, target audiens, tema, atau catatan untuk plan ini"
                                    className="select h-auto py-2"
                                />
                            </FormField>
                            {scopeLocked && (
                                <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted-foreground">
                                    Plan ini sudah disetujui dan masuk Preview Content, jadi periode dan target tidak
                                    bisa diubah.
                                </p>
                            )}
                            <FormField label="Target jumlah konten">
                                <input
                                    name="count"
                                    type="number"
                                    readOnly={scopeLocked}
                                    min="1"
                                    max="100"
                                    required
                                    defaultValue={edited?.count ?? 12}
                                    className="select"
                                />
                            </FormField>
                        </>
                    )}
                    {error && (
                        <p role="alert" className="rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger-text">
                            {error}
                        </p>
                    )}
                    <div className="flex justify-end gap-2 border-t pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 rounded-lg border px-4 text-sm font-medium hover:bg-surface-2"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                        >
                            {isEdit ? "Simpan perubahan" : mode === "client" ? "Simpan client" : mode === "account" ? "Buat akun" : "Buat content plan"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

function AccountFields({
    clients,
    defaultClientId,
    initial,
}: {
    clients: DemoClient[];
    defaultClientId: string;
    initial?: DemoAccount;
}) {
    const [clientId, setClientId] = useState(defaultClientId);
    const [password] = useState(() => crypto.randomUUID().replace(/-/g, "").slice(0, 10));
    const client = clients.find((candidate) => candidate.id === clientId);
    return (
        <>
            <FormField label="Client">
                <select
                    name="clientId"
                    value={clientId}
                    onChange={(event) => setClientId(event.target.value)}
                    required
                    className="select"
                >
                    {clients.map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                            {candidate.name}
                        </option>
                    ))}
                </select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nama pengguna">
                    <input key={`n-${clientId}`} name="name" required defaultValue={initial?.name ?? client?.contact} className="select" />
                </FormField>
                <FormField label="Email login">
                    <input
                        key={`e-${clientId}`}
                        name="email"
                        type="email"
                        required
                        defaultValue={initial?.email ?? client?.email}
                        className="select"
                    />
                </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Contact person">
                    <input
                        key={`c-${clientId}`}
                        name="contactPerson"
                        required
                        defaultValue={initial?.contactPerson ?? client?.contact}
                        placeholder="Nama PIC yang bisa dihubungi"
                        className="select"
                    />
                </FormField>
                <FormField label="No. telepon / WhatsApp">
                    <input name="phone" type="tel" defaultValue={initial?.phone} placeholder="08xxxxxxxxxx" className="select" />
                </FormField>
            </div>
            <FormField label="Role">
                <select name="role" defaultValue={initial?.role ?? "Staf"} className="select">
                    {CLIENT_ROLES.map((role) => (
                        <option key={role}>{role}</option>
                    ))}
                </select>
            </FormField>
            <p className="text-xs text-muted-foreground">
                Owner bisa menyetujui dan meminta revisi. Staf hanya bisa melihat dan meminta revisi.
            </p>
            <FormField label={initial ? "Password baru (kosongkan jika tidak diganti)" : "Password (minimal 8 karakter)"}>
                <input
                    name="password"
                    required={!initial}
                    minLength={8}
                    defaultValue={initial ? "" : password}
                    className="select font-mono"
                />
            </FormField>
            <p className="text-xs text-muted-foreground">
                Catat atau salin password ini dan berikan ke client. Setelah akun dibuat, password tidak ditampilkan lagi.
            </p>
        </>
    );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-sm font-medium">{label}</span>
            {children}
        </label>
    );
}

const rupiah = (value: number) => `Rp${new Intl.NumberFormat("id-ID").format(value)}`;

export function MetaAdsView({
    ads: base,
    onShowDetails,
}: {
    ads: typeof demoData.metaAds;
    onShowDetails: (record: DetailRecord) => void;
}) {
    const [range, setRange] = useState({ from: "2026-11-01", to: ADS_MAX });
    const [filterOpen, setFilterOpen] = useState(false);
    const [status, setStatus] = useState("");
    const [objective, setObjective] = useState("");
    const ads = adsForRange(base, range.from, range.to);
    const campaigns = ads.campaigns.filter(
        (campaign) => (!status || campaign.status === status) && (!objective || campaign.objective === objective),
    );
    // Tanggal kosong atau di luar data diabaikan; ujung yang lain ikut digeser agar rentang tetap sah.
    const pickDate = (edge: "from" | "to", value: string) => {
        if (!value || value < ADS_MIN || value > ADS_MAX) return;
        setRange((current) => {
            const next = { ...current, [edge]: value };
            return next.from <= next.to ? next : { from: value, to: value };
        });
    };
    const maxSpend = Math.max(...ads.daily.map((day) => day.spend));
    const metrics = [
        {
            label: "Total spend",
            value: rupiah(ads.summary.spend),
            note: `${ads.dayCount} hari`,
            icon: TrendingUp,
            tint: "bg-blue-50 text-blue-700",
        },
        {
            label: "Impressions",
            value: new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(
                ads.summary.impressions,
            ),
            note: `${new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(ads.summary.reach)} akun dijangkau`,
            icon: Users,
            tint: "bg-violet-50 text-violet-700",
        },
        {
            label: "Link clicks",
            value: new Intl.NumberFormat("id-ID").format(ads.summary.clicks),
            note: `CTR ${ads.summary.ctr}%`,
            icon: ArrowRight,
            tint: "bg-cyan-50 text-cyan-700",
        },
        {
            label: "Hasil",
            value: new Intl.NumberFormat("id-ID").format(ads.summary.results),
            note: `Biaya/hasil ${rupiah(ads.summary.costPerResult)}`,
            icon: TargetIcon,
            tint: "bg-emerald-50 text-emerald-700",
        },
        {
            label: "ROAS",
            value: `${ads.summary.roas}x`,
            note: "Return on ad spend",
            icon: BarChart3,
            tint: "bg-amber-50 text-amber-700",
        },
    ];

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                <div className="flex items-center gap-2">
                    <Sparkles size={17} />
                    <span>
                        <strong>Performa akun Meta Ads</strong> · Ringkasan performa pada periode terpilih.
                    </span>
                </div>
                <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium">{ads.period}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">Overview performa</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        Akun: {ads.accountName} <span className="mx-1">·</span>
                        {ads.accountId} <span className="mx-1">·</span>
                        {ads.currency}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <CalendarDays size={15} />
                    {(["from", "to"] as const).map((edge) => (
                        <input
                            key={edge}
                            type="date"
                            aria-label={edge === "from" ? "Dari tanggal" : "Sampai tanggal"}
                            min={ADS_MIN}
                            max={ADS_MAX}
                            value={range[edge]}
                            onChange={(event) => pickDate(edge, event.target.value)}
                            className="select h-9 w-auto"
                        />
                    ))}
                </div>
            </div>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {metrics.map(({ label, value, note, icon: Icon, tint }) => (
                    <button
                        key={label}
                        onClick={() =>
                            onShowDetails({
                                title: label,
                                subtitle: ads.accountName,
                                rows: [
                                    { label: "Nilai", value },
                                    { label: "Catatan", value: note },
                                    { label: "Periode", value: ads.period },
                                ],
                            })
                        }
                        className="rounded-2xl border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-raised"
                    >
                        <span className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">{label}</span>
                            <span className={`grid size-8 place-items-center rounded-lg ${tint}`}>
                                <Icon size={16} />
                            </span>
                        </span>
                        <span className="mt-4 block text-xl font-semibold tracking-tight">{value}</span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">{note}</span>
                    </button>
                ))}
            </section>
            <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.7fr)]">
                <div className="rounded-2xl border bg-card p-5 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h3 className="font-semibold">Spend & hasil harian</h3>
                            <p className="mt-1 text-xs text-muted-foreground">Maks. 7 hari terakhir dari rentang · nominal dalam rupiah</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success-tint px-2.5 py-1 text-xs font-medium text-success-text">
                            <TrendingUp size={13} /> Performa tumbuh
                        </span>
                    </div>
                    <div className="mt-6 flex h-48 items-end gap-2 border-b px-1 sm:gap-4">
                        {ads.daily.map((day) => (
                            <div
                                key={day.day}
                                className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                            >
                                <div className="relative flex h-[145px] w-full items-end justify-center">
                                    <div
                                        title={`${rupiah(day.spend)} · ${day.results} hasil`}
                                        className="w-full max-w-12 rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-400 transition-opacity group-hover:opacity-80"
                                        style={{ height: `${Math.max(8, (day.spend / maxSpend) * 100)}%` }}
                                    />
                                </div>
                                <span className="mb-2 text-[10px] text-muted-foreground sm:text-xs">{day.day}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                            <span className="mr-1.5 inline-block size-2 rounded-sm bg-primary" />
                            Spend
                        </span>
                        <span>Rata-rata {rupiah(Math.round(ads.summary.spend / ads.dayCount))}/hari</span>
                    </div>
                </div>
                <div className="rounded-2xl border bg-card p-5 shadow-card">
                    <h3 className="font-semibold">Ringkasan akun</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Angka gabungan semua kampanye</p>
                    <div className="mt-5 space-y-4">
                        {[
                            { label: "Cost per click", value: rupiah(ads.summary.cpc) },
                            { label: "Click-through rate", value: `${ads.summary.ctr}%` },
                            { label: "Cost per result", value: rupiah(ads.summary.costPerResult) },
                            { label: "Return on ad spend", value: `${ads.summary.roas}x` },
                        ].map((metric) => (
                            <div
                                key={metric.label}
                                className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                            >
                                <span className="text-sm text-muted-foreground">{metric.label}</span>
                                <span className="text-sm font-semibold">{metric.value}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-5 rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-800">
                        Kampanye menghasilkan <strong>{ads.summary.results.toLocaleString("id-ID")} hasil</strong>{" "}
                        dengan ROAS rata-rata <strong>{ads.summary.roas}x</strong>.
                    </div>
                </div>
            </section>
            <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
                    <div>
                        <h3 className="font-semibold">Kampanye</h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Pilih kampanye untuk membuka detail performa
                        </p>
                    </div>
                    <button
                        onClick={() => setFilterOpen((open) => !open)}
                        aria-expanded={filterOpen}
                        className="rounded-lg border px-3 py-2 text-xs text-muted-foreground hover:bg-surface-2"
                    >
                        <Filter size={14} className="mr-1 inline" />
                        Filter{status || objective ? ` (${[status, objective].filter(Boolean).join(", ")})` : ""}
                    </button>
                </div>
                {filterOpen && (
                    <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
                        {[
                            { name: "Status", value: status, set: setStatus, key: "status" as const },
                            { name: "Tujuan", value: objective, set: setObjective, key: "objective" as const },
                        ].map((filter) => (
                            <label key={filter.key} className="flex items-center gap-2 text-xs">
                                {filter.name}
                                <select
                                    value={filter.value}
                                    onChange={(event) => filter.set(event.target.value)}
                                    className="select h-9 w-auto"
                                >
                                    <option value="">Semua</option>
                                    {[...new Set(base.campaigns.map((campaign) => campaign[filter.key]))].map((option) => (
                                        <option key={option}>{option}</option>
                                    ))}
                                </select>
                            </label>
                        ))}
                        <button
                            onClick={() => {
                                setStatus("");
                                setObjective("");
                            }}
                            className="text-xs font-medium text-primary"
                        >
                            Reset
                        </button>
                    </div>
                )}
                {campaigns.length === 0 && (
                    <p className="p-5 text-sm text-muted-foreground">Tidak ada kampanye yang cocok dengan filter.</p>
                )}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-surface-2 text-xs text-muted-foreground">
                            <tr>
                                {[
                                    "Kampanye",
                                    "Status",
                                    "Spend",
                                    "Impressions",
                                    "CTR",
                                    "Hasil",
                                    "Biaya/hasil",
                                    "ROAS",
                                ].map((label) => (
                                    <th key={label} className="px-4 py-3 font-medium">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {campaigns.map((campaign) => (
                                <tr
                                    key={campaign.name}
                                    onClick={() =>
                                        onShowDetails({
                                            title: campaign.name,
                                            subtitle: campaign.objective,
                                            rows: [
                                                { label: "Status", value: campaign.status },
                                                { label: "Budget harian", value: `${rupiah(campaign.budget)}/hari` },
                                                { label: "Spend", value: rupiah(campaign.spend) },
                                                {
                                                    label: "Impressions",
                                                    value: campaign.impressions.toLocaleString("id-ID"),
                                                },
                                                {
                                                    label: "Link clicks",
                                                    value: campaign.clicks.toLocaleString("id-ID"),
                                                },
                                                { label: "CTR", value: `${campaign.ctr}%` },
                                                { label: "Hasil", value: campaign.results.toLocaleString("id-ID") },
                                                { label: "Biaya per hasil", value: rupiah(campaign.costPerResult) },
                                                { label: "ROAS", value: `${campaign.roas}x` },
                                            ],
                                        })
                                    }
                                    className="cursor-pointer hover:bg-surface-2/70"
                                >
                                    <td className="px-4 py-3.5">
                                        <p className="font-medium">{campaign.name}</p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {campaign.objective} · budget {rupiah(campaign.budget)}/hari
                                        </p>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${campaign.status === "Aktif" ? "bg-success-tint text-success-text" : "bg-surface-2 text-muted-foreground"}`}
                                        >
                                            {campaign.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5 whitespace-nowrap">{rupiah(campaign.spend)}</td>
                                    <td className="px-4 py-3.5">{campaign.impressions.toLocaleString("id-ID")}</td>
                                    <td className="px-4 py-3.5">{campaign.ctr}%</td>
                                    <td className="px-4 py-3.5">{campaign.results}</td>
                                    <td className="px-4 py-3.5 whitespace-nowrap">{rupiah(campaign.costPerResult)}</td>
                                    <td className="px-4 py-3.5 font-semibold">{campaign.roas}x</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
            <section>
                <div className="mb-3">
                    <h3 className="font-semibold">Iklan terbaik</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Kreatif dengan hasil terbaik pada periode ini</p>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                    {ads.topAds.map((ad, i) => (
                        <button
                            key={ad.name}
                            onClick={() =>
                                onShowDetails({
                                    title: ad.name,
                                    subtitle: ad.campaign,
                                    rows: [
                                        { label: "Hasil", value: String(ad.results) },
                                        { label: "Biaya per hasil", value: rupiah(ad.costPerResult) },
                                        { label: "ROAS", value: `${ad.roas}x` },
                                    ],
                                })
                            }
                            className="flex gap-3 rounded-2xl border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-raised"
                        >
                            <span
                                className={`grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${ad.tone} text-sm font-bold text-white`}
                            >
                                0{i + 1}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold">{ad.name}</span>
                                <span className="mt-1 block truncate text-xs text-muted-foreground">{ad.campaign}</span>
                                <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                    <span>
                                        <strong>{ad.results}</strong> hasil
                                    </span>
                                    <span>
                                        <strong>{rupiah(ad.costPerResult)}</strong>/hasil
                                    </span>
                                    <span className="font-semibold text-success-text">{ad.roas}x ROAS</span>
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
}

function TargetIcon({ size = 16 }: { size?: number }) {
    return (
        <span className="text-[15px] font-bold leading-none" style={{ fontSize: size }}>
            ◎
        </span>
    );
}

function ItemRow({
    item,
    client,
    onDetails,
    onEdit,
}: {
    item: (typeof demoData.items)[number];
    client: string;
    onDetails: () => void;
    onEdit?: () => void;
}) {
    return (
        <div className="flex items-center gap-3 px-5 py-3.5">
            <div className="hidden min-w-12 text-center sm:block">
                <p className="text-sm font-semibold">{dateLabel(item.date)}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{item.time}</p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                <FileText size={17} />
            </span>
            <div className="min-w-0 flex-1">
                <button
                    onClick={onDetails}
                    className="block max-w-full truncate text-left text-sm font-medium hover:text-primary"
                >
                    {item.title}
                </button>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                    {client}
                    <span className="mx-1.5">·</span>
                    {item.format}
                    <span className="mx-1.5">·</span>
                    {item.pillar}
                </p>
            </div>
            <span className="hidden text-xs text-muted-foreground lg:block">{item.channel}</span>
            <span
                className={`hidden whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${statusTone[item.status] ?? "bg-surface-2"}`}
            >
                {item.status}
            </span>
            {onEdit && !["Produksi", "Tayang"].includes(item.status) && (
                <button
                    onClick={onEdit}
                    className="h-8 shrink-0 rounded-lg border px-3 text-xs font-medium text-primary hover:bg-surface-2"
                    aria-label={`Edit ${item.title}`}
                >
                    Edit
                </button>
            )}
            <button
                onClick={onDetails}
                className="grid size-8 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:bg-surface-2 hover:text-primary"
                aria-label={`Detail ${item.title}`}
                title="Lihat detail"
            >
                <ArrowRight size={15} />
            </button>
        </div>
    );
}

export function DetailDialog({ record, onClose }: { record: DetailRecord; onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-[80] grid place-items-center p-4">
            <button
                aria-label="Tutup detail"
                onClick={onClose}
                className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            />
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="detail-dialog-title"
                className="relative w-full max-w-lg overflow-hidden rounded-2xl border bg-card shadow-overlay"
            >
                <div className="flex items-start justify-between gap-4 border-b p-5">
                    <div>
                        <p className="label-mono text-primary">INFORMASI</p>
                        <h2 id="detail-dialog-title" className="mt-1 text-lg font-semibold">
                            {record.title}
                        </h2>
                        {record.subtitle && <p className="mt-1 text-sm text-muted-foreground">{record.subtitle}</p>}
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Tutup"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-surface-2"
                    >
                        <X size={17} />
                    </button>
                </div>
                <dl className="divide-y px-5">
                    {record.rows.map((row) => (
                        <div
                            key={row.label}
                            className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] gap-3 py-3"
                        >
                            <dt className="text-sm text-muted-foreground">{row.label}</dt>
                            <dd className="break-words text-right text-sm font-medium">{row.value || "—"}</dd>
                        </div>
                    ))}
                </dl>
                <div className="flex justify-end border-t p-4">
                    <button
                        onClick={onClose}
                        className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                    >
                        Tutup detail
                    </button>
                </div>
            </section>
        </div>
    );
}

function ClientCard({
    client,
    plan,
    onClick,
}: {
    client: (typeof demoData.clients)[number];
    plan: (typeof demoData.plans)[number];
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className="rounded-2xl border bg-card p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-raised"
        >
            <div className="flex items-start gap-3">
                <span
                    className={`grid size-11 place-items-center rounded-xl bg-gradient-to-br ${client.accent} text-sm font-bold text-white`}
                >
                    {client.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                        <span className="truncate font-semibold">{client.name}</span>
                        <span className="size-1.5 rounded-full bg-success" />
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                        {client.category} · {client.contact}
                    </span>
                </span>
                <ArrowRight size={17} className="text-muted-foreground" />
            </div>
            <div className="mt-5 border-t pt-4">
                <div className="flex items-start justify-between gap-2">
                    <span className="text-xs text-muted-foreground">CONTENT PLAN AKTIF</span>
                    <span className="rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-medium text-success-text">
                        {plan.status}
                    </span>
                </div>
                <p className="mt-2 truncate text-sm font-medium">{plan.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                    {plan.period} <span className="mx-1">·</span>
                    {plan.count} konten
                </p>
                <div className="mt-4 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${plan.progress}%` }} />
                    </div>
                    <span className="text-xs font-medium">{plan.progress}%</span>
                </div>
            </div>
        </button>
    );
}
