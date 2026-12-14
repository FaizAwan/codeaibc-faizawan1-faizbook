/* Connectly — feed, stories, comments, notifications (localStorage demo) */
(function () {
  "use strict";

  var auth = window.ConnectlyAuth;
  var POSTS_KEY = auth.POSTS_KEY;
  var STORIES_KEY = "connectly_stories";
  var NOTIFS_KEY = "connectly_notifs";
  var THEME_KEY = "connectly_theme";

  var listEl = document.getElementById("feed-list");
  var emptyEl = document.getElementById("feed-empty");
  var postText = document.getElementById("post-text");
  var postBtn = document.getElementById("post-btn");
  var charCount = document.getElementById("char-count");
  var user = auth.currentUser();
  var filter = "all";
  var openCommentId = null;

  if (!user) { window.location.href = "index.html"; return; }

  /* ---------- helpers ---------- */
  function esc(text) {
    var d = document.createElement("div");
    d.textContent = text; /* textContent prevents XSS */
    return d.innerHTML;
  }
  function timeAgo(ts) {
    var s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return "Just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    return Math.floor(s / 86400) + "d ago";
  }
  function initials(name) {
    return name.split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
  }
  function fullName(u) { return u.first + " " + u.last; }

  /* ---------- data ---------- */
  function posts() { return auth.read(POSTS_KEY, []); }
  function savePosts(list) { auth.write(POSTS_KEY, list); }
  function stories() { return auth.read(STORIES_KEY, []); }
  function notifs() { return auth.read(NOTIFS_KEY, []); }

  function seedExtra() {
    if (posts().length < 3) {
      var list = posts();
      var demo = [
        { id: 2, author: "Aisha Khan", text: "Beautiful sunrise on my morning walk today. Grateful for quiet moments before the city wakes up. ☀️", time: Date.now() - 7200000, likes: 12, likedBy: [], comments: [{ id: 21, author: "Omar Ali", text: "Stunning! Where was this?", time: Date.now() - 5400000 }] },
        { id: 3, author: "Omar Ali", text: "Just finished my first week learning JavaScript. Small wins add up — day 7 of #100DaysOfCode!", time: Date.now() - 86400000, likes: 25, likedBy: [], comments: [] }
      ];
      var have = {};
      list.forEach(function (p) { have[p.id] = true; });
      demo.forEach(function (p) { if (!have[p.id]) list.push(p); });
      savePosts(list);
    }
    if (stories().length === 0) {
      auth.write(STORIES_KEY, [
        { id: 1, author: "Aisha Khan", text: "Coffee first, code later ☕" },
        { id: 2, author: "Omar Ali", text: "Day 7 done. 93 to go!" },
        { id: 3, author: "Sara Ahmed", text: "New book, new weekend." }
      ]);
    }
    if (notifs().length === 0) {
      auth.write(NOTIFS_KEY, [
        { id: 1, text: "Aisha Khan liked your welcome post.", time: Date.now() - 3600000, read: false },
        { id: 2, text: "Omar Ali joined Connectly — say hello!", time: Date.now() - 90000000, read: false }
      ]);
    }
  }

  /* ---------- identity chips in the UI ---------- */
  ["me-avatar", "me-avatar-lg", "composer-avatar", "rail-avatar"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.textContent = initials(fullName(user));
  });
  document.getElementById("me-name").textContent = fullName(user);
  document.getElementById("rail-name").textContent = fullName(user);

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("theme-btn");
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    auth.write(THEME_KEY, t);
  }
  applyTheme(auth.read(THEME_KEY, "light"));
  themeBtn.addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- dropdowns ---------- */
  function closeDropdowns() {
    document.getElementById("notif-panel").hidden = true;
    document.getElementById("profile-panel").hidden = true;
    document.getElementById("notif-btn").setAttribute("aria-expanded", "false");
    document.getElementById("profile-btn").setAttribute("aria-expanded", "false");
  }
  function toggleDropdown(panelId, btnId) {
    var panel = document.getElementById(panelId);
    var open = panel.hidden;
    closeDropdowns();
    panel.hidden = !open;
    document.getElementById(btnId).setAttribute("aria-expanded", String(open));
  }
  document.getElementById("notif-btn").addEventListener("click", function (e) {
    e.stopPropagation(); renderNotifs(); toggleDropdown("notif-panel", "notif-btn");
  });
  document.getElementById("profile-btn").addEventListener("click", function (e) {
    e.stopPropagation(); toggleDropdown("profile-panel", "profile-btn");
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".menu-anchor")) closeDropdowns();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDropdowns(); closeStory(); }
  });

  function renderNotifs() {
    var list = notifs();
    var unread = list.filter(function (n) { return !n.read; }).length;
    var badge = document.getElementById("notif-badge");
    badge.hidden = unread === 0;
    badge.textContent = unread;
    var ul = document.getElementById("notif-list");
    ul.innerHTML = "";
    list.sort(function (a, b) { return b.time - a.time; }).forEach(function (n) {
      var li = document.createElement("li");
      li.className = "notif-item" + (n.read ? "" : " unread");
      li.textContent = n.text + " · " + timeAgo(n.time);
      li.addEventListener("click", function () {
        n.read = true;
        auth.write(NOTIFS_KEY, list);
        renderNotifs();
      });
      ul.appendChild(li);
    });
  }

  document.getElementById("logout-btn").addEventListener("click", function () {
    localStorage.removeItem("connectly_session");
    window.location.href = "index.html";
  });

  /* ---------- stories ---------- */
  function renderStories() {
    var track = document.getElementById("story-list");
    track.innerHTML = "";
    stories().forEach(function (s) {
      var b = document.createElement("button");
      b.className = "story";
      b.innerHTML =
        '<span class="story-ring" aria-hidden="true">' + esc(initials(s.author)) + "</span>" +
        "<span>" + esc(s.author.split(" ")[0]) + "</span>";
      b.addEventListener("click", function () { openStory(s); });
      track.appendChild(b);
    });
  }
  function openStory(s) {
    document.getElementById("story-text").textContent = s.text;
    document.getElementById("story-author").textContent = s.author + " · " + "Story";
    document.getElementById("story-viewer").hidden = false;
  }
  function closeStory() {
    document.getElementById("story-viewer").hidden = true;
  }
  document.getElementById("story-close").addEventListener("click", closeStory);
  document.getElementById("story-viewer").addEventListener("click", function (e) {
    if (e.target === this) closeStory();
  });
  document.getElementById("story-create").addEventListener("click", function () {
    var text = prompt("Write your story (demo):");
    if (!text || !text.trim()) return;
    var list = stories();
    list.unshift({ id: Date.now(), author: fullName(user), text: text.trim() });
    auth.write(STORIES_KEY, list);
    renderStories();
  });

  /* ---------- composer ---------- */
  postText.addEventListener("input", function () {
    charCount.textContent = postText.value.length + " / 500";
  });
  postBtn.addEventListener("click", function () {
    var text = postText.value.trim();
    if (!text) { postText.focus(); return; }
    var all = posts();
    all.push({
      id: Date.now(),
      author: fullName(user),
      text: text,
      time: Date.now(),
      likes: 0,
      likedBy: [],
      comments: []
    });
    savePosts(all);
    postText.value = "";
    charCount.textContent = "0 / 500";
    render();
  });

  /* ---------- filter chips ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (chip) {
    chip.addEventListener("click", function () {
      document.querySelector(".chip.active").classList.remove("active");
      chip.classList.add("active");
      filter = chip.getAttribute("data-filter");
      render();
    });
  });

  /* ---------- feed render ---------- */
  function visiblePosts() {
    var list = posts().slice().sort(function (a, b) { return b.time - a.time; });
    if (filter === "mine") return list.filter(function (p) { return p.author === fullName(user); });
    if (filter === "liked") return list.filter(function (p) { return (p.likedBy || []).indexOf(fullName(user)) !== -1; });
    return list;
  }

  function render() {
    var items = visiblePosts();
    listEl.innerHTML = "";
    emptyEl.hidden = items.length > 0;
    emptyEl.textContent =
      filter === "mine" ? "You haven't posted yet — share something above!" :
      filter === "liked" ? "You haven't liked any posts yet." :
      "Your feed is quiet. Write the first post above!";

    items.forEach(function (p) {
      var me = fullName(user);
      var own = p.author === me;
      var liked = (p.likedBy || []).indexOf(me) !== -1;
      var comments = p.comments || [];

      var card = document.createElement("article");
      card.className = "card post";
      card.innerHTML =
        '<div class="post-head">' +
          '<div class="avatar" aria-hidden="true">' + esc(initials(p.author)) + "</div>" +
          '<div><div class="post-author">' + esc(p.author) + "</div>" +
          '<div class="post-time">' + timeAgo(p.time) + "</div></div>" +
          (own ? '<button class="delete-post" data-id="' + p.id + '" aria-label="Delete post">🗑 Delete</button>' : "") +
        "</div>" +
        '<p class="post-text">' + esc(p.text) + "</p>" +
        '<div class="post-stats">' +
          '<span>👍❤️ ' + p.likes + "</span>" +
          '<span>' + comments.length + " comments</span>" +
        "</div>" +
        '<div class="post-actions">' +
          '<button class="action-btn' + (liked ? " liked" : "") + '" data-act="like" data-id="' + p.id + '">' +
            '<span aria-hidden="true">👍</span> ' + (liked ? "Liked" : "Like") + "</button>" +
          '<button class="action-btn" data-act="comment" data-id="' + p.id + '"><span aria-hidden="true">💬</span> Comment</button>' +
          '<button class="action-btn" data-act="share" data-id="' + p.id + '"><span aria-hidden="true">↗</span> Share</button>' +
        "</div>" +
        '<div class="comments' + (openCommentId === p.id ? "" : " hidden") + '" id="comments-' + p.id + '">' +
          '<ul class="comment-list">' +
            comments.map(function (c) {
              return '<li class="comment"><span class="avatar avatar-sm" aria-hidden="true">' + esc(initials(c.author)) + "</span>" +
                '<div><strong>' + esc(c.author) + "</strong><p>" + esc(c.text) + "</p>" +
                '<span class="hint">' + timeAgo(c.time) + "</span></div>" +
                (c.author === me ? '<button class="del-comment" data-pid="' + p.id + '" data-cid="' + c.id + '" aria-label="Delete comment">✕</button>' : "") +
                "</li>";
            }).join("") +
          "</ul>" +
          '<div class="comment-form">' +
            '<label class="sr-only" for="cinput-' + p.id + '">Write a comment</label>' +
            '<input type="text" id="cinput-' + p.id + '" placeholder="Write a comment…" />' +
            '<button class="btn btn-primary btn-sm" data-send="' + p.id + '">Send</button>' +
          "</div>" +
        "</div>";
      listEl.appendChild(card);
    });
    wirePostEvents();
  }

  function wirePostEvents() {
    Array.prototype.forEach.call(listEl.querySelectorAll(".action-btn"), function (btn) {
      btn.addEventListener("click", function () {
        var id = Number(btn.getAttribute("data-id"));
        var act = btn.getAttribute("data-act");
        var all = posts();
        var post = null;
        for (var i = 0; i < all.length; i++) { if (all[i].id === id) { post = all[i]; break; } }
        if (!post) return;
        var me = fullName(user);

        if (act === "like") {
          post.likedBy = post.likedBy || [];
          var idx = post.likedBy.indexOf(me);
          if (idx === -1) { post.likedBy.push(me); post.likes++; }
          else { post.likedBy.splice(idx, 1); post.likes = Math.max(0, post.likes - 1); }
        } else if (act === "comment") {
          openCommentId = openCommentId === id ? null : id;
        } else if (act === "share") {
          if (navigator.share) {
            navigator.share({ title: "Connectly", text: post.text }).catch(function () {});
          } else {
            alert("Shared to your timeline (demo): “" + post.text.slice(0, 60) + "…”");
          }
        }
        savePosts(all);
        render();
      });
    });

    Array.prototype.forEach.call(listEl.querySelectorAll("[data-send]"), function (btn) {
      btn.addEventListener("click", function () { sendComment(Number(btn.getAttribute("data-send"))); });
    });
    Array.prototype.forEach.call(listEl.querySelectorAll(".comment-form input"), function (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") sendComment(Number(input.id.replace("cinput-", "")));
      });
    });

    Array.prototype.forEach.call(listEl.querySelectorAll(".del-comment"), function (btn) {
      btn.addEventListener("click", function () {
        var pid = Number(btn.getAttribute("data-pid"));
        var cid = Number(btn.getAttribute("data-cid"));
        var all = posts();
        all.forEach(function (p) {
          if (p.id === pid) p.comments = p.comments.filter(function (c) { return c.id !== cid; });
        });
        savePosts(all);
        render();
      });
    });

    Array.prototype.forEach.call(listEl.querySelectorAll(".delete-post"), function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm("Delete this post? This cannot be undone.")) return;
        var id = Number(btn.getAttribute("data-id"));
        savePosts(posts().filter(function (p) { return p.id !== id; }));
        render();
      });
    });
  }

  function sendComment(pid) {
    var input = document.getElementById("cinput-" + pid);
    var text = input.value.trim();
    if (!text) return;
    var all = posts();
    all.forEach(function (p) {
      if (p.id === pid) {
        p.comments = p.comments || [];
        p.comments.push({ id: Date.now(), author: fullName(user), text: text, time: Date.now() });
      }
    });
    savePosts(all);
    openCommentId = pid;
    render();
  }

  /* ---------- right rail contacts (demo) ---------- */
  (function renderContacts() {
    var ul = document.getElementById("contact-list");
    ["Aisha Khan", "Omar Ali", "Sara Ahmed", "Bilal Raza", "Hina Tariq"].forEach(function (name, i) {
      var li = document.createElement("li");
      li.className = "contact";
      li.innerHTML = '<span class="avatar avatar-sm' + (i < 2 ? " online" : "") + '" aria-hidden="true">' + esc(initials(name)) + "</span>" + esc(name);
      ul.appendChild(li);
    });
  })();

  /* ---------- search (demo filter of feed) ---------- */
  document.getElementById("topbar-search").addEventListener("input", function (e) {
    var q = e.target.value.trim().toLowerCase();
    Array.prototype.forEach.call(listEl.querySelectorAll(".post"), function (card, i) {
      var items = visiblePosts();
      var match = !q || (items[i] && items[i].text.toLowerCase().indexOf(q) !== -1);
      card.style.display = match ? "" : "none";
    });
  });

  seedExtra();
  renderStories();
  renderNotifs();
  render();
})();