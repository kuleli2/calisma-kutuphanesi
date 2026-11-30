"use client";

import { useEffect, useState } from "react";

/** Registers the service worker and shows a banner while the device is offline. */
export function Pwa() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div role="status" className="offline-banner">
      Çevrimdışısınız. Bağlantı gelince sayfa yeniden çalışır.
    </div>
  );
}
