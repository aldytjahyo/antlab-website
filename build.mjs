#!/usr/bin/env node
// Build website AntLab — hanya Node stdlib, tanpa dependency npm.
// Membaca content/*.json (diedit Pak Aldy lewat Decap CMS di /admin),
// meng-generate dist/ untuk Cloudflare Pages.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

const settings = readJson("content/settings.json");
const updates = readdirSync(join(ROOT, "content/updates"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => readJson(join("content/updates", f)))
  .sort((a, b) => (b.urutan || 0) - (a.urutan || 0));
const pages = readJson("content/pages.json");
const apps = readdirSync(join(ROOT, "content/apps"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => readJson(join("content/apps", f)))
  .sort((a, b) => (a.urutan || 99) - (b.urutan || 99));
const visibleApps = apps.filter((a) => a.tampil);
const featured = visibleApps.find((a) => a.unggulan) || visibleApps[0];

const css = readFileSync(join(ROOT, "src/style.css"), "utf8");
const js = readFileSync(join(ROOT, "src/main.js"), "utf8");

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const siteUrl = (settings.siteUrl || "https://antlab.my.id").replace(/\/$/, "");

function downloadButton(app, cls = "dl") {
  if (app.linkApk) {
    return `<a class="${cls}" style="background:${esc(app.warnaAksen)}" href="${esc(app.linkApk)}">Download APK</a>`;
  }
  return `<a class="${cls} disabled" aria-disabled="true" title="APK belum terbit">Segera Dirilis</a>`;
}

function nav(active) {
  const item = (href, label, key) =>
    `<a href="${href}"${active === key ? ' class="active" aria-current="page"' : ""}>${label}</a>`;
  return `<header class="nav"><div class="wrap"><nav class="bar" aria-label="Utama">
    <a class="logo" href="/"><img src="/assets/antlab-logo.png" alt="Logo AntLab" width="40" height="40">${esc(settings.siteName)}</a>
    <div class="links">
      ${item("/", "⌂ Beranda", "beranda")}
      ${item("/#aplikasi", "Aplikasi", "aplikasi")}
      ${item("/tentang/", "Tentang", "tentang")}
      ${item("/riwayat-update/", "Riwayat Update", "update")}
      <a class="gh" href="${esc(settings.githubUrl)}" rel="noopener">GitHub ↗</a>
    </div>
  </nav></div></header>`;
}

function footer() {
  return `<footer>
  <svg class="wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0,60 C360,110 1080,0 1440,50 L1440,90 L0,90 Z" fill="#101a08"/></svg>
  <div class="inner"><div class="wrap">
    <div class="foot">
      <div class="brand"><b>${esc(settings.siteName)}</b><span>${esc(settings.slogan)}</span></div>
      <nav aria-label="Footer">
        <a href="/#aplikasi">Aplikasi</a>
        <a href="/tentang/">Tentang</a>
        <a href="/cara-install/">Cara Install</a>
        <a href="/kebijakan-privasi/">Kebijakan Privasi</a>
        <a href="${esc(settings.githubUrl)}" rel="noopener">GitHub</a>
      </nav>
    </div>
    <div class="foot-bottom"><span>${esc(settings.copyright)}</span><span class="right">${esc(settings.footerRight)}</span></div>
  </div></div>
</footer>`;
}

function layout({ title, description, active, body, path = "/" }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — ${esc(settings.siteName)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${siteUrl}${path}">
<link rel="icon" href="/favicon.ico">
<meta property="og:title" content="${esc(title)} — ${esc(settings.siteName)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${siteUrl}${path}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
${nav(active)}
<main>
${body}
</main>
${footer()}
<script>${js}</script>
</body>
</html>
`;
}

function appCard(app) {
  const meta = [app.versi ? `v${app.versi.replace(/^v/, "")}` : "", app.ukuran, app.androidMinimal ? `Android ${app.androidMinimal}` : ""]
    .filter(Boolean).join(" · ");
  return `<article class="card reveal" data-cat="${esc(app.kategori.toLowerCase())}" style="background:${esc(app.warnaPastel || "#eef5d2")}">
    ${app.ikon ? `<img class="appicon" src="${esc(app.ikon)}" alt="Ikon ${esc(app.nama)}" width="88" height="88" loading="lazy">` : ""}
    <a class="arrow" href="/aplikasi/${esc(app.slug)}/" aria-label="Detail ${esc(app.nama)}">→</a>
    <h3>${esc(app.nama)}</h3>
    <div class="tag" style="color:${esc(app.warnaAksen)}">${esc(app.tagline)}</div>
    <div class="chips"><span class="chip" style="color:${esc(app.warnaAksen)}">${esc(app.kategori)}</span><span class="chip">${esc(app.status)}</span></div>
    <p class="desc">${esc(app.deskripsi)}</p>
    <div class="foot"><span class="meta">${esc(meta)}</span>${downloadButton(app)}</div>
  </article>`;
}

function homePage() {
  const shots = featured?.screenshot || [];
  const categories = [...new Set(visibleApps.map((a) => a.kategori))];
  const marqueeItems = (settings.marquee || []).map((m) => `${esc(m)} ✦ `).join("");
  const body = `
<section class="hero" style="padding:0">
  <div class="blob" aria-hidden="true"></div><div class="blob2" aria-hidden="true"></div>
  <div class="wrap"><div class="hero-grid">
    <div>
      <span class="chip" style="background:var(--lime-soft);color:var(--lime-d)">🐜 ${esc(settings.badge)}</span>
      <h1>${esc(settings.headline1)}<span>${esc(settings.headline2)}</span></h1>
      <p class="lead">${esc(settings.heroLead)}</p>
      <div class="cta">
        <a class="btn btn-lime" href="#aplikasi">⬇ ${esc(settings.ctaPrimary)} →</a>
        <a class="btn btn-outline" href="/tentang/">ⓘ ${esc(settings.ctaSecondary)}</a>
      </div>
    </div>
    <div class="phones" id="phones" aria-hidden="true">
      ${shots[1] ? `<div class="phone left"><img src="${esc(shots[1])}" alt="" loading="eager"></div>` : ""}
      ${shots[2] ? `<div class="phone right"><img src="${esc(shots[2])}" alt="" loading="eager"></div>` : ""}
      ${shots[0] ? `<div class="phone main"><img src="${esc(shots[0])}" alt="Tampilan aplikasi ${esc(featured.nama)}" loading="eager"></div>` : ""}
    </div>
  </div></div>
</section>
<div class="marquee" aria-hidden="true"><span class="track">${marqueeItems}</span><span class="track">${marqueeItems}</span></div>

<section id="aplikasi"><div class="wrap">
  <div class="kicker reveal">${esc(settings.katalogKicker)}</div>
  <h2 class="sec reveal">${esc(settings.katalogTitle)}</h2>
  <p class="sec-sub reveal">${esc(settings.katalogSub)}</p>
  <div class="filters reveal" id="filters" role="group" aria-label="Filter kategori">
    <button class="on" data-f="semua" aria-pressed="true">Semua</button>
    ${categories.map((c) => `<button data-f="${esc(c.toLowerCase())}" aria-pressed="false">${esc(c)}</button>`).join("")}
  </div>
  <div class="cards">
    ${visibleApps.map(appCard).join("\n")}
    <article class="card soon reveal" data-cat="segera">
      <div class="plus" aria-hidden="true">+</div>
      <h3>${esc(settings.comingSoonTitle)}</h3>
      <p>${esc(settings.comingSoonText)}</p>
    </article>
  </div>
</div></section>

${featured ? `<section style="padding-top:0"><div class="wrap">
  <div class="unggulan reveal">
    <div>${featured.gambarUtama ? `<img class="shot" src="${esc(featured.gambarUtama)}" alt="Gambar utama ${esc(featured.nama)}" loading="lazy">` : ""}</div>
    <div>
      <span class="chip">★ ${esc(settings.unggulanLabel)}</span>
      <h3>${esc(featured.nama)}</h3>
      <div class="tag" style="color:${esc(featured.warnaAksen)}">${esc(featured.tagline)}</div>
      <p>${esc(featured.deskripsi)}</p>
      <ul>${(featured.fitur || []).map((f) => `<li>${esc(f.judul)}</li>`).join("")}</ul>
      <a class="btn btn-dark" href="/aplikasi/${esc(featured.slug)}/">Lihat Detail Aplikasi →</a>
    </div>
  </div>
</div></section>` : ""}

<section style="padding-top:0"><div class="wrap">
  <div class="kicker reveal">${esc(settings.updateKicker)}</div>
  <h2 class="sec reveal">${esc(settings.updateTitle)}</h2>
  <p class="sec-sub reveal">${esc(settings.updateSub)}</p>
  <div class="updates">
    ${updates.slice(0, 3).map((u) => `<article class="update reveal">
      <h3>${esc(u.aplikasi)} v${esc(String(u.versi).replace(/^v/, ""))}</h3>
      <div class="when">${esc(u.tanggal || u.label)}</div>
      <p>${esc(u.ringkasan || (u.perubahan || [])[0] || "")}</p>
      <span class="chip">${esc(u.label)}</span>
    </article>`).join("\n")}
  </div>
  <p style="margin-top:28px"><a class="btn btn-outline" href="/riwayat-update/">Lihat Semua Catatan Versi →</a></p>
  <div class="trust reveal">
    ${(settings.trustItems || []).map((t) => `<div class="item"><span class="ic" aria-hidden="true">${esc(t.icon)}</span><div><b>${esc(t.title)}</b><span>${esc(t.text)}</span></div></div>`).join("\n")}
  </div>
</div></section>`;
  return layout({ title: "Beranda", description: settings.heroLead, active: "beranda", body, path: "/" });
}

function detailPage(app) {
  const specs = [
    ["Versi", app.versi || "Segera dirilis"],
    ["Ukuran", app.ukuran || "Tercantum saat rilis"],
    ["Android minimal", app.androidMinimal || "Dicek saat rilis"],
    ["Kategori", app.kategori],
    ["Status", app.status],
    ["SHA-256", app.sha256 || "Tercantum saat rilis"],
  ];
  const body = `
<section class="detail-head" style="padding-top:24px"><div class="wrap">
  <a href="/#aplikasi" style="font-weight:700;color:var(--lime-d);text-decoration:none">← Semua Aplikasi</a>
  <h2 class="sec" style="font-size:clamp(40px,5vw,60px);margin-top:20px">${esc(app.nama)}</h2>
  <div style="font-weight:800;font-size:22px;color:${esc(app.warnaAksen)};margin-top:8px">${esc(app.tagline)}</div>
  <div class="chips" style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
    <span class="chip" style="color:${esc(app.warnaAksen)}">${esc(app.kategori)}</span>
    <span class="chip">${esc(app.status)}</span>
    <span class="chip">Tanpa Iklan</span>
  </div>
  <p class="sec-sub" style="max-width:70ch">${esc(app.deskripsi)}</p>
  <div style="display:flex;gap:14px;margin-top:30px;flex-wrap:wrap">
    ${app.linkApk
      ? `<a class="btn" style="background:${esc(app.warnaAksen)};color:#fff" href="${esc(app.linkApk)}">⬇ Download APK</a>`
      : `<a class="btn" style="background:#8a9778;color:#fff" aria-disabled="true">Segera Dirilis</a>`}
    <a class="btn btn-outline" href="/cara-install/">Cara Install</a>
    <a class="btn btn-outline" href="/riwayat-update/">Riwayat Update</a>
  </div>
  ${app.gambarUtama ? `<div class="banner reveal"><img src="${esc(app.gambarUtama)}" alt="Gambar utama ${esc(app.nama)}"></div>` : ""}
  <div class="specs reveal">
    ${specs.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("\n")}
  </div>
</div></section>

${(app.fitur || []).length ? `<section style="padding-top:0"><div class="wrap">
  <h2 class="sec reveal">Fitur utama</h2>
  <div class="feat-grid">
    ${app.fitur.map((f) => `<article class="feat reveal">
      ${f.gambar ? `<img src="${esc(f.gambar)}" alt="${esc(f.judul)}" loading="lazy">` : ""}
      <div class="body"><h3>${esc(f.judul)}</h3><p>${esc(f.teks)}</p></div>
    </article>`).join("\n")}
  </div>
</div></section>` : ""}

${(app.screenshot || []).length ? `<section style="padding-top:0"><div class="wrap">
  <h2 class="sec reveal">Tampilan aplikasi</h2>
  <p class="sec-sub reveal">Data pada gambar adalah contoh tampilan.</p>
  <div class="gallery reveal">
    ${app.screenshot.map((s, i) => `<div class="phone"><img src="${esc(s)}" alt="Screenshot ${esc(app.nama)} ${i + 1}" loading="lazy"></div>`).join("\n")}
  </div>
</div></section>` : ""}`;
  const appUpdates = updates.filter((u) => u.aplikasi === app.nama);
  const bodyFull = body + (appUpdates.length ? `
<section style="padding-top:0"><div class="wrap">
  <h2 class="sec reveal">Catatan versi</h2>
  <p class="sec-sub reveal">Apa yang baru, dan riwayat versi sebelumnya.</p>
  <div class="versions">
    ${changelogList(appUpdates)}
  </div>
</div></section>` : "");
  return layout({ title: app.nama, description: app.deskripsi, active: "aplikasi", body: bodyFull, path: `/aplikasi/${app.slug}/` });
}

function changelogList(list) {
  return list.map((u) => `<article class="version reveal">
      <div class="vhead"><h3>${esc(u.aplikasi)} <span>Versi ${esc(String(u.versi).replace(/^v/, ""))}</span></h3><span class="chip">${esc(u.label)}</span>${u.tanggal ? `<span class="when">${esc(u.tanggal)}</span>` : ""}</div>
      ${u.ringkasan ? `<p class="vsum">${esc(u.ringkasan)}</p>` : ""}
      <ul>${(u.perubahan || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    </article>`).join("\n");
}

function updatesPage() {
  const body = `<section style="padding-top:40px"><div class="wrap">
  <div class="kicker reveal">${esc(settings.updateKicker)}</div>
  <h2 class="sec reveal">Riwayat Perubahan Versi</h2>
  <p class="sec-sub reveal">Apa yang baru di tiap versi, dari yang terbaru. Catatan versi lama tetap tersimpan di sini.</p>
  <div class="versions">
    ${changelogList(updates)}
  </div>
</div></section>`;
  return layout({ title: "Riwayat Update", description: settings.updateSub, active: "update", body, path: "/riwayat-update/" });
}

function aboutPage() {
  const p = pages.tentang;
  const body = `<section style="padding-top:40px"><div class="wrap">
  <div class="kicker reveal">${esc(p.kicker)}</div>
  <h2 class="sec reveal">${esc(p.title)}</h2>
  <p class="sec-sub reveal" style="max-width:70ch">${esc(p.lead)}</p>
  <div class="text-cards">
    ${p.cards.map((c) => `<article class="text-card reveal"><div class="ic" aria-hidden="true">${esc(c.icon)}</div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></article>`).join("\n")}
  </div>
  <div class="closing reveal"><h3>${esc(p.closingTitle)}</h3><p>${esc(p.closingText)}</p></div>
</div></section>`;
  return layout({ title: "Tentang", description: p.lead, active: "tentang", body, path: "/tentang/" });
}

function installPage() {
  const p = pages.caraInstall;
  const body = `<section style="padding-top:40px"><div class="wrap">
  <h2 class="sec reveal">${esc(p.title)}</h2>
  <p class="sec-sub reveal" style="max-width:70ch">${esc(p.lead)}</p>
  <div class="steps">
    ${p.steps.map((s, i) => `<div class="step reveal"><div class="num">${i + 1}</div><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div>`).join("\n")}
  </div>
  <div class="secure reveal"><b>${esc(p.securityTitle)}</b><p>${esc(p.securityText)}</p></div>
</div></section>`;
  return layout({ title: "Cara Install", description: p.lead, active: "", body, path: "/cara-install/" });
}

function privacyPage() {
  const p = pages.privasi;
  const body = `<section style="padding-top:40px"><div class="wrap">
  <div class="kicker reveal">${esc(p.kicker)}</div>
  <h2 class="sec reveal">${esc(p.title)}</h2>
  <p class="sec-sub reveal">${esc(p.lead)}</p>
  <div class="prose reveal">
    ${p.sections.map((s) => `<h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>`).join("\n")}
  </div>
</div></section>`;
  return layout({ title: "Kebijakan Privasi", description: p.lead, active: "", body, path: "/kebijakan-privasi/" });
}

// ---------- generate ----------
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
if (existsSync(join(ROOT, "public"))) cpSync(join(ROOT, "public"), DIST, { recursive: true });

const write = (rel, content) => {
  const full = join(DIST, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
  console.log("  dist/" + rel);
};

console.log("Membangun website AntLab…");
write("index.html", homePage());
for (const app of visibleApps) write(join("aplikasi", app.slug, "index.html"), detailPage(app));
write("riwayat-update/index.html", updatesPage());
write("tentang/index.html", aboutPage());
write("cara-install/index.html", installPage());
write("kebijakan-privasi/index.html", privacyPage());

// Manifest in-app update dari data aplikasi yang sama
for (const app of apps) {
  const manifest = {
    app: app.nama,
    slug: app.slug,
    versionName: app.versi || "",
    versionCode: Number(app.versionCode) || 0,
    apkUrl: app.linkApk || "",
    sha256: app.sha256 || "",
    changelog: app.changelog || "",
    mandatory: false,
  };
  write(join("updates", `${app.slug}.json`), JSON.stringify(manifest, null, 2) + "\n");
}

const urls = ["/", ...visibleApps.map((a) => `/aplikasi/${a.slug}/`), "/riwayat-update/", "/tentang/", "/cara-install/", "/kebijakan-privasi/"];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${siteUrl}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${siteUrl}/sitemap.xml\n`);
console.log(`Selesai. ${visibleApps.length} aplikasi tampil: ${visibleApps.map((a) => a.nama).join(", ") || "-"}`);
