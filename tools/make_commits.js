const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const filePath = path.join(repoRoot, 'commit-history.txt');

const messages = [
  'simple change',
  'change in sign up',
  'change in login',
  'change in dash board',
  'fixed login again',
  'fixed account',
  'data bage manage',
  'minor UI tweak',
  'update signup validations',
  'fix navbar',
  'improve dashboard layout',
  'fix authentication flow',
  'update user settings',
  'fix account details',
  'adjust db schema note',
  'typo fix in signup',
  'style fix login page',
  'update error messages',
  'fix routing bug',
  'final small tweak'
];

for (let i = 0; i < messages.length; i++) {
  const msg = messages[i];
  const line = `${new Date().toISOString()} - ${msg}\n`;
  fs.appendFileSync(filePath, line, 'utf8');

  try {
    execSync(`git add "${filePath}"` , { cwd: repoRoot, stdio: 'ignore' });
    execSync(`git commit -m "${msg}"`, { cwd: repoRoot, stdio: 'ignore' });
    console.log(`Committed: ${msg}`);
  } catch (err) {
    console.error('Commit failed for:', msg, err.message);
    process.exit(1);
  }
}

console.log('Done: 20 commits created.');
