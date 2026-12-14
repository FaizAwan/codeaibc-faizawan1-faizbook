/* Connectly — feed rendering and posting (localStorage demo) */
(function () {
  "use strict";

  var auth = window.ConnectlyAuth;
  var listEl = document.getElementById("feed-list");
  var emptyEl = document.getElementById("feed-empty");
  var postText = document.getElementById("post-text");
  var postBtn = document.getElementById("post-btn");
  var charCount = document.getElementById("char-count");
  var user = auth.currentUser();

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

  function posts() {
    return auth.read(auth.POSTS_KEY, []);
  }

  function render() {
    var items = posts().slice().sort(function (a, b) { return b.time - a.time; });
    listEl.innerHTML = "";
    emptyEl.hidden = items.length > 0;
    items.forEach(function (p) {
      var card = document.createElement("article");
      card.className = "card post";
      var initials = p.author.split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
      var own = user && p.author === (user.first + " " + user.last);
      card.innerHTML =
        '<div class="post-head">' +
          '<div class="avatar" aria-hidden="true">' + esc(initials) + "</div>" +
          '<div><div class="post-author">' + esc(p.author) + '</div>' +
          '<div class="post-time">' + timeAgo(p.time) + "</div></div>" +
          (own ? '<button class="delete-post" data-id="' + p.id + '">Delete</button>' : "") +
        "</div>" +
        '<p class="post-text">' + esc(p.text) + "</p>" +
        '<p class="post-meta">' + p.likes + " likes</p>";
      listEl.appendChild(card);
    });

    var dels = listEl.querySelectorAll(".delete-post");
    Array.prototype.forEach.call(dels, function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm("Delete this post?")) return;
        var id = Number(btn.getAttribute("data-id"));
        auth.write(auth.POSTS_KEY, posts().filter(function (p) { return p.id !== id; }));
        render();
      });
    });
  }

  postText.addEventListener("input", function () {
    charCount.textContent = postText.value.length + " / 500";
  });

  postBtn.addEventListener("click", function () {
    var text = postText.value.trim();
    if (!text) {
      postText.focus();
      return;
    }
    var all = posts();
    all.push({
      id: Date.now(),
      author: user.first + " " + user.last,
      text: text,
      time: Date.now(),
      likes: 0
    });
    auth.write(auth.POSTS_KEY, all);
    postText.value = "";
    charCount.textContent = "0 / 500";
    render();
  });

  render();
})();