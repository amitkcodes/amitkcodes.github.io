// Portfolio of Amit Kaushik — all project data lives in assets/data/projects.json
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- theme ----------
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  if (saved) root.dataset.theme = saved;
  else if (matchMedia("(prefers-color-scheme: dark)").matches) root.dataset.theme = "dark";
  $("#theme").onclick = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  };
  $("#menu").onclick = () => $("#links").classList.toggle("open");
  document.querySelectorAll("#links a").forEach((a) => (a.onclick = () => $("#links").classList.remove("open")));
  $("#year").textContent = new Date().getFullYear();

  // ---------- IST clock ----------
  function tick() {
    const now = new Date();
    const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    const p = (n) => String(n).padStart(2, "0");
    $("#clock").textContent = `${p(ist.getHours())}:${p(ist.getMinutes())}:${p(ist.getSeconds())}`;
    $("#clock-date").textContent = ist.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
    $("#bar").style.width = (ist.getSeconds() / 59) * 100 + "%";
  }
  tick(); setInterval(tick, 1000);

  // ---------- lightbox (gallery with prev / next) ----------
  const lb = $("#lightbox");
  let lbList = [], lbIdx = 0;
  function showLB() {
    const it = lbList[lbIdx];
    lb.querySelector("img").src = it.src; lb.querySelector("img").alt = it.caption || "";
    lb.querySelector("figcaption").textContent = `${lbIdx + 1} / ${lbList.length}  ·  ${it.caption || ""}`;
  }
  function openLB(list, i) { lbList = list; lbIdx = i; showLB(); lb.hidden = false; document.body.style.overflow = "hidden"; }
  function closeLB() { lb.hidden = true; document.body.style.overflow = ""; }
  const step = (d) => { lbIdx = (lbIdx + d + lbList.length) % lbList.length; showLB(); };
  lb.querySelector(".lb-prev").onclick = (e) => { e.stopPropagation(); step(-1); };
  lb.querySelector(".lb-next").onclick = (e) => { e.stopPropagation(); step(1); };
  lb.querySelector(".lb-close").onclick = closeLB;
  lb.onclick = (e) => { if (e.target === lb) closeLB(); };
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  let tx = 0;
  lb.addEventListener("touchstart", (e) => (tx = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });

  // ---------- reveal on scroll ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 }) : null;
  const reveal = (el) => { if (io) { el.classList.add("reveal"); io.observe(el); } };

  // ---------- projects ----------
  fetch("assets/data/projects.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((data) => {
      const user = data.github_user;
      renderFeatured(data.featured, user);
      renderEarlier(data.earlier);
      checkRepos(user);
      loadMore(user, data);
      renderStats(data);
    })
    .catch((e) => { $("#featured").innerHTML = `<p class="muted">Could not load projects (${esc(e.message)}).</p>`; });

  function renderStats(data) {
    const tech = new Set();
    data.featured.forEach((p) => p.stack.forEach((t) => tech.add(t)));
    $("#stats").innerHTML = [
      [data.featured.length, "production portals"],
      [data.featured.length + data.earlier.length + "+", "projects shipped"],
      [tech.size + "+", "technologies used"],
    ].map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join("");
  }

  function renderFeatured(list, user) {
    const box = $("#featured");
    box.innerHTML = "";
    list.forEach((p) => {
      const el = document.createElement("article");
      el.className = "proj";
      el.id = p.id;
      const imgs = (p.images || []).map((im) => (typeof im === "string" ? { src: im, caption: "" } : im))
        .map((im) => ({ src: "assets/img/" + im.src, caption: im.caption || "" }));
      const liveBtn = p.live ? `<a class="btn sm primary" href="${esc(p.live)}" target="_blank" rel="noopener">▶ Live demo</a>` : "";
      const privBtn = `<span class="btn sm disabled lock-btn code-slot" data-repo="${p.repo_private ? "" : esc(p.repo)}" title="The source code is not public">🔒 Source code private</span>`;
      el.innerHTML = `
        <div class="gallery">
          <div class="main">${imgs[0] ? `<img src="${esc(imgs[0].src)}" alt="${esc(imgs[0].caption)}" loading="lazy"><span class="count">📸 ${imgs.length} screenshots</span>` : ""}</div>
          <p class="cap">${esc(imgs[0] ? imgs[0].caption : "")}</p>
          ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) => `<button class="${i ? "" : "on"}" data-i="${i}" aria-label="${esc(im.caption)}" title="${esc(im.caption)}"><img src="${esc(im.src)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
        </div>
        <div>
          <div class="meta"><span class="badge">${esc(p.category)}</span><span class="badge v">${esc(p.version)}</span></div>
          <h3>${esc(p.title)}</h3>
          <p class="muted">${esc(p.summary)}</p>
          <ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
          <div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
          <div class="actions">${liveBtn}${privBtn}</div>
          ${p.note ? `<p class="note">ℹ ${esc(p.note)}</p>` : ""}
          <p class="updated">Last updated: ${esc(p.updated)}</p>
        </div>`;
      const main = el.querySelector(".main"), cap = el.querySelector(".cap");
      let cur = 0;
      const show = (i) => {
        cur = i; main.querySelector("img").src = imgs[i].src; cap.textContent = imgs[i].caption;
        el.querySelectorAll(".thumbs button").forEach((x, j) => x.classList.toggle("on", j === i));
      };
      main.onclick = () => imgs.length && openLB(imgs, cur);
      el.querySelectorAll(".thumbs button").forEach((b) => (b.onclick = () => show(+b.dataset.i)));
      box.appendChild(el);
      reveal(el);
    });
  }

  function renderEarlier(list) {
    $("#earlier").innerHTML = list.map((p) => `
      <div class="card">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        <div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        <div class="foot-row"><span class="code-slot" data-repo="${esc(p.repo)}">🔒 Source code private</span></div>
      </div>`).join("");
    document.querySelectorAll("#earlier .card").forEach(reveal);
  }


  // ---------- GitHub: show a link only when the repo is PUBLIC ----------
  const repoCache = {};
  function repoInfo(user, repo) {
    if (!repoCache[repo]) repoCache[repo] = fetch(`https://api.github.com/repos/${user}/${repo}`)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null);
    return repoCache[repo];
  }
  function checkRepos(user) {
    document.querySelectorAll(".code-slot[data-repo]").forEach(async (el) => {
      const repo = el.dataset.repo;
      if (!repo) return;
      const info = await repoInfo(user, repo);
      if (info && !info.private) {
        const a = document.createElement("a");
        a.href = info.html_url; a.target = "_blank"; a.rel = "noopener";
        a.className = el.classList.contains("btn") ? "btn sm" : "gh-link";
        a.textContent = "GitHub ↗";
        el.replaceWith(a);
      }
    });
  }

  // ---------- More from GitHub: best public repos, picked automatically ----------
  function loadMore(user, data) {
    const shown = new Set([...data.featured.map((p) => p.repo), ...data.earlier.map((p) => p.repo), ...(data.github_hide || [])].map((x) => String(x).toLowerCase()));
    fetch(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        const score = (r) => (r.stargazers_count || 0) * 6 + (r.description ? 4 : 0) + (r.homepage ? 3 : 0) + (r.language ? 2 : 0)
          + Math.log10((r.size || 1) + 1) + (Date.now() - new Date(r.pushed_at) < 365 * 864e5 ? 2 : 0);
        const repos = list.filter((r) => !r.fork && !r.archived && !shown.has(r.name.toLowerCase()) && (r.size || 0) > 5)
          .sort((a, b) => score(b) - score(a));
        const box = $("#more"), sec = $("#more-sec");
        if (repos.length < 2) { sec.hidden = true; return; }   // too few public repos -> hide section
        const card = (r) => `
          <a class="card" href="${esc(r.html_url)}" target="_blank" rel="noopener">
            <h3>${esc(r.name.replace(/[_-]+/g, " ").trim())}</h3>
            <p>${esc(r.description || "Project on GitHub.")}</p>
            <div class="foot-row">
              ${r.language ? `<span><i class="lang-dot"></i>${esc(r.language)}</span>` : ""}
              ${r.stargazers_count ? `<span>★ ${r.stargazers_count}</span>` : ""}
              <span>${new Date(r.pushed_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
              ${r.homepage ? `<span>🌐 live</span>` : ""}
              <span class="gh-link">GitHub ↗</span>
            </div>
          </a>`;
        box.innerHTML = repos.slice(0, 9).map(card).join("");
        box.querySelectorAll(".card").forEach(reveal);
        if (repos.length > 9) {
          const b = $("#more-all"); b.hidden = false; b.textContent = `Show all ${repos.length} projects`;
          b.onclick = () => { box.innerHTML = repos.map(card).join(""); b.hidden = true; };
        }
      })
      .catch(() => { $("#more-sec").hidden = true; });
  }

  window.addEventListener("contextmenu", (e) => { if (e.target.closest(".gallery, .lightbox")) e.preventDefault(); });
})();
