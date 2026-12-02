export type ErrorCode = "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION" | "CONFLICT" | "INTERNAL";

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } };

// Kode yang dilempar trigger/fungsi database.
const DB_ERRORS: Record<string, [ErrorCode, string]> = {
  ITEM_TIDAK_DITEMUKAN: ["NOT_FOUND", "Konten tidak ditemukan."],
  STATUS_BERUBAH: ["CONFLICT", "Status konten sudah berubah. Muat ulang halaman."],
  VERSI_USANG: ["CONFLICT", "Konten sudah diperbarui. Tinjau versi terbaru dulu."],
  TAHAP_BELUM_DIDUKUNG: ["CONFLICT", "Tahap review ini belum tersedia."],
  TIDAK_BISA_DIURUNGKAN: ["CONFLICT", "Persetujuan ini sudah tidak bisa diurungkan."],
  UNDANGAN_TIDAK_BERLAKU: ["NOT_FOUND", "Undangan tidak berlaku atau bukan untuk email ini."],
  SUDAH_TERDAFTAR: ["CONFLICT", "Akun ini sudah terdaftar di sebuah client."],
};

/** Ubah error database (termasuk yang dibungkus Drizzle) menjadi AppError. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  let current = error as { message?: string; code?: string; cause?: unknown } | undefined;
  while (current) {
    const known = Object.keys(DB_ERRORS).find((key) => current?.message === key);
    if (known) return new AppError(...DB_ERRORS[known]);
    if (current.code === "42501") return new AppError("FORBIDDEN", "Anda tidak punya akses untuk aksi ini.");
    if (current.code === "23505") return new AppError("CONFLICT", "Data yang sama sudah ada.");
    if (current.code === "23503") return new AppError("CONFLICT", "Data ini masih dipakai di tempat lain.");
    current = current.cause as typeof current;
  }
  console.error(error);
  return new AppError("INTERNAL", "Terjadi kesalahan. Coba lagi.");
}
