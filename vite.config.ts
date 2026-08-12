import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Served at the domain root in dev, but under /fameface-challenge/ on GitHub
// Pages (a project site), so the build needs that prefix on every asset path.
export default defineConfig(({ command }) => {
  const base = command === "build" ? "/fameface-challenge/" : "/";

  return {
    base,
    plugins: [
      VitePWA({
        registerType: "autoUpdate",
        manifest: {
          name: "FameFace Challenge",
          short_name: "FameFace",
          description: "Party guessing game — guess the famous face, beat the other team.",
          theme_color: "#0a0a0a",
          background_color: "#f2f2f0",
          display: "standalone",
          orientation: "portrait",
          start_url: base,
          scope: base,
          icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icon-512.png", sizes: "512x512", type: "image/png" },
            {
              src: "icon-192-maskable.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "maskable",
            },
            {
              src: "icon-512-maskable.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
      }),
    ],
  };
});
