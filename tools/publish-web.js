// Publishes the app/ folder to the gh-pages branch, which GitHub Pages serves at
// https://skibidwilly.github.io/chess-academy/  Usage: node tools/publish-web.js
const { execSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ca-pages-'));
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });
fs.cpSync(path.join(root, 'app'), tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
// new cache name so phones pick up the update
const sw = path.join(tmp, 'sw.js'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const CACHE='[^']*'/, `const CACHE='ca-${Date.now().toString(36)}'`));
const remote = execSync('git remote get-url origin', { cwd: root }).toString().trim();
const name = execSync('git config user.name', { cwd: root }).toString().trim(), email = execSync('git config user.email', { cwd: root }).toString().trim();
run('git init -q -b gh-pages', tmp);
run(`git -c user.name="${name}" -c user.email="${email}" add -A`, tmp);
run(`git -c user.name="${name}" -c user.email="${email}" commit -q -m "Update web version"`, tmp);
run(`git push -q -f ${remote} gh-pages`, tmp);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Published. The site updates in about a minute.');
