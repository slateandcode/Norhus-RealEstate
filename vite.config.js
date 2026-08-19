import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// dev-only helper: POST /__save?name=x with a dataURL body writes shots/x.jpg
// (used for automated visual QA; no effect on the production build)
function shotSaver() {
  return {
    name: 'shot-saver',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          const url = new URL(req.url, 'http://x');
          const name = (url.searchParams.get('name') || 'shot').replace(/[^\w-]/g, '');
          const b64 = body.replace(/^data:image\/\w+;base64,/, '');
          const dir = path.resolve(__dirname, 'shots');
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `${name}.jpg`), Buffer.from(b64, 'base64'));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({
  server: {
    port: Number(process.env.PORT) || 9080,
  },
  plugins: [shotSaver()],
});
