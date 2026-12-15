import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/Portfolio/",
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Cache Three's geometry and math separately from the WebGL renderer.
          if (id.endsWith("/three/build/three.core.js")) return "three-core";
        },
      },
    },
  },
});
