import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'react-vendor';
          if (id.includes('node_modules/jszip')) return 'zip-vendor';
          if (id.includes('node_modules/lucide-react')) return 'icons-vendor';
          if (id.includes('node_modules/@cantoo/pdf-lib')) return 'pdflib-vendor';
          if (id.includes('node_modules/pdfjs-dist')) return 'pdfjs-vendor';
          if (id.includes('node_modules/tesseract.js')) return 'ocr-vendor';
          if (
            id.includes('node_modules/xlsx') ||
            id.includes('node_modules/mammoth') ||
            id.includes('node_modules/docx') ||
            id.includes('node_modules/pptxgenjs')
          ) {
            return 'office-vendor';
          }
        },
      },
    },
  },
});
