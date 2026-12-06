import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { create_research_handler } from './server/research.js';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const handler = create_research_handler({ key: process.env.BRAVE_SEARCH_API_KEY || env.BRAVE_SEARCH_API_KEY });
    return {
        base: mode === 'pages' ? '/keyword-lab/' : '/',
        build: {
            minify: true,
            cssMinify: true,
            sourcemap: false
        },
        plugins: [
            react(),
            {
                name: 'keyword_lab_local_api',
                configureServer(server) {
                    server.middlewares.use('/api/research', handler);
                },
                configurePreviewServer(server) {
                    server.middlewares.use('/api/research', handler);
                }
            }
        ]
    };
});
