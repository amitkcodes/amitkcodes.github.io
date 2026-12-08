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

  // ---------- lightbox ----------
  const lb = $("#lightbox");
  function openLB(src, alt) { lb.querySelector("img").src = src; lb.querySelector("img").alt = alt || ""; lb.hidden = false; }
  lb.onclick = (e) => { if (e.target !== lb.querySelector("img")) lb.hidden = true; };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.hidden = true; });

  // ---------- reveal on scroll ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 }) : null;
  const reveal = (el) => { if (io) { el.classList.add("reveal"); io.observe(el); } };

  // ---------- projects ----------
  fetch("assets/data/projects.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((data) => {
      const user = data.github_user;
      renderFeatured(data.featured, user);
      renderEarlier(data.earlier, user);
      renderStats(data);
      loadRepos(user, data);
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
      const imgs = p.images || [];
      const codeBtn = p.repo_private
        ? `<span class="btn sm disabled">🔒 Code private</span>`
        : `<a class="btn sm" href="https://github.com/${esc(user)}/${esc(p.repo)}" target="_blank" rel="noopener">Source code ↗</a>`;
      const liveBtn = p.live ? `<a class="btn sm primary" href="${esc(p.live)}" target="_blank" rel="noopener">▶ Live demo</a>` : "";
      const relBtn = !p.repo_private ? `<a class="btn sm ghost" href="https://github.com/${esc(user)}/${esc(p.repo)}/releases" target="_blank" rel="noopener">Downloads</a>` : "";
      el.innerHTML = `
        <div class="gallery">
          <div class="main">${imgs[0] ? `<img src="assets/img/${esc(imgs[0])}" alt="${esc(p.title)} screenshot" loading="lazy">` : ""}</div>
          ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) => `<button class="${i ? "" : "on"}" data-src="assets/img/${esc(im)}" aria-label="Screenshot ${i + 1}"><img src="assets/img/${esc(im)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
        </div>
        <div>
          <div class="meta"><span class="badge">${esc(p.category)}</span><span class="badge v">${esc(p.version)}</span>${p.repo_private ? `<span class="badge lock">Private repo</span>` : ""}</div>
          <h3>${esc(p.title)}</h3>
          <p class="muted">${esc(p.summary)}</p>
          <ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
          <div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
          <div class="actions">${liveBtn}${codeBtn}${relBtn}</div>
          ${p.note ? `<p class="note">ℹ ${esc(p.note)}</p>` : ""}
          <p class="updated">Last updated: ${esc(p.updated)}</p>
        </div>`;
      const main = el.querySelector(".main");
      main.onclick = () => { const i = main.querySelector("img"); if (i) openLB(i.src, i.alt); };
      el.querySelectorAll(".thumbs button").forEach((b) => (b.onclick = () => {
        el.querySelectorAll(".thumbs button").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        main.querySelector("img").src = b.dataset.src;
      }));
      box.appendChild(el);
      reveal(el);
    });
  }

  function renderEarlier(list, user) {
    $("#earlier").innerHTML = list.map((p) => `
      <a class="card" href="https://github.com/${esc(user)}/${esc(p.repo)}" target="_blank" rel="noopener">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        <div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        <div class="foot-row">View on GitHub ↗</div>
      </a>`).join("");
    document.querySelectorAll("#earlier .card").forEach(reveal);
  }

  // ---------- all repos from GitHub API (auto-updating) ----------
  let repos = [];
  function loadRepos(user, data) {
    const hide = new Set([`${user}.github.io`.toLowerCase()]);
    fetch(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`)
      .then((r) => { if (!r.ok) throw new Error("GitHub API " + r.status); return r.json(); })
      .then((list) => {
        repos = list.filter((r) => !r.fork && !hide.has(r.name.toLowerCase()));
        drawRepos();
      })
      .catch(() => {
        // fallback: show the repos named in projects.json
        repos = [...data.featured.filter((p) => !p.repo_private).map((p) => ({ name: p.repo, description: p.summary, html_url: `https://github.com/${user}/${p.repo}` })),
                 ...data.earlier.map((p) => ({ name: p.repo, description: p.summary, html_url: `https://github.com/${user}/${p.repo}` }))];
        drawRepos();
      });
    $("#repo-search").oninput = drawRepos;
  }
  function drawRepos() {
    const q = $("#repo-search").value.trim().toLowerCase();
    const list = repos.filter((r) => !q || (r.name + " " + (r.description || "") + " " + (r.language || "")).toLowerCase().includes(q));
    $("#repo-list").innerHTML = list.length ? list.map((r) => `
      <a class="card" href="${esc(r.html_url)}" target="_blank" rel="noopener">
        <h3>${esc(r.name.replace(/[_-]+/g, " ").trim())}</h3>
        <p>${esc(r.description || "No description yet.")}</p>
        <div class="foot-row">
          ${r.language ? `<span><i class="lang-dot"></i>${esc(r.language)}</span>` : ""}
          ${r.stargazers_count ? `<span>★ ${r.stargazers_count}</span>` : ""}
          ${r.pushed_at ? `<span>Updated ${new Date(r.pushed_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>` : ""}
          ${r.homepage ? `<span>🌐 live</span>` : ""}
        </div>
      </a>`).join("") : `<p class="muted">No repositories match.</p>`;
  }
})();
