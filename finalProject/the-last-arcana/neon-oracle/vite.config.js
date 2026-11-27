import fs from 'node:fs';
import { defineConfig } from 'vite';

// Dev-only helper: lets the page POST a PNG to /__shot?name=x so concept renders land in ./screenshots.
const screenshotSaver = () => ({
  name: 'screenshot-saver',
  configureServer(server) {
    server.middlewares.use('/__shot', (req, res) => {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        const name = new URL(req.url, 'http://localhost').searchParams.get('name') || 'shot';
        fs.mkdirSync('screenshots', { recursive: true });
        fs.writeFileSync(`screenshots/${name}.png`, Buffer.from(body.split(',')[1], 'base64'));
        res.end('ok');
      });
    });
  },
});

export default defineConfig({ plugins: [screenshotSaver()] });
