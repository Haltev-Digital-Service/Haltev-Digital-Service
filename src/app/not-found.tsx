import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Data tidak ada, atau Anda tidak punya akses.</p>
        <Link href="/" className="mt-4 inline-block text-sm text-primary underline">Kembali ke beranda</Link>
      </div>
    </main>
  );
}
