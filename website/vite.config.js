import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        panel: resolve(__dirname, 'panel.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        support: resolve(__dirname, 'support.html'),
        guiaCofreAndroid: resolve(__dirname, 'guia-cofre-fotos-android.html'),
        calculadoraFalsa: resolve(__dirname, 'calculadora-falsa-cofre.html'),
        exclusaoConta: resolve(__dirname, 'exclusaodeconta.html'),
      },
    },
  },
});
