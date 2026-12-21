import { strictEqual } from 'node:assert';
import { createRequire } from 'node:module';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkBoundaries } from './package-boundaries.js';

checkBoundaries('packages');

const client = createRequire(resolve('packages/framework/dev-client/dist/index.js'));
strictEqual(
  realpathSync(client.resolve('@fractalizer/mcp-cli')),
  realpathSync('packages/framework/cli/dist/index.js'),
  'dev-client должен использовать CLI из текущего workspace'
);
