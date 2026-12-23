import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import packageJson from './package.json' with { type: 'json' };
import { parseEnvironment } from './src/app/config/environment.ts';

export default defineConfig(({ mode }) => {
  // Une configuration invalide interrompt le démarrage et le build, pas l'utilisateur final.
  const environment = parseEnvironment({ ...loadEnv(mode, import.meta.dirname), MODE: mode });
  if (!environment.ok) {
    throw new Error(
      `Variables d'environnement invalides : ${String(environment.error.details.variables)}`,
    );
  }

  return {
    // Chemin du site sur GitHub Pages (ADR-0015). Le manifeste PWA en déduit son périmètre.
    base: '/fastqcm/',
    define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
    resolve: { alias: { '@': `${import.meta.dirname}/src` } },
    plugins: [
      react(),
      {
        // Règles officielles, publiées à l'adresse prévue par le cahier des charges (§ 5).
        name: 'prompt-rules',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'regles_prompt.md',
            source: readFileSync(`${import.meta.dirname}/../../docs/regles_prompt.md`),
          });
        },
      },
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        manifest: {
          name: 'FastQcm',
          short_name: 'FastQcm',
          description: 'Créez vos QCM avec l’IA de votre choix, puis révisez en jouant.',
          lang: 'fr',
          display: 'standalone',
          theme_color: '#1a1b3a',
          background_color: '#ffffff',
          icons: [
            { src: 'icons/fastqcm-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/fastqcm-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'icons/fastqcm-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,md}'],
          // Lue par les réseaux sociaux, jamais par l'application.
          globIgnores: ['og-image.png'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  };
});
