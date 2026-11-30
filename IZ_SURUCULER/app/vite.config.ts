import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "İZ SÜRÜCÜLER",
        short_name: "İz Sürücüler",
        description: "İki dedektif. Tek soruşturma. Sayısız gizem.",
        lang: "tr",
        start_url: "/",
        display: "standalone",
        background_color: "#14213D",
        theme_color: "#14213D",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      }
    })
  ]
});
