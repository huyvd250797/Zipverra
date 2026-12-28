export default function manifest() {
  return {
    name: 'Zipverra Pro — GitHub Workspace',
    short_name: 'Zipverra Pro',
    description: 'Mobile-first GitHub workspace with desktop workbench, ZIP analysis, review and safe GitHub push.',
    id: '/',
    scope: '/',
    start_url: '/',
    display: 'standalone',
    background_color: '#06121F',
    theme_color: '#06121F',
    icons: [
      { src: '/brand-v3102/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand-v3102/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand-v3102/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/brand-v3102/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
