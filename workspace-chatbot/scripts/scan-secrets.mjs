import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const patterns = [
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/g],
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{20,}/g],
  ['JWT', /eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}/g],
  ['Discord webhook', /https:\/\/(?:discord(?:app)?\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+/g],
  ['Private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['Literal password', /\b(?:password|passwd|pwd)\s*[:=]\s*["'][^"'\n]{8,}["']/gi],
];
const findings = new Map();
function scan(path, text) {
  for (const [kind, re] of patterns) {
    const count = (text.match(re) || []).length;
    if (count) findings.set(path + ' · ' + kind, (findings.get(path + ' · ' + kind) || 0) + count);
  }
}
if (process.argv.includes('--history')) {
  let path = '';
  const diff = git('log', '--all', '--format=', '--no-ext-diff', '--no-renames', '-p');
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) path = line.slice(6);
    else if (line.startsWith('+') && !line.startsWith('+++')) scan(path, line.slice(1));
  }
} else {
  const paths = git('ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '..').split('\0').filter(Boolean);
  for (const path of paths) {
    try {
      if (statSync(path).isFile() && statSync(path).size < 2_000_000) scan(path, readFileSync(path, 'utf8'));
    } catch { /* Deleted or inaccessible file. */ }
  }
}
for (const [finding, count] of findings) console.log(finding + ' (' + count + ')');
console.log('Findings: ' + findings.size + '. Values are never printed.');
if (findings.size && !process.argv.includes('--history')) process.exitCode = 1;
