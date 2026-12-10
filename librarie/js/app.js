(function () {
  "use strict";

  const BOOKS = window.BOOKS;
  const byId = Object.fromEntries(BOOKS.map((b) => [b.id, b]));
  const app = document.getElementById("app");

  // ---------- utilitare ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => n.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " lei";
  const stars = (r) => "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r));

  function load(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === "object" ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* stocare indisponibilă: continuăm în memorie */ }
  }

  let cart = load("derry-cart", {});
  let favs = load("derry-favs", {});
  // elimină din coș cărțile care nu mai există în catalog
  Object.keys(cart).forEach((id) => { if (!byId[id]) delete cart[id]; });

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // Copertă desenată în CSS (fără imagini protejate de drepturi de autor)
  function cover(b, variant = "front", size = "") {
    const [c1, c2] = b.color;
    const style = `--c1:${c1};--c2:${c2}`;
    if (variant === "back") {
      return `<div class="cover cover--back ${size}" style="${style}"><p>${esc(b.desc)}</p><span class="cover__price">${money(b.price)}</span></div>`;
    }
    if (variant === "spine") {
      return `<div class="cover cover--spine ${size}" style="${style}"><span>STEPHEN KING · ${esc(b.title.toUpperCase())}</span></div>`;
    }
    return `<div class="cover ${size}" style="${style}">
        <span class="cover__author">STEPHEN KING</span>
        <span class="cover__title">${esc(b.title)}</span>
        <span class="cover__year">${b.year}</span>
      </div>`;
  }

  // ---------- coș ----------
  function cartCount() { return Object.values(cart).reduce((a, q) => a + q, 0); }

  function addToCart(id, qty) {
    const b = byId[id];
    if (!b || b.stock === 0) return;
    const current = cart[id] || 0;
    const next = Math.min(b.stock, current + qty);
    if (next === current) { toast(`Stoc maxim atins pentru „${b.title}”`); return; }
    cart[id] = next;
    save("derry-cart", cart);
    renderCart();
    toast(`„${b.title}” a fost adăugată în coș`);
  }

  function setQty(id, qty) {
    const b = byId[id];
    if (!b) return;
    if (qty <= 0) delete cart[id];
    else cart[id] = Math.min(b.stock, qty);
    save("derry-cart", cart);
    renderCart();
  }

  function renderCart() {
    document.getElementById("cart-count").textContent = cartCount();
    const box = document.getElementById("cart-items");
    const ids = Object.keys(cart);
    if (!ids.length) {
      box.innerHTML = `<p class="muted empty">Coșul este gol.</p>`;
    } else {
      box.innerHTML = ids.map((id) => {
        const b = byId[id], q = cart[id];
        return `<div class="line">
          <a href="#${b.id}" class="line__cover">${cover(b, "front", "cover--xs")}</a>
          <div class="line__info">
            <a href="#${b.id}"><strong>${esc(b.title)}</strong></a>
            <span class="muted small">${money(b.price)} / buc.</span>
            <div class="qty">
              <button type="button" data-qty="${b.id}" data-d="-1" aria-label="Scade cantitatea">−</button>
              <span>${q}</span>
              <button type="button" data-qty="${b.id}" data-d="1" aria-label="Crește cantitatea" ${q >= b.stock ? "disabled" : ""}>+</button>
            </div>
          </div>
          <strong>${money(b.price * q)}</strong>
        </div>`;
      }).join("");
    }
    const total = ids.reduce((s, id) => s + byId[id].price * cart[id], 0);
    document.getElementById("cart-total").textContent = money(total);
    document.getElementById("checkout").disabled = !ids.length;
  }

  function openDrawer(open) {
    const d = document.getElementById("drawer");
    d.classList.toggle("open", open);
    d.setAttribute("aria-hidden", String(!open));
    if (open) document.getElementById("checkout-msg").textContent = "";
  }

  // ---------- pagini ----------
  function card(b) {
    return `<a class="card" href="#${b.id}">
      <div class="card__media">${cover(b)}${b.stock === 0 ? `<span class="pill pill--out">Stoc epuizat</span>` : ""}</div>
      <div class="card__body">
        <h3>${esc(b.title)}</h3>
        <div class="card__author"><span class="avatar avatar--sm">SK</span> Stephen King · ${b.year}</div>
        <div class="card__stats">
          <span title="Notă medie">★ ${b.rating.toFixed(1)}</span>
          <span title="Exemplare vândute">⬇ ${b.sold}</span>
          <strong class="card__price">${money(b.price)}</strong>
        </div>
      </div>
    </a>`;
  }

  // Filtrele catalogului stau în pagină; adresa poartă doar #id-ul cărții.
  const filters = { gen: "", q: "", sort: "popular" };

  function catalogPage() {
    const { gen, sort } = filters;
    const q = filters.q.trim().toLowerCase();
    let list = BOOKS.filter((b) =>
      (!gen || b.genre.includes(gen)) &&
      (!q || [b.title, b.original, b.genre, ...b.tags].join(" ").toLowerCase().includes(q)));
    const sorters = {
      popular: (a, b) => b.sold - a.sold,
      rating: (a, b) => b.rating - a.rating,
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      year: (a, b) => b.year - a.year,
    };
    list = list.slice().sort(sorters[sort] || sorters.popular);

    const genres = ["", "Horror", "Thriller", "Fantasy", "Dramă", "SF"];

    document.title = "Librăria Derry — Cărți de Stephen King";
    app.innerHTML = `
      <section class="hero">
        <div>
          <h1>Cărți de Stephen King</h1>
          <p class="muted">Romane horror, thriller și fantasy de la maestrul groazei. ${BOOKS.length} titluri în catalog.</p>
        </div>
      </section>
      <div class="toolbar">
        <div class="chips">
          ${genres.map((g) => `<a class="chip ${g === gen ? "active" : ""}" href="#" data-gen="${g}">${g || "Toate"}</a>`).join("")}
        </div>
        <label class="sort">Sortează:
          <select id="sort">
            <option value="popular">Cele mai vândute</option>
            <option value="rating">Notă</option>
            <option value="price-asc">Preț crescător</option>
            <option value="price-desc">Preț descrescător</option>
            <option value="year">Cele mai noi</option>
          </select>
        </label>
      </div>
      ${q ? `<p class="muted">Rezultate pentru „${esc(q)}”: ${list.length}</p>` : ""}
      ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<p class="empty">Nicio carte găsită.</p>`}
    `;
    const sel = document.getElementById("sort");
    sel.value = sorters[sort] ? sort : "popular";
    sel.addEventListener("change", () => {
      filters.sort = sel.value;
      catalogPage();
    });
  }

  function reviewsKey(id) { return "derry-reviews-" + id; }

  function reviewsHtml(id) {
    const list = Array.isArray(load(reviewsKey(id), [])) ? load(reviewsKey(id), []) : [];
    const items = list.length
      ? list.map((r) => `<div class="review"><div><strong>${esc(r.name || "Anonim")}</strong> <span class="stars">${stars(r.rating)}</span></div><p>${esc(r.text)}</p></div>`).join("")
      : `<p class="muted">Încă nu există recenzii. Fii primul care scrie una!</p>`;
    return `${items}
      <form class="review-form" id="review-form">
        <h3>Scrie o recenzie</h3>
        <input name="name" maxlength="40" placeholder="Numele tău (opțional)">
        <select name="rating" aria-label="Notă">
          ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${stars(n)}</option>`).join("")}
        </select>
        <textarea name="text" required maxlength="600" rows="3" placeholder="Ce părere ai despre carte?"></textarea>
        <button class="btn btn--primary" type="submit">Publică recenzia</button>
      </form>`;
  }

  function detailPage(id) {
    const b = byId[id];
    if (!b) {
      app.innerHTML = `<div class="empty"><h1>Cartea nu a fost găsită</h1><a class="btn" href="#" data-gen="">Înapoi la catalog</a></div>`;
      return;
    }
    document.title = `${b.title} — Librăria Derry`;
    const fav = !!favs[b.id];
    const similar = BOOKS.filter((x) => x.id !== b.id)
      .map((x) => ({ x, score: (x.genre === b.genre ? 2 : 0) + x.tags.filter((t) => b.tags.includes(t)).length }))
      .sort((p, q) => q.score - p.score || q.x.sold - p.x.sold)
      .slice(0, 4).map((p) => p.x);

    app.innerHTML = `
      <nav class="crumbs" aria-label="Navigare"><a href="#" data-gen="">Catalog</a> › <a href="#" data-gen="${esc(b.genre.split(" ")[0])}">${esc(b.genre)}</a> › <span>${esc(b.title)}</span></nav>
      <section class="product">
        <div class="gallery">
          <div class="gallery__main" id="gallery-main">${cover(b, "front", "cover--lg")}</div>
          <div class="gallery__thumbs">
            ${["front", "back", "spine"].map((v, i) => `<button type="button" class="thumb ${i === 0 ? "active" : ""}" data-view="${v}" aria-label="Vizualizare ${v === "front" ? "copertă" : v === "back" ? "spate" : "cotor"}">${cover(b, v, "cover--xs")}</button>`).join("")}
          </div>
        </div>

        <div class="panel">
          <h1 class="panel__title">${esc(b.title)}</h1>
          <p class="muted">Titlu original: <em>${esc(b.original)}</em></p>
          <div class="author">
            <span class="avatar">SK</span>
            <div><strong>Stephen King</strong><div class="muted small">Publicată în ${b.year} · ${esc(b.genre)}</div></div>
          </div>
          <div class="stats">
            <div><strong>★ ${b.rating.toFixed(1)}</strong><span>Notă</span></div>
            <div><strong>${b.sold}</strong><span>Vândute</span></div>
            <div><strong>${b.stock}</strong><span>În stoc</span></div>
          </div>
          <div class="price">${money(b.price)}</div>
          ${b.stock > 0 ? `
            <div class="buy">
              <div class="qty qty--lg">
                <button type="button" id="q-dec" aria-label="Scade cantitatea">−</button>
                <input id="q" type="number" min="1" max="${b.stock}" value="1" aria-label="Cantitate">
                <button type="button" id="q-inc" aria-label="Crește cantitatea">+</button>
              </div>
              <button class="btn btn--primary btn--big" id="add" type="button">Adaugă în coș</button>
            </div>` : `<button class="btn btn--big btn--block" type="button" disabled>Stoc epuizat</button>`}
          <button class="btn btn--block btn--ghost" id="fav" type="button" aria-pressed="${fav}">${fav ? "♥ Salvată la favorite" : "♡ Salvează la favorite"}</button>
          <div class="tags">${b.tags.map((t) => `<a class="tag" href="#" data-q="${esc(t)}">#${esc(t)}</a>`).join("")}</div>
        </div>
      </section>

      <section class="tabs">
        <div class="tabs__bar" role="tablist">
          <button role="tab" class="active" data-tab="desc" aria-selected="true">Descriere</button>
          <button role="tab" data-tab="details" aria-selected="false">Detalii</button>
          <button role="tab" data-tab="reviews" aria-selected="false">Recenzii</button>
        </div>
        <div class="tabs__panel" data-panel="desc"><p>${esc(b.desc)}</p></div>
        <div class="tabs__panel" data-panel="details" hidden>
          <table class="specs">
            <tr><th>Autor</th><td>Stephen King</td></tr>
            <tr><th>Titlu original</th><td>${esc(b.original)}</td></tr>
            <tr><th>Prima publicare</th><td>${b.year}</td></tr>
            <tr><th>Gen</th><td>${esc(b.genre)}</td></tr>
            <tr><th>Limba</th><td>Română</td></tr>
          </table>
        </div>
        <div class="tabs__panel" data-panel="reviews" id="reviews" hidden>${reviewsHtml(b.id)}</div>
      </section>

      <section>
        <h2 class="section-title">Cărți similare</h2>
        <div class="grid">${similar.map(card).join("")}</div>
      </section>
    `;

    // galerie
    app.querySelectorAll(".thumb").forEach((t) => t.addEventListener("click", () => {
      app.querySelectorAll(".thumb").forEach((x) => x.classList.toggle("active", x === t));
      document.getElementById("gallery-main").innerHTML = cover(b, t.dataset.view, "cover--lg");
    }));

    // cantitate + coș
    const q = document.getElementById("q");
    if (q) {
      const clamp = (v) => Math.max(1, Math.min(b.stock, Number.isFinite(v) ? Math.floor(v) : 1));
      document.getElementById("q-dec").addEventListener("click", () => { q.value = clamp(+q.value - 1); });
      document.getElementById("q-inc").addEventListener("click", () => { q.value = clamp(+q.value + 1); });
      q.addEventListener("change", () => { q.value = clamp(+q.value); });
      document.getElementById("add").addEventListener("click", () => addToCart(b.id, clamp(+q.value)));
    }

    // favorite
    document.getElementById("fav").addEventListener("click", (e) => {
      if (favs[b.id]) delete favs[b.id]; else favs[b.id] = true;
      save("derry-favs", favs);
      const on = !!favs[b.id];
      e.currentTarget.textContent = on ? "♥ Salvată la favorite" : "♡ Salvează la favorite";
      e.currentTarget.setAttribute("aria-pressed", String(on));
    });

    // tab-uri
    app.querySelectorAll("[data-tab]").forEach((btn) => btn.addEventListener("click", () => {
      app.querySelectorAll("[data-tab]").forEach((x) => { x.classList.toggle("active", x === btn); x.setAttribute("aria-selected", String(x === btn)); });
      app.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
    }));

    bindReviewForm(b.id);
  }

  function bindReviewForm(id) {
    const form = document.getElementById("review-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const text = String(data.get("text") || "").trim();
      if (!text) return;
      const stored = load(reviewsKey(id), []);
      const list = Array.isArray(stored) ? stored : [];
      const rating = Math.min(5, Math.max(1, parseInt(data.get("rating"), 10) || 5));
      list.unshift({ name: String(data.get("name") || "").trim().slice(0, 40), rating, text: text.slice(0, 600) });
      save(reviewsKey(id), list);
      document.getElementById("reviews").innerHTML = reviewsHtml(id);
      bindReviewForm(id);
      toast("Mulțumim pentru recenzie!");
    });
  }

  // ---------- rutare ----------
  function route() {
    let id = location.hash.replace(/^#/, "");
    try { id = decodeURIComponent(id); } catch (e) { /* adresă invalidă: o folosim ca atare */ }
    const onCatalog = !id || id === "catalog";
    document.getElementById("search").value = onCatalog ? filters.q : "";
    if (onCatalog) catalogPage();
    else detailPage(id);
    window.scrollTo(0, 0);
    document.querySelectorAll(".nav a").forEach((a) =>
      a.classList.toggle("active", onCatalog && !filters.q && a.dataset.gen === filters.gen));
  }

  // Schimbă filtrele și arată catalogul (golind #id-ul cărții, dacă există).
  function showCatalog(changes) {
    Object.assign(filters, changes);
    if (location.hash && location.hash !== "#") location.hash = "";
    else route();
  }

  // ---------- evenimente globale ----------
  document.getElementById("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    showCatalog({ q: document.getElementById("search").value.trim(), gen: "" });
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-gen], [data-q]");
    if (!a) return;
    e.preventDefault();
    if (a.hasAttribute("data-q")) showCatalog({ q: a.dataset.q, gen: "" });
    else showCatalog({ gen: a.dataset.gen, q: "" });
  });
  document.getElementById("cart-open").addEventListener("click", () => openDrawer(true));
  document.getElementById("cart-close").addEventListener("click", () => openDrawer(false));
  document.getElementById("drawer").addEventListener("click", (e) => { if (e.target.id === "drawer") openDrawer(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") openDrawer(false); });
  document.getElementById("cart-items").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qty]");
    if (btn) setQty(btn.dataset.qty, (cart[btn.dataset.qty] || 0) + Number(btn.dataset.d));
  });
  document.getElementById("checkout").addEventListener("click", () => {
    if (!cartCount()) return;
    cart = {};
    save("derry-cart", cart);
    renderCart();
    document.getElementById("checkout-msg").textContent = "Comandă simulată plasată. Acesta este un magazin demonstrativ: nu s-a efectuat nicio plată.";
  });

  window.addEventListener("hashchange", route);
  renderCart();
  route();
})();
