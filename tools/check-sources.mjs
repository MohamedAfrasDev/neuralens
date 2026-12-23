/**
 * Re-checks every source the app cites: each DOI is registered with the same title, and each guidance page
 * still answers. It cannot judge whether a claim is right; a person has to read the source for that.
 *   node tools/check-sources.mjs
 */
import { LIFE_STUDIES } from '../lib/lifestyle/evidence.ts';
import { REFERENCES } from '../lib/evidence.ts';
import { readFileSync } from 'node:fs';

const words = (s) => s.toLowerCase().normalize('NFKD').replace(/<[^>]+>/g, '').replace(/&amp;|&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
// The Scenario Lab's studies are read as text, because that file uses import paths only the app understands.
const scenario = [...readFileSync(new URL('../lib/claims.ts', import.meta.url), 'utf8').matchAll(/title: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)")[\s\S]{0,700}?doi: '([^']+)'/g)]
  .map((m) => ({ title: (m[1] ?? m[2]).replace(/\\(.)/g, '$1'), doi: m[3] }));
const all = [...Object.values(LIFE_STUDIES), ...REFERENCES, ...scenario];
const papers = new Map();
for (const s of all) if (s.doi) papers.set(s.doi, [...(papers.get(s.doi) ?? []), words(s.title)]);
const pages = [...new Set(all.flatMap((s) => (s.url ? [s.url] : [])))];

const problems = [];
async function paper(doi, titles, tries = 4) {
  const answer = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, { signal: AbortSignal.timeout(20_000) });
  if (answer.status === 429 && tries) {
    await new Promise((r) => setTimeout(r, 2500));
    return paper(doi, titles, tries - 1);
  }
  if (!answer.ok) return problems.push(`${doi}: Crossref answered ${answer.status}`);
  const { title, 'update-to': updates } = (await answer.json()).message;
  const real = words(title?.[0] ?? '');
  if (!titles.some((t) => t && (real.startsWith(t) || t.startsWith(real)))) problems.push(`${doi}: registered as "${title?.[0]}"`);
  if (updates?.some((u) => u.type === 'retraction')) problems.push(`${doi}: is a retraction notice`);
}
async function page(url) {
  const answer = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'follow' });
  if (!answer.ok) problems.push(`${url}: answered ${answer.status}`);
}
const jobs = [...[...papers].map(([doi, titles]) => [doi, () => paper(doi, titles)]), ...pages.map((url) => [url, () => page(url)])];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let job; (job = jobs.shift()); ) await job[1]().catch((e) => problems.push(`${job[0]}: ${e.message}`));
}));
console.log(`${papers.size} DOIs and ${pages.length} pages checked, ${problems.length} to look at.`);
for (const p of problems) console.log(`- ${p}`);
process.exitCode = problems.length ? 1 : 0;
