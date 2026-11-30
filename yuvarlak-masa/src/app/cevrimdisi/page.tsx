// Dynamic so every response carries a fresh CSP nonce.
export const dynamic = "force-dynamic";

export default function OfflinePage() {
  return (
    <main className="auth-shell">
      <div className="card auth-card">
        <h1>Bağlantı yok</h1>
        <p className="muted">
          Yuvarlak Masa&apos;ya ulaşılamıyor. İnternet bağlantınızı kontrol edip yeniden deneyin.
          Güvenlik nedeniyle veriler cihazda saklanmaz.
        </p>
        {/* Full reload on purpose: the client router may itself be offline. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn btn-primary" href="/">
          Yeniden dene
        </a>
      </div>
    </main>
  );
}
