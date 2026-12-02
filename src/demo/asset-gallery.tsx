"use client";

/* eslint-disable @next/next/no-img-element -- sumbernya blob URL lokal, bukan gambar yang bisa dioptimasi */
import { useEffect, useState } from "react";
import { loadAsset, type Asset } from "@/demo/assets";
import { ConfirmDelete } from "@/demo/confirm-delete";

export function AssetGallery({ assets, onRemove }: { assets?: Asset[]; onRemove?: (asset: Asset) => void }) {
    if (!assets?.length) return null;
    return (
        <ul className="mt-2 flex w-full flex-wrap gap-3">
            {assets.map((asset) => (
                <li key={asset.id} className="w-40 text-xs">
                    <AssetPreview asset={asset} />
                    <p className="mt-1 truncate text-muted-foreground" title={asset.name}>
                        {asset.name}
                    </p>
                    {onRemove && <ConfirmDelete message="Hapus file ini?" onConfirm={() => onRemove(asset)} />}
                </li>
            ))}
        </ul>
    );
}

function AssetPreview({ asset }: { asset: Asset }) {
    // undefined = masih dimuat, null = file tidak ada di browser ini.
    const [url, setUrl] = useState<string | null>();
    useEffect(() => {
        let objectUrl = "";
        let active = true;
        loadAsset(asset.id)
            .then((blob) => {
                if (!active) return;
                if (blob) objectUrl = URL.createObjectURL(blob);
                setUrl(objectUrl || null);
            })
            .catch(() => active && setUrl(null));
        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [asset.id]);

    const frame = "h-40 w-40 rounded-xl border bg-surface-2 object-contain";
    if (!url)
        return (
            <div className={`${frame} grid place-items-center p-3 text-center text-muted-foreground`}>
                {url === null ? "File tidak tersedia di browser ini" : "Memuat…"}
            </div>
        );
    if (asset.type.startsWith("video/")) return <video src={url} controls className={frame} />;
    return (
        <a href={url} target="_blank" rel="noreferrer" title="Buka ukuran penuh">
            <img src={url} alt={asset.name} className={frame} />
        </a>
    );
}
