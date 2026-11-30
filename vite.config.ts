import { defineConfig, type Plugin } from "vite";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";

function extensionManifest(): Plugin {
  return {
    name: "write-extension-manifest",
    async closeBundle() {
      const manifest = {
        manifest_version: 3,
        name: "Free Auto Job Fill",
        version: "1.0.0",
        description:
          "Private autofill for Teletalk and supported Bangladesh government job application forms, powered by your own Supabase database.",
        permissions: ["storage", "activeTab", "scripting"],
        host_permissions: ["<all_urls>"],
        action: { default_popup: "src/popup/popup.html" },
        options_page: "src/edit/edit.html",
        background: { service_worker: "background.js", type: "module" },
        content_scripts: [
          {
            matches: ["<all_urls>"],
            js: ["content.js"],
            all_frames: true,
            match_about_blank: true,
          },
        ],
      };
      await writeFile(
        resolve(process.cwd(), "dist/manifest.json"),
        `${JSON.stringify(manifest, null, 2)}\n`,
      );
    },
  };
}

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        "src/popup/popup": resolve(process.cwd(), "src/popup/popup.html"),
        "src/edit/edit": resolve(process.cwd(), "src/edit/edit.html"),
        background: resolve(process.cwd(), "src/background/background.ts"),
        content: resolve(process.cwd(), "src/content/content.ts"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  plugins: [extensionManifest()],
});
