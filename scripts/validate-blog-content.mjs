#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('content/blog');
function collectFiles() {
  const out = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (entry.isFile() && /^\d{2}-.+\.md$/.test(entry.name)) out.push(path.join(root, entry.name));
    if (entry.isDirectory() && /^batch\d+$/.test(entry.name)) {
      const sub = path.join(root, entry.name);
      for (const f of fs.readdirSync(sub).filter(n => /^\d{2}-.+\.md$/.test(n))) out.push(path.join(sub, f));
    }
  }
  return out.sort();
}
const files = collectFiles();
if (files.length === 0) { console.error('No blog post files found'); process.exit(1); }

const ALLOWED = new Set([
  '/courses','/courses/hv-safety','/courses/battery-diagnostics','/courses/charging-systems','/courses/motor-inverter','/courses/hv-wiring-repair',
  '/faq','/about','/verify-certificate','/app','/contact','/services','/careers','/partners','/testimonials','/privacy','/terms','/blog'
]);
// slugs from frontmatter (filename may differ slightly)
const batchSlugs = new Set();
for(const f of files){ const raw=fs.readFileSync(f,'utf8'); const m=raw.match(/^slug:\s*"?([^"\n]+)"?/m); if(m) batchSlugs.add(m[1].trim()); }


const BANNED = ['guarantee','best in','#1','100%','accredited','refund','placement','salary','testimonial'];
const PLACEHOLDERS = ['lorem','TODO','[insert'];
// Approved numeric facts from live course data (2026-12-15):
// prices 499,999,799; hours 4,6,5; modules 6,5; pass mark 80; 4-digit; 5 minutes; 5 attempts; 5 programmes; 27 modules; 26 hours
const APPROVED_NUMBERS = new Set(['499','999','799','4','6','5','27','26','80','1','2','3','8','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','25','26','27','28','29','30']);
// we allow day numbers 1-30 only in frontmatter; in body we allow the approved facts list numbers when used as those facts? 
// The prompt says: "contains a number with a percent sign, a currency amount or a large figure that is not in the approved facts list (build this list from the live course data: prices, hours, module counts, the pass mark, 4-digit code, 5 minutes, 5 attempts, 5 programmes, 27 modules, 26 hours)"
// So check percent-sign numbers and currency amounts and large figures.
function wc(s){ return (s.trim().match(/\S+/g)||[]).length; }

function parseFrontmatter(raw){
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if(!m) return {fm:{}, body:raw};
  const fm = {};
  const lines = m[1].split('\n');
  let key=null; let listMode=false;
  for(const line of lines){
    const kv = line.match(/^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/);
    if(kv){
      key=kv[1]; const val=kv[2];
      if(val===''){ fm[key]=[]; listMode=true; }
      else { fm[key]=val.replace(/^"|"$/g,'').replace(/^'|'$/g,''); listMode=false; }
    } else if(listMode && /^\s*-\s+/.test(line)){
      fm[key].push(line.replace(/^\s*-\s+/,'').trim().replace(/^"|"$/g,''));
    } else if(key && line.startsWith('  ')){
      // continuation ignored
    }
  }
  return {fm, body:m[2]};
}

function getShortAnswer(body){
  // first non-empty paragraph after start
  const lines = body.replace(/\r\n/g,'\n').split('\n');
  let para=[];
  let started=false;
  for(const line of lines){
    if(line.startsWith('#')) { if(started) break; continue; }
    if(line.trim()===''){ if(started) break; continue; }
    // skip "Short answer" label line if present
    if(/^short answer\s*:?\s*$/i.test(line.trim())) continue;
    if(/^\*\*Short answer:?\*\*\s*$/i.test(line.trim())) continue;
    started=true;
    // if line begins with "Short answer:" include rest
    const m = line.match(/^\*\*Short answer:?\*\*\s*(.*)$/i) || line.match(/^Short answer:?\s*(.*)$/i);
    if(m){ if(m[1].trim()) para.push(m[1].trim()); continue; }
    para.push(line.trim());
  }
  return para.join(' ').trim();
}

function getFaqSection(body){
  const idx = body.search(/^##\s+FAQ\s*$/mi);
  if(idx === -1) return [];
  const rest = body.slice(idx).split('\n').slice(1);
  const items=[];
  let currentQ=null; let ans=[];
  for(const line of rest){
    const h3 = line.match(/^###\s+(.+)/);
    if(h3){
      if(currentQ){ items.push({q:currentQ,a:ans.join(' ').trim()}); }
      currentQ=h3[1].trim(); ans=[]; continue;
    }
    if(/^##\s+/.test(line)) { // next section
      if(currentQ){ items.push({q:currentQ,a:ans.join(' ').trim()}); currentQ=null; ans=[]; }
      break;
    }
    if(currentQ && line.trim()) ans.push(line.trim());
  }
  if(currentQ) items.push({q:currentQ,a:ans.join(' ').trim()});
  return items;
}

function hasKeyTakeaways(body){
  const idx = body.search(/^##\s+Key takeaways\s*$/mi);
  if(idx===-1) return {ok:false,count:0};
  const rest = body.slice(idx).split('\n').slice(1);
  let count=0;
  for(const line of rest){
    if(/^##\s+/.test(line)) break;
    if(/^\s*[-*]\s+/.test(line)) count++;
  }
  return {ok:count>=1, count};
}

function extractLinks(body){
  const links=[];
  const re = /\[[^\]]+\]\((\/[^)\s]+)\)/g;
  let m; while((m=re.exec(body))!==null) links.push(m[1]);
  return links;
}

function bodyWithoutFrontmatter(raw){
  const m = raw.match(/^---\n[\s\S]*?\n---\n?([\s\S]*)$/);
  return m?m[1]:raw;
}

function findNumberIssues(body){
  const issues=[];
  // percent numbers
  const pct = body.match(/\b\d+(?:\.\d+)?\s*%/g) || [];
  for(const p of pct){
    const num = p.match(/\d+(?:\.\d+)?/)[0];
    if(num !== '80') issues.push(`percent ${p.trim()}`);
  }
  // currency amounts like INR 499, ₹499, Rs. 499
  const money = body.match(/(?:\bINR\b|₹|\bRs\.?)\s*\d[\d,]*/g) || [];
  for(const m of money){
    const num = m.replace(/[^0-9]/g,'');
    if(!['499','799','999'].includes(num)) issues.push(`currency ${m.trim()}`);
  }
  // large figures: numbers >= 100 that are not approved? "large figure" - interpret as standalone numbers >= 100
  // but be careful not to flag years? no years expected. Also 120/300/50,000 are not in body.
  const big = body.match(/\b\d{3,}\b/g) || [];
  for(const n of big){
    if(!['499','799','999','120','158','160','300'].includes(n)) issues.push(`large number ${n}`);
  }
  // also disallow "4 digit" written differently than 4-digit? no, fine.
  return issues;
}

let allOk = true;
const seenSlugs = new Map();
const seenTitles = new Map();
const rows=[];

for(const file of files){
  const raw = fs.readFileSync(file,'utf8');
  const {fm, body} = parseFrontmatter(raw);
  const errs=[];
  const slug = (fm.slug||'').trim();
  const title = (fm.title||'').trim();
  const seoTitle = (fm.seoTitle||'').trim();
  const seoDescription = (fm.seoDescription||'').trim();
  const tags = Array.isArray(fm.tags)?fm.tags:String(fm.tags||'').split(',').map(s=>s.trim()).filter(Boolean);
  const words = wc(body);
  const short = getShortAnswer(body);
  const shortW = wc(short);
  const kt = hasKeyTakeaways(body);
  const faqs = getFaqSection(body);
  const links = extractLinks(body);

  if(!title) errs.push('missing title');
  if(!slug) errs.push('missing slug');
  if(words < 600 || words > 950) errs.push(`word count ${words} (need 600-950)`);
  if(shortW < 40 || shortW > 60) errs.push(`short answer ${shortW} words (need 40-60)`);
  if(!kt.ok) errs.push('missing Key takeaways list');
  else if(kt.count < 3 || kt.count > 5) errs.push(`Key takeaways ${kt.count} (need 3-5)`);
  if(faqs.length < 3 || faqs.length > 5) errs.push(`FAQ count ${faqs.length} (need 3-5)`);
  faqs.forEach((f,i)=>{ const n=wc(f.a); if(n<40||n>60) errs.push(`FAQ ${i+1} answer ${n} words`); });
  if(seoTitle.length > 60) errs.push(`seoTitle ${seoTitle.length} chars`);
  if(seoDescription.length < 120 || seoDescription.length > 158) errs.push(`seoDescription ${seoDescription.length} chars (need 120-158)`);
  if(links.length < 2) errs.push(`internal links ${links.length} (need >=2)`);
  for(const l of links){
    const clean = l.split('#')[0];
    if(clean.startsWith('/blog/')){
      const s = clean.slice('/blog/'.length);
      if(!batchSlugs.has(s)) errs.push(`bad blog link ${clean}`);
    } else if(!ALLOWED.has(clean)){
      errs.push(`bad link ${clean}`);
    }
  }
  if(seenSlugs.has(slug)) errs.push(`duplicate slug (also ${seenSlugs.get(slug)})`); else seenSlugs.set(slug,file);
  if(seenTitles.has(title.toLowerCase())) errs.push(`duplicate title (also ${seenTitles.get(title.toLowerCase())})`); else seenTitles.set(title.toLowerCase(),file);
  const lower = body.toLowerCase();
  for(const b of BANNED){ if(lower.includes(b.toLowerCase())) errs.push(`banned: ${b}`); }
  for(const p of PLACEHOLDERS){ if(raw.includes(p)) errs.push(`placeholder: ${p}`); }
  // H1 in body
  if(/^#\s+/m.test(body)) errs.push('H1 found in body');
  // number issues
  const numIssues = findNumberIssues(body);
  for(const ni of numIssues) errs.push(ni);

  rows.push({file: path.relative(root, file), title: title.slice(0,42), words, shortW, kt:kt.count, faqs:faqs.length, links:links.length, seoT:seoTitle.length, seoD:seoDescription.length, ok:errs.length===0, errs});
  if(errs.length) allOk=false;
}

const header = ['OK','File','Words','Short','KT','FAQ','Links','SeoT','SeoD','Title'];
console.log(header.join('\t'));
for(const r of rows){
  console.log([r.ok?'PASS':'FAIL', r.file, r.words, r.shortW, r.kt, r.faqs, r.links, r.seoT, r.seoD, r.title].join('\t'));
  for(const e of r.errs) console.log('  - '+e);
}
console.log(`\n${rows.length} posts. ${rows.filter(r=>r.ok).length} passed. ${rows.filter(r=>!r.ok).length} failed.`);
process.exit(allOk?0:1);
