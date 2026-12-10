import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Dev only: GitHub Pages serves 404.html for any unknown path, with or without a
// trailing slash. Astro's dev server instead shows a trailingSlash notice for
// slashless paths, so redirect page-like paths to their slashed form here and
// let unknown ones reach the custom 404 page, as they do in production.
const redirectToSlash = (req, res, next) => {
  const [pathname, query] = (req.url ?? '/').split('?');
  const last = pathname.split('/').pop() ?? '';
  const pageLike =
    (req.method === 'GET' || req.method === 'HEAD') &&
    !pathname.endsWith('/') &&
    !last.includes('.') &&
    !pathname.startsWith('/@') &&
    !pathname.startsWith('/_') &&
    !pathname.startsWith('/node_modules/') &&
    !pathname.startsWith('/src/');
  if (!pageLike) return next();
  res.statusCode = 308;
  res.setHeader('Location', `${pathname}/${query ? `?${query}` : ''}`);
  res.end();
};

const devTrailingSlash = {
  name: 'dev-trailing-slash',
  apply: 'serve',
  // Astro puts its trailing-slash check at the front of the middleware stack in a
  // post hook; this later post hook goes in front of it.
  configureServer: (server) => () => {
    server.middlewares.stack.unshift({ route: '', handle: redirectToSlash });
  },
};

export default defineConfig({
  site: 'https://www.vrajmpatel.com',
  trailingSlash: 'always',
  prefetch: {
    defaultStrategy: 'hover',
  },
  vite: {
    plugins: [devTrailingSlash, tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404/'),
    }),
  ],
});
