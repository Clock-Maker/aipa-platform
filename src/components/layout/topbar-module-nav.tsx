"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { moduleLinks } from "@/lib/constants";

export default function TopbarModuleNav() {
  const pathname = usePathname();

  return (
    <nav className="top-module-nav" aria-label="Modulos do sistema">
      {moduleLinks.map((link) => {
        const active = pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={clsx("top-module-link", active && "active")}
            aria-current={active ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
