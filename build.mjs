// Build the site from README.md: the page itself, a redirect for every short link, and a 404 page that
// finds the link meant when a name is typed from memory (another case, a missing dot, a small typo).
// usage: node build.mjs            → _site/
//   BASE=/path/ node build.mjs     another path of the site (default /public-link/)
//
// README.md, read strictly; anything else in a list is an error with its line number:
//   # Title                          the page title
//   paragraph                        text; the first one is the page description
//   ## Group                         a group of links
//   - [name](target) - text          a short link: <BASE>name → target
//   - [name](target) ([alias](target) [alias](target)) - text
//                                    the same with more names: <BASE>alias → its target
//   [word](target) inside the text  a nested short link <BASE>name/word → target, when word is name-like;
//                                    every alias gets it too: <BASE>alias/word
//   <!-- … -->                       not shown
// The fragment of a short link: #anchor stays a fragment of the target, #/path and #/path#anchor
// become a path (and an anchor) under the target (JOIN below).
// Inline: [text](url), `code`, **bold**.
//
// proofs/README.md → <BASE>proofs/, the same headings and paragraphs; a list item is an account:
//   - [account](url) - where it links back      any label; every url once; the link carries rel="me"
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const BASE = process.env.BASE || '/public-link/';
const ORIGIN = 'https://slnknrr-dev.github.io';
const NAME = /^[a-z0-9][a-z0-9._-]*$/;
const RESERVED = ['index.html', '404.html', 'proofs'];
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

// ---------- reading README.md and proofs/README.md

let FILE = 'README.md';

function fail(line, message) {
	console.error(`${FILE}:${line}: ${message}`);
	process.exit(1);
}

function parse(file, kind) {
	FILE = file;
	const text = readFileSync(file, 'utf8');
	const lines = text.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, '')).split('\n');
	const doc = { title: '', blocks: [], links: [], proofs: [] };
	let para = null, group = null;
	const end = () => { para = null; };
	lines.forEach((raw, i) => {
		const n = i + 1, line = raw.trimEnd();
		if (!line.trim()) return end();
		let m;
		if ((m = /^# (.+)$/.exec(line))) {
			end();
			if (doc.title) fail(n, 'a second "# " title');
			doc.title = m[1].trim();
		} else if ((m = /^## (.+)$/.exec(line))) {
			end();
			group = { type: 'group', title: m[1].trim(), items: [] };
			doc.blocks.push(group);
		} else if (/^[-*] /.test(line)) {
			end();
			if (!group) fail(n, 'a list item before the first "## " group');
			group.items.push((kind === 'proofs' ? proof : item)(line.slice(2).trim(), n, doc));
		} else if (/^#/.test(line)) {
			fail(n, 'only "# " and "## " headings are read');
		} else if (/^\s/.test(line) && group && group.items.length && !para) {
			fail(n, 'a list item must stay on one line');
		} else if (para) {
			para.text += ' ' + line.trim();
		} else {
			para = { type: 'p', text: line.trim(), line: n };
			doc.blocks.push(para);
		}
	});
	if (!doc.title) fail(1, 'no "# " title');
	if (kind === 'proofs' ? !doc.proofs.length : !doc.links.length) fail(1, kind === 'proofs' ? 'no accounts' : 'no short links');
	return doc;
}

function proof(text, n, doc) {
	const m = /^\[([^\]]+)\]\(([^)\s]+)\)\s+-\s+(.+)$/.exec(text);
	if (!m) fail(n, 'a list item is "- [account](url) - where it links back"');
	const [, label, target, rest] = m;
	url(target, n);
	for (const l of rest.matchAll(LINK)) url(l[2], n);
	const other = doc.proofs.find(p => p.target === target);
	if (other) fail(n, `"${target}" is already on line ${other.line}`);
	const it = { label, target, text: rest, line: n };
	doc.proofs.push(it);
	return it;
}

function item(text, n, doc) {
	const head = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(text);
	if (!head) fail(n, 'a list item is "- [name](target) - text" or "- [name](target) ([alias](target) …) - text"');
	const [, name, target] = head;
	let also, rest, m, after = text.slice(head[0].length);
	if ((m = /^\s+-\s+(.+)$/.exec(after))) rest = m[1];
	else if ((m = /^\s+\(((?:\s*\[[^\]]+\]\([^)\s]+\))+)\s*\)\s+-\s+(.+)$/.exec(after))) [, also, rest] = m;
	else if (/^\s+\(/.test(after)) fail(n, 'inside "( )" only [alias](target) links, separated by spaces, then " - text"');
	else fail(n, 'a list item is "- [name](target) - text" or "- [name](target) ([alias](target) …) - text"');
	shortName(name, n);
	url(target, n);
	const aliases = [];
	if (also !== undefined) {
		for (const a of also.matchAll(LINK)) {
			shortName(a[1], n);
			url(a[2], n);
			aliases.push({ name: a[1], target: a[2] });
		}
	}
	const it = { name, target, aliases, text: rest, nested: [], line: n };
	const description = plain(rest);
	add(doc, name, target, description, n);
	for (const a of aliases) add(doc, a.name, a.target, description, n);
	for (const l of rest.matchAll(LINK)) {
		url(l[2], n);
		if (!NAME.test(l[1])) continue;
		if (it.nested.some(x => x.name === l[1])) fail(n, `"${name}/${l[1]}" twice`);
		it.nested.push({ name: l[1], target: l[2] });
		// a nested link belongs to the name and to every alias of it
		for (const owner of [name, ...aliases.map(a => a.name)]) add(doc, owner + '/' + l[1], l[2], description, n);
	}
	return it;
}

function shortName(name, n) {
	if (!NAME.test(name)) fail(n, `"${name}": a name is a-z, 0-9, ".", "_", "-", starting with a letter or a digit`);
	if (RESERVED.indexOf(name) >= 0) fail(n, `"${name}" is reserved`);
}

function add(doc, path, target, description, n) {
	const other = doc.links.find(l => l.path.toLowerCase() === path.toLowerCase());
	if (other) fail(n, `"${path}" is already on line ${other.line}`);
	doc.links.push({ path, target, description, line: n });
}

function url(u, n) {
	if (!/^https?:\/\/[^\s"<>]+$/.test(u)) fail(n, `"${u}": links are absolute http(s) addresses`);
}

// ---------- writing HTML

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const plain = s => s.replace(LINK, '$1').replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
// JSON inside <script>: nothing in it can close the element
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');

function inline(s) {
	let out = '', last = 0;
	const re = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;
	for (const m of s.matchAll(re)) {
		out += esc(s.slice(last, m.index));
		if (m[1] !== undefined) out += `<a href="${esc(m[2])}">${esc(m[1])}</a>`;
		else if (m[3] !== undefined) out += `<code>${esc(m[3])}</code>`;
		else out += `<b>${esc(m[4])}</b>`;
		last = m.index + m[0].length;
	}
	return out + esc(s.slice(last));
}

const short = path => ORIGIN + BASE + path;

const CSS = `
  :root { --bg: #f4f7f7; --bg2: #fff; --fg: #0c1a1c; --muted: #56686b; --line: #d3dfe0; --accent: #008b8b; --on-accent: #fff;
    --mono: ui-monospace, "Cascadia Code", "JetBrains Mono", "SF Mono", Consolas, monospace;
    --sans: Inter, "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color-scheme: light; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #081011; --bg2: #0d1819; --fg: #e3eeee; --muted: #8ba2a4; --line: #1c2d2f; --accent: #30d5c8; --on-accent: #041011; color-scheme: dark; } }
  [data-theme="dark"] { --bg: #081011; --bg2: #0d1819; --fg: #e3eeee; --muted: #8ba2a4; --line: #1c2d2f; --accent: #30d5c8; --on-accent: #041011; color-scheme: dark; }
  *, *::before, *::after { box-sizing: border-box; border-radius: 0 !important; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.6 var(--sans); -webkit-font-smoothing: antialiased; }
  a { color: var(--accent); text-underline-offset: 3px; }
  code { font: .88em var(--mono); background: var(--bg2); border: 1px solid var(--line); padding: 1px 5px; word-break: break-word; }
  .wrap { max-width: 980px; margin: 0 auto; padding: 0 24px; }
  header.top { border-bottom: 1px solid var(--line); }
  header.top .wrap { display: flex; align-items: center; height: 58px; gap: 12px; }
  .logo { font: 700 17px/1 var(--mono); color: var(--fg); text-decoration: none; }
  .logo b { color: var(--accent); }
  .theme { margin-left: auto; background: none; border: 1px solid var(--line); color: var(--fg); height: 34px; min-width: 34px; cursor: pointer; font: 14px var(--sans); }
  .theme:hover { border-color: var(--accent); color: var(--accent); }
  h1 { font-size: clamp(30px, 5vw, 48px); line-height: 1.05; letter-spacing: -.03em; margin: 48px 0 14px; }
  main > .wrap > p { color: var(--muted); max-width: 46em; }
  h2 { font: 600 12px/1.4 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--accent); margin: 44px 0 12px; padding-top: 10px; border-top: 2px solid var(--accent); display: inline-block; }
  ul.links { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
  ul.links li { border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); background: var(--bg2); padding: 16px 18px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 16px; }
  .short { font: 700 17px/1.3 var(--mono); text-decoration: none; color: var(--fg); word-break: break-all; }
  .short span { color: var(--muted); font-weight: 400; }
  .short:hover { color: var(--accent); }
  .also { grid-column: 1 / -1; margin: -2px 0 0; font: 13px/1.4 var(--mono); color: var(--muted); }
  .also a { color: var(--muted); text-decoration: none; margin-left: 4px; }
  .also a:hover { color: var(--accent); }
  .desc { grid-column: 1 / -1; color: var(--muted); margin: 0; }
  .nested { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; }
  .nested a { font: 12.5px/1 var(--mono); padding: 6px 8px; border: 1px solid var(--line); text-decoration: none; color: var(--muted); }
  .nested a:hover { border-color: var(--accent); color: var(--accent); }
  .copy { background: none; border: 1px solid var(--line); color: var(--muted); font: 12px var(--mono); padding: 5px 10px; cursor: pointer; align-self: start; white-space: nowrap; }
  .copy:hover { color: var(--accent); border-color: var(--accent); }
  footer { margin-top: 56px; border-top: 1px solid var(--line); padding: 22px 0 40px; color: var(--muted); font-size: 13.5px; }
  footer a { color: var(--muted); }
`;

const THEME = `<script>
  (function () {
    var t = null;
    try { t = localStorage.getItem('links-theme'); } catch (e) {}
    if (t) document.documentElement.setAttribute('data-theme', t);
  })();
</script>`;

const THEME_BUTTON = `<button class="theme" type="button" aria-label="Toggle light and dark theme" onclick="
  var d = document.documentElement, dark = d.getAttribute('data-theme') ? d.getAttribute('data-theme') === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  d.setAttribute('data-theme', dark ? 'light' : 'dark'); try { localStorage.setItem('links-theme', dark ? 'light' : 'dark'); } catch (e) {}">◐</button>`;

function page({ title, description, body, script = '', head = '' }) {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${head}${THEME}
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="${BASE}">slnknrr<b>/</b>links</a>${THEME_BUTTON}</div></header>
<main><div class="wrap">
${body}
</div></main>
<footer><div class="wrap">Built from <a href="https://github.com/slnknrr-dev/public-link">README.md</a>. <a href="${BASE}proofs/">Proofs</a>.</div></footer>
${script}
</body>
</html>
`;
}

function index(doc, proofs) {
	const first = doc.blocks.find(b => b.type === 'p');
	const body = [`<h1>${inline(doc.title)}</h1>`];
	for (const b of doc.blocks) {
		if (b.type === 'p') { body.push(`<p>${inline(b.text)}</p>`); continue; }
		body.push(`<h2>${inline(b.title)}</h2>`, '<ul class="links">');
		for (const it of b.items) {
			body.push(`<li><a class="short" href="${BASE}${esc(it.name)}"><span>/</span>${esc(it.name)}</a>` +
				`<button class="copy" type="button" data-url="${esc(short(it.name))}">copy link</button>` +
				(it.aliases.length ? '<p class="also">also ' + it.aliases.map(a => `<a href="${BASE}${esc(a.name)}" title="${esc(a.target)}">/${esc(a.name)}</a>`).join(' ') + '</p>' : '') +
				`<p class="desc">${inline(it.text)}</p>` +
				(it.nested.length ? '<div class="nested">' + it.nested.map(x => `<a href="${BASE}${esc(it.name)}/${esc(x.name)}" title="${esc(x.target)}">/${esc(it.name)}/${esc(x.name)}</a>`).join('') + '</div>' : '') +
				'</li>');
		}
		body.push('</ul>');
	}
	const script = `<script>
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button.copy');
    if (!b) return;
    navigator.clipboard.writeText(b.dataset.url).then(function () { b.textContent = 'copied'; setTimeout(function () { b.textContent = 'copy link'; }, 1200); });
  });
</script>`;
	return page({ title: plain(doc.title), description: first ? plain(first.text) : plain(doc.title), body: body.join('\n'), script, head: relMe(proofs) });
}

// rel="me" both in <head> and on the visible links: profile checkers read either.
const relMe = proofs => proofs.map(p => `<link rel="me" href="${esc(p.target)}">\n`).join('');

function proofsPage(doc) {
	const first = doc.blocks.find(b => b.type === 'p');
	const body = [`<h1>${inline(doc.title)}</h1>`];
	for (const b of doc.blocks) {
		if (b.type === 'p') { body.push(`<p>${inline(b.text)}</p>`); continue; }
		body.push(`<h2>${inline(b.title)}</h2>`, '<ul class="links">');
		for (const it of b.items) {
			body.push(`<li><a class="short" rel="me" href="${esc(it.target)}">${esc(it.label)}</a>` +
				`<p class="desc">${inline(it.text)}</p></li>`);
		}
		body.push('</ul>');
	}
	return page({ title: plain(doc.title), description: first ? plain(first.text) : plain(doc.title), body: body.join('\n'), head: relMe(doc.proofs) });
}

// The target with the fragment of the short link, in the browser (ES5: it runs on any page):
//   #anchor          → target#anchor            (a fragment stays a fragment)
//   #/path           → target/path              (a path under the target)
//   #/path#anchor    → target/path#anchor
// The path goes before the query of the target. A target that has its own #fragment keeps it, and the
// fragment of the short link is dropped.
const JOIN = `function join(t, h) {
  if (!h || h === '#' || t.indexOf('#') >= 0) return t;
  if (h.slice(0, 2) !== '#/') return t + h;
  var rest = h.slice(2), i = rest.indexOf('#'), path = i < 0 ? rest : rest.slice(0, i), anchor = i < 0 ? '' : rest.slice(i);
  var q = t.indexOf('?'), base = q < 0 ? t : t.slice(0, q), query = q < 0 ? '' : t.slice(q);
  return base.replace(/\\/+$/, '') + '/' + path + query + anchor;
}`;

// The redirect: a script first (it keeps #fragment), meta refresh without one, a link when both are off.
// Title and Open Graph from the list, for the previews of messengers that read no script and follow no refresh.
function redirect(l) {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(l.path)}</title>
<script>${JOIN}
location.replace(join(${json(l.target)}, location.hash));</script>
<meta http-equiv="refresh" content="0; url=${esc(l.target)}">
<link rel="canonical" href="${esc(l.target)}">
<meta name="description" content="${esc(l.description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(l.path)}">
<meta property="og:description" content="${esc(l.description)}">
<meta property="og:url" content="${esc(short(l.path))}">
<meta name="twitter:card" content="summary">
</head>
<body style="font: 16px/1.6 system-ui, sans-serif; padding: 40px">
<p>Going to <a href="${esc(l.target)}">${esc(l.target)}</a>.</p>
</body>
</html>
`;
}

// 404: the name typed from memory → the link meant. Exact up to case, then the same letters and digits
// (no dots or dashes: "webcryptoapiimpljs"), then the only name it begins, then one clearly nearest by edit
// distance; else a list to pick from.
function notFound(doc) {
	const links = {};
	for (const l of doc.links) links[l.path] = l.target;
	const body = `<h1>No such short link</h1>
<p id="what">Looking it up…</p>
<ul class="links" id="near"></ul>
<p><a href="${BASE}">All the links</a></p>`;
	const script = `<script>
  (function () {
    var BASE = ${json(BASE)}, LINKS = ${json(links)};
    var p = decodeURIComponent(location.pathname);
    if (p.indexOf(BASE) === 0) p = p.slice(BASE.length);
    p = p.replace(/\\/index\\.html$/i, '').replace(/^\\/+|\\/+$/g, '');
    var squash = function (s) { return s.toLowerCase().split('/').map(function (x) { return x.replace(/[^a-z0-9]/g, ''); }).filter(Boolean).join('/'); };
    // edit distance, a swap of two neighbours counting as one edit (optimal string alignment)
    var lev = function (a, b) {
      var d = [], i, j;
      for (i = 0; i <= a.length; i++) d[i] = [i];
      for (j = 1; j <= b.length; j++) d[0][j] = j;
      for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        // two letters swapped ("sldier") is one typo
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      return d[a.length][b.length];
    };
    ${JOIN.replace(/\n/g, '\n    ')}
    var go = function (k) { location.replace(join(LINKS[k], location.hash)); };
    var keys = Object.keys(LINKS), low = p.toLowerCase(), sq = squash(p), k, i;
    for (i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === low) return go(keys[i]);
    var same = keys.filter(function (k) { return squash(k) === sq; });
    if (same.length === 1) return go(same[0]);
    // the beginning of a name ("slider" for slider.js), when only one name of the same depth starts so
    var depth = sq.split('/').length;
    var start = keys.filter(function (k) { var s = squash(k); return sq && s.split('/').length === depth && s.indexOf(sq) === 0; });
    if (start.length === 1) return go(start[0]);
    var scored = keys.map(function (k) { return { k: k, d: lev(sq, squash(k)) }; }).sort(function (a, b) { return a.d - b.d || a.k.length - b.k.length; });
    var limit = Math.max(1, Math.floor(sq.length / 5));
    if (sq && scored[0].d <= limit && (scored.length < 2 || scored[1].d > scored[0].d)) return go(scored[0].k);
    document.getElementById('what').textContent = p ? '"' + p + '" is not in the list. Did you mean:' : 'Pick one:';
    document.getElementById('near').innerHTML = scored.slice(0, 6).map(function (s) {
      return '<li><a class="short" href="' + BASE + s.k + '"><span>/</span>' + s.k.replace(/[&<>"]/g, '') + '</a></li>';
    }).join('');
  })();
</script>`;
	return page({ title: 'No such short link', description: 'Short links to the projects of Yury Slinkin.', body, script });
}

// ---------- the site

const doc = parse('README.md', 'links');
const proofs = parse('proofs/README.md', 'proofs');
rmSync('_site', { recursive: true, force: true });
mkdirSync('_site/proofs', { recursive: true });
writeFileSync('_site/index.html', index(doc, proofs.proofs));
writeFileSync('_site/proofs/index.html', proofsPage(proofs));
// the 404 lookup finds the proofs page too ("proof", "Proofs/")
writeFileSync('_site/404.html', notFound({ links: [...doc.links, { path: 'proofs', target: short('proofs/') }] }));
for (const l of doc.links) {
	mkdirSync('_site/' + l.path, { recursive: true });
	writeFileSync('_site/' + l.path + '/index.html', redirect(l));
}
console.log(`_site/: index.html, 404.html, proofs/ (${proofs.proofs.length} accounts), ${doc.links.length} short links under ${BASE}`);
for (const l of doc.links) console.log(`  ${BASE}${l.path} → ${l.target}`);
