"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onLogout = async () => {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
    setLoading(false);
  };

  return (
    <button type="button" className="button ghost" onClick={onLogout} disabled={loading}>
      {loading ? "Saindo..." : "Sair"}
    </button>
  );
}
