"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card mx-auto my-12 max-w-md text-center">
      <h1 className="text-lg font-semibold">Terjadi kesalahan</h1>
      <p className="mt-2 text-sm text-muted-foreground">Halaman gagal dimuat.</p>
      <Button className="mt-4" onClick={reset}>Coba lagi</Button>
    </div>
  );
}
