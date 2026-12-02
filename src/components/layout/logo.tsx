import Image from "next/image";
import logo from "@/assets/haltev.png";

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <Image src={logo} alt="" width={40} height={40} className="size-10 shrink-0" loading="eager" />
      <span className={compact ? "sr-only" : "text-lg font-semibold"}>Haltev</span>
    </span>
  );
}
