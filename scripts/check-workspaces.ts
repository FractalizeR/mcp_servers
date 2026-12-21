import { checkAll } from './workspace-checks.js';

await checkAll(process.argv.slice(2));
