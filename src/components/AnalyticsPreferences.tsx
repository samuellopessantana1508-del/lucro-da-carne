"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ga4PreferenceChanged, getGa4Preference, setGa4Preference, trackGa4Page,
} from "@/lib/ga4";
import { trackBlogCalculator } from "@/lib/tracking";

function subscribe(callback: () => void) {
  window.addEventListener(ga4PreferenceChanged, callback);
  return () => window.removeEventListener(ga4PreferenceChanged, callback);
}

export default function AnalyticsPreferences() {
  const pathname = usePathname();
  const preference = useSyncExternalStore(subscribe, getGa4Preference, () => undefined);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (preference !== "yes") return;
    trackGa4Page(pathname);
    if (pathname === "/calculadora") trackBlogCalculator("blog_calculator_view");
  }, [pathname, preference]);

  function choose(allowed: boolean) {
    setGa4Preference(allowed ? "yes" : "no");
    setEditing(false);
  }

  return (
    <div className="text-sm">
      <button type="button" className="font-medium text-[#4A0F14] underline" onClick={() => setEditing(true)}>
        Preferências de medição
      </button>
      {(editing || preference === null) && (
        <aside aria-label="Medição opcional" className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-2xl rounded-xl border border-[#E5DED3] bg-white p-4 text-[#1F1F1F] shadow-lg">
          <p className="font-semibold">Permitir medição com o Google Analytics?</p>
          <p className="mt-1">Ajuda a entender quais guias levam à calculadora. A decisão não afeta o uso do site.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn-secondary" onClick={() => choose(false)}>Não usar GA4</button>
            <button type="button" className="btn-secondary" onClick={() => choose(true)}>Permitir GA4</button>
          </div>
        </aside>
      )}
    </div>
  );
}
