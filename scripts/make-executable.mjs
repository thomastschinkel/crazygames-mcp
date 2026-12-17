// Marks the CLI entry executable after tsc. A script instead of `chmod +x` so `npm run build` works on Windows too
// (where file modes do not apply and chmodSync only touches the read-only flag).
import { chmodSync } from 'node:fs';

chmodSync(new URL('../dist/index.js', import.meta.url), 0o755);
