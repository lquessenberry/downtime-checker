/* Global Bigfoot Sightings message board admin (board-admin.html). Hide, delete, restore posts and block posters. */
(function () {
  "use strict";
  var KEY = "ngb-admin";
  var S = { kind: "topics", status: "all", page: 1 };
  function $(id) { return document.getElementById(id); }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function token() { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function setToken(t) { try { if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } }
  function api(path, body) {
    var init = { method: body ? "POST" : "GET", headers: { "Accept": "application/json", "X-Board-Admin": token() }, cache: "no-store" };
    if (body) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(body); }
    return fetch("/api/board" + path, init).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "Server error." }; }).then(function (j) {
        if (r.status === 401 && path !== "/admin/login") { setToken(""); show(false); }
        if (!r.ok || !j.ok) throw new Error(j.error || "Something went wrong.");
        return j;
      });
    });
  }
  function err(id, msg) { var p = $(id); p.textContent = msg || ""; p.hidden = !msg; }
  function show(signedIn) { $("adm-login").hidden = signedIn; $("adm-panel").hidden = !signedIn; if (signedIn) load(); }
  function when(ts) { return new Date(ts * 1000).toLocaleString(); }
  function btn(label, cls, fn) { var b = make("button", "ngb-btn " + cls, label); b.type = "button"; b.addEventListener("click", fn); return b; }
  function act(kind, id, action) {
    if (action === "delete" && !window.confirm("Delete this " + kind + "? It disappears from the board (you can restore it here).")) return;
    api("/admin/moderate", { kind: kind, id: id, action: action }).then(load).catch(function (e) { err("adm-err", e.message); });
  }
  function block(kind, id, author) {
    if (!window.confirm("Block " + author + " from posting and hide everything they posted?")) return;
    var reason = window.prompt("Reason (optional, only you see it):", "") || "";
    api("/admin/block", { kind: kind, id: id, hide_all: true, reason: reason }).then(function (j) {
      err("adm-err", "");
      window.alert("Blocked. " + j.hidden + " posts hidden.");
      load();
    }).catch(function (e) { err("adm-err", e.message); });
  }
  function load() {
    err("adm-err", "");
    var list = $("adm-list");
    list.innerHTML = "";
    list.appendChild(make("p", "ngb-loading", "Loading…"));
    $("adm-filters").hidden = S.kind === "blocks";
    if (S.kind === "blocks") {
      api("/admin/blocks").then(function (j) {
        list.innerHTML = "";
        if (!j.blocks.length) list.appendChild(make("p", "ngb-empty", "Nobody is blocked."));
        j.blocks.forEach(function (b) {
          var d = make("div", "adm-item" + (b.active ? "" : " st-deleted"));
          d.appendChild(make("h3", null, b.author + (b.active ? "" : " (unblocked)")));
          d.appendChild(make("p", "ngb-meta", when(b.created) + " · id " + b.who + (b.reason ? " · " + b.reason : "")));
          if (b.active) {
            var row = make("div", "ngb-actions");
            row.appendChild(btn("UNBLOCK", "ngb-ghost", function () { api("/admin/block", { action: "unblock", block_id: b.id }).then(load).catch(function (e) { err("adm-err", e.message); }); }));
            d.appendChild(row);
          }
          list.appendChild(d);
        });
        $("adm-page").textContent = "";
      }).catch(function (e) { list.innerHTML = ""; err("adm-err", e.message); });
      return;
    }
    api("/admin/items?kind=" + S.kind + "&status=" + S.status + "&page=" + S.page).then(function (j) {
      list.innerHTML = "";
      if (!j.items.length) list.appendChild(make("p", "ngb-empty", "Nothing here."));
      var kind = S.kind === "comments" ? "comment" : "topic";
      j.items.forEach(function (it) {
        var d = make("div", "adm-item st-" + it.status);
        var h = make("h3", null, kind === "topic" ? it.title : "On: " + (it.topic_title || ""));
        var st = make("span", "adm-st", it.status.toUpperCase() + (it.reports ? " · " + it.reports + " REPORTS" : ""));
        h.appendChild(st);
        d.appendChild(h);
        var m = make("p", "ngb-meta");
        m.appendChild(make("strong", "ngb-author", it.author));
        if (it.starter) m.appendChild(make("span", "ngb-tag", "STARTER"));
        m.appendChild(document.createTextNode(" · " + when(it.created) + " · #" + it.id + (it.who ? " · id " + it.who : "")));
        d.appendChild(m);
        if (it.body) d.appendChild(make("div", "ngb-text", it.body.length > 600 ? it.body.slice(0, 600) + "…" : it.body));
        var row = make("div", "ngb-actions");
        if (it.status !== "live") row.appendChild(btn("RESTORE", "ngb-ghost", function () { act(kind, it.id, "restore"); }));
        if (it.status === "live") row.appendChild(btn("HIDE", "ngb-ghost", function () { act(kind, it.id, "hide"); }));
        if (it.status !== "deleted") row.appendChild(btn("DELETE", "adm-danger", function () { act(kind, it.id, "delete"); }));
        if (!it.starter) row.appendChild(btn("BLOCK POSTER", "adm-danger", function () { block(kind, it.id, it.author); }));
        d.appendChild(row);
        list.appendChild(d);
      });
      $("adm-page").textContent = "PAGE " + S.page;
      $("adm-prev").disabled = S.page <= 1;
      $("adm-next").disabled = j.items.length < 50;
    }).catch(function (e) { list.innerHTML = ""; err("adm-err", e.message); });
  }
  $("adm-login").addEventListener("submit", function (ev) {
    ev.preventDefault();
    err("adm-login-err", "");
    api("/admin/login", { password: $("adm-pw").value }).then(function (j) {
      setToken(j.token);
      $("adm-pw").value = "";
      show(true);
    }).catch(function (e) { err("adm-login-err", e.message); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-kind]"), function (b) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-kind]"), function (o) { o.classList.toggle("on", o === b); });
      S.kind = b.getAttribute("data-kind"); S.page = 1; load();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-status]"), function (b) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-status]"), function (o) { o.classList.toggle("on", o === b); });
      S.status = b.getAttribute("data-status"); S.page = 1; load();
    });
  });
  $("adm-prev").addEventListener("click", function () { if (S.page > 1) { S.page--; load(); } });
  $("adm-next").addEventListener("click", function () { S.page++; load(); });
  $("adm-out").addEventListener("click", function () { setToken(""); show(false); });
  show(!!token());
})();
