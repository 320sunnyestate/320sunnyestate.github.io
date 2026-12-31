// Tells the owner when the website has properties in a town that has no description yet.
// Runs after "node build.js" in the daily workflow. For each such town it opens one GitHub issue
// ("New town needs a description: X"); GitHub emails the owner. When the town gets its description,
// the issue is closed automatically. Run locally without GH_TOKEN, it only prints the list.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ONE = path.join(__dirname, '..', '320-sunny-estate-website');
const T = require(path.join(ONE, 'i18n'));
const index = JSON.parse(fs.readFileSync(path.join(__dirname, 'site', 'en', 'index.json'), 'utf8'));
const described = new Set(JSON.parse(fs.readFileSync(path.join(ONE, 'data', 'town-pages.json'), 'utf8')).map((t) => t.key));

const towns = {};
for (const it of index.items) {
  const [, region, town] = it;
  towns[town] = towns[town] || { count: 0, region };
  towns[town].count++;
}
const missing = Object.entries(towns).filter(([k]) => !described.has(k)).sort((a, b) => b[1].count - a[1].count);
const PREFIX = 'New town needs a description: ';
console.log(missing.length ? `Towns without a description (${missing.length}):\n` + missing.map(([k, v]) => `  ${k} (${v.count}, ${T.en.region[v.region] || v.region})`).join('\n') : 'Every town has a description.');

if (!process.env.GH_TOKEN) process.exit(0);
const gh = (args) => execFileSync('gh', args, { encoding: 'utf8' });
const issues = JSON.parse(gh(['issue', 'list', '--state', 'all', '--limit', '1000', '--json', 'number,title,state']));
const byTitle = Object.fromEntries(issues.filter((i) => i.title.startsWith(PREFIX)).map((i) => [i.title, i]));

for (const [town, v] of missing) {
  const title = PREFIX + town;
  if (byTitle[title] && byTitle[title].state === 'OPEN') continue;
  if (byTitle[title]) { gh(['issue', 'reopen', String(byTitle[title].number)]); continue; }
  const body = [
    `New properties appeared today in **${town}** (${T.en.region[v.region] || v.region}): ${v.count} ${v.count === 1 ? 'property' : 'properties'}.`,
    '',
    'They are already on the website and in the search, but this town has no town page with a description yet.',
    '',
    'What to do: ask Claude to write the description of this town in English, Spanish, Ukrainian and Russian. This issue closes by itself once the description is on the website.',
    '',
    '@320sunnyestate',
  ].join('\n');
  gh(['issue', 'create', '--title', title, '--body', body]);
  console.log('Opened issue:', title);
}
for (const [title, i] of Object.entries(byTitle)) {
  const town = title.slice(PREFIX.length);
  if (i.state === 'OPEN' && !missing.some(([k]) => k === town)) {
    gh(['issue', 'close', String(i.number), '--comment', described.has(town) ? `${town} now has its description and town page.` : `Nothing to do any more: no home on the website is listed under "${town}" now.`]);
    console.log('Closed issue:', title);
  }
}
