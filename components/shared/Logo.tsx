import Link from "next/link";
import { Zap } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg font-semibold tracking-tight text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      <span className="grid size-8 rounded-tr-2xl rounded-bl-2xl place-items-center text-blue-700">
        <Zap aria-hidden="true" size={17} fill="currentColor" />
      </span>
      <span className="text-lg">QuickOrder</span>
    </Link>
  );
}
