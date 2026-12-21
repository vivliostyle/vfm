#!/usr/bin/env node

import { run } from './cli-run.js';

await run(process.argv.slice(2), process);
