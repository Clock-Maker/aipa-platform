"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { moduleLinks } from "@/lib/constants";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-brand">
          <p className="eyebrow">AIPA</p>
          <h2>Operational Core</h2>
          <p className="muted small" style={{ marginTop: 6 }}>
            Plataforma assistiva para apoio operacional em aviacao.
          </p>
        </div>

        <nav className="sidebar-nav" aria-label="Navegacao principal">
          {moduleLinks.map((link) => {
            const active = pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={clsx("nav-link", active && "active")}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <p>v1 Portfolio Base</p>
        <p className="muted small">AI Pilot Assistance Platform</p>
      </div>
    </aside>
  );
}
