import { spawn, spawnSync } from 'node:child_process';

const processes = [];

function startService(name, prefix) {
  const isWin = process.platform === 'win32';
  const cmd = isWin ? 'cmd.exe' : 'npm';
  const args = isWin ? ['/c', 'npm', '--prefix', prefix, 'run', 'dev'] : ['--prefix', prefix, 'run', 'dev'];

  const child = spawn(cmd, args, {
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${name}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  processes.push(child);
}

startService('SERVER', 'server');
startService('CLIENT', 'client');

let exiting = false;
function shutdown() {
  if (exiting) return;
  exiting = true;
  for (const p of processes) {
    if (!p.pid) continue;
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' });
    } else if (!p.killed) {
      p.kill('SIGTERM');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
