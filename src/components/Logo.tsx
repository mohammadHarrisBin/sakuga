import Link from "next/link";
import { Play } from "lucide-react";

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Sakuga home"
      className={`group inline-flex shrink-0 items-center gap-2.5 ${className}`}
    >
      <span className="relative grid h-9 w-9 place-items-center rounded-[0.8rem] bg-gradient-to-br from-fuchsia-500 via-purple-500 to-violet-700 shadow-[0_8px_24px_-8px_rgba(192,132,252,0.9)] transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
        <Play className="ml-0.5 h-4 w-4 fill-white text-white" aria-hidden="true" />
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-400 ring-2 ring-[#0a0612]" />
      </span>
      <span className="font-brush text-[1.65rem] leading-none tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
        SAKUGA
      </span>
    </Link>
  );
}
