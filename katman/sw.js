// Uygulamayı çevrimdışı çalıştırır ve "Paylaş" menüsünden gelen dosyaları alır.
const V = 'katman-a22f3fe0ea', FILES = ["LISANSLAR.txt", "app.js", "archive-worker.js", "archive.js", "cad-worker.js", "cad.js", "docs.js", "icon-192.png", "icon-512.png", "index.html", "kucuk.png", "manifest.webmanifest", "maske-192.png", "maske-512.png", "sheet-worker.js", "sheet.js", "ui.js", "vendor/cfb.js", "vendor/docx-preview.js", "vendor/dompurify.js", "vendor/fonts/FoxitDingbats.pfb", "vendor/fonts/FoxitFixed.pfb", "vendor/fonts/FoxitFixedBold.pfb", "vendor/fonts/FoxitFixedBoldItalic.pfb", "vendor/fonts/FoxitFixedItalic.pfb", "vendor/fonts/FoxitSerif.pfb", "vendor/fonts/FoxitSerifBold.pfb", "vendor/fonts/FoxitSerifBoldItalic.pfb", "vendor/fonts/FoxitSerifItalic.pfb", "vendor/fonts/FoxitSymbol.pfb", "vendor/fonts/LiberationSans-Bold.ttf", "vendor/fonts/LiberationSans-BoldItalic.ttf", "vendor/fonts/LiberationSans-Italic.ttf", "vendor/fonts/LiberationSans-Regular.ttf", "vendor/jszip.js", "vendor/libarchive.js", "vendor/libarchive.wasm", "vendor/libredwg-core.js", "vendor/libredwg-web.js", "vendor/libredwg-web.wasm", "vendor/msgreader.js", "vendor/pdf.min.mjs", "vendor/pdf.worker.min.mjs", "vendor/pdfwasm/jbig2.wasm", "vendor/pdfwasm/jbig2_nowasm_fallback.js", "vendor/pdfwasm/openjpeg.wasm", "vendor/pdfwasm/openjpeg_nowasm_fallback.js", "vendor/pdfwasm/qcms_bg.wasm", "vendor/postal-mime.js", "vendor/pptx-renderer.js", "vendor/unrar.js", "vendor/unrar.wasm", "vendor/utif.js", "vendor/worker-bundle.js", "vendor/xlsx.js", "vendor/yazi/archivo-latin-ext.woff2", "vendor/yazi/archivo-latin.woff2"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(['./', ...FILES])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('katman-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/paylas')) {
    e.respondWith((async () => {
      const c = await caches.open('paylasilan'), f = (await e.request.formData()).getAll('dosya'); let i = 0;
      for (const x of f) if (x instanceof File) await c.put('./p' + Date.now() + '-' + i++, new Response(x, { headers: { 'x-ad': encodeURIComponent(x.name) } }));
      return Response.redirect('./?paylasilan=1', 303);
    })()); return;
  }
  if (e.request.method === 'GET') e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
