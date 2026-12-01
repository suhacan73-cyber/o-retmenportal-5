import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
process.env.NODE_ENV = 'production';

if (!existsSync('dist/index.html')) {
  throw new Error('Uretim dosyalari eksik. Once npm run build komutunu calistirin.');
}

await import('./server.ts');
