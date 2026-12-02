// File asset demo disimpan di IndexedDB browser ini; localStorage hanya menyimpan keterangannya.
export type Asset = { id: string; name: string; type: string; size: number };

// SVG sengaja tidak diterima: bisa menjalankan skrip bila dibuka langsung.
export const ASSET_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "video/mp4",
    "video/webm",
    "video/quicktime",
];
export const ASSET_MAX_MB = 50;

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
    return new Promise<T>((resolve, reject) => {
        const open = indexedDB.open("haltev-demo-assets", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("files");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const db = open.result;
            const transaction = db.transaction("files", mode);
            const request = action(transaction.objectStore("files"));
            transaction.oncomplete = () => {
                db.close();
                resolve(request.result);
            };
            transaction.onabort = () => {
                db.close();
                reject(transaction.error);
            };
        };
    });
}

export async function saveAssets(files: File[]): Promise<Asset[]> {
    const invalid = files.find((file) => !ASSET_TYPES.includes(file.type) || file.size > ASSET_MAX_MB * 1024 * 1024);
    if (invalid) throw new Error(`${invalid.name}: hanya gambar atau video, maksimal ${ASSET_MAX_MB} MB.`);
    const assets: Asset[] = [];
    for (const file of files) {
        const asset = { id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size };
        try {
            await run("readwrite", (store) => store.put(file, asset.id));
        } catch {
            throw new Error(`${file.name} gagal disimpan. Penyimpanan browser mungkin penuh.`);
        }
        assets.push(asset);
    }
    return assets;
}

export const loadAsset = (id: string) => run<Blob | undefined>("readonly", (store) => store.get(id));
export const deleteAsset = (id: string) => run("readwrite", (store) => store.delete(id));
