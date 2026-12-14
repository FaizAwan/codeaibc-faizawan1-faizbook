/* Connectly — auth + demo data (localStorage only; browser-only demo) */
(function () {
  "use strict";

  var USERS_KEY = "connectly_users";
  var SESSION_KEY = "connectly_session";
  var POSTS_KEY = "connectly_posts";

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable — demo data won't persist */
    }
  }

  function users() { return read(USERS_KEY, []); }

  /* Very light demo hash — NOT real security; this is a browser-only demo. */
  function demoHash(str) {
    var h = 5381, i;
    for (i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    }
    return "h" + Math.abs(h).toString(36);
  }

  function seedDemo() {
    if (users().length > 0) return;
    write(USERS_KEY, [
      { first: "Demo", last: "User", email: "demo@connectly.test", hash: demoHash("password123"), dob: "2000-01-01", gender: "Female" }
    ]);
    write(POSTS_KEY, [
      { id: 1, author: "Demo User", text: "Welcome to Connectly! This is a demo post — log in with demo@connectly.test / password123 and say hello.", time: Date.now() - 3600000, likes: 2 }
    ]);
  }

  function currentUser() {
    var email = read(SESSION_KEY, null);
    if (!email) return null;
    var list = users();
    for (var i = 0; i < list.length; i++) {
      if (list[i].email === email) return list[i];
    }
    return null;
  }

  function showError(el, message) {
    el.textContent = message;
    el.hidden = false;
  }

  /* ---------- Login page ---------- */
  var loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var errEl = document.getElementById("login-error");
      errEl.hidden = true;
      var email = document.getElementById("login-email").value.trim().toLowerCase();
      var pass = document.getElementById("login-pass").value;
      if (!email || !pass) {
        showError(errEl, "Please enter both your email/mobile number and password.");
        return;
      }
      var list = users();
      var found = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].email === email) { found = list[i]; break; }
      }
      if (!found || found.hash !== demoHash(pass)) {
        showError(errEl, "The details you entered are incorrect. Try demo@connectly.test / password123.");
        return;
      }
      write(SESSION_KEY, found.email);
      window.location.href = "feed.html";
    });

    var forgot = document.getElementById("forgot-link");
    forgot.addEventListener("click", function (e) {
      e.preventDefault();
      alert("This is a demo — password recovery is not available. Use demo@connectly.test / password123.");
    });
  }

  /* ---------- Signup page ---------- */
  var signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var errEl = document.getElementById("signup-error");
      errEl.hidden = true;

      var first = document.getElementById("su-first").value.trim();
      var last = document.getElementById("su-last").value.trim();
      var email = document.getElementById("su-email").value.trim().toLowerCase();
      var pass = document.getElementById("su-pass").value;
      var dob = document.getElementById("su-dob").value;
      var genderEl = signupForm.querySelector('input[name="gender"]:checked');

      if (!first || !last || !email || !pass || !dob || !genderEl) {
        showError(errEl, "Please fill in every field to continue.");
        return;
      }
      if (pass.length < 6) {
        showError(errEl, "Your password must be at least 6 characters.");
        return;
      }
      var list = users();
      for (var i = 0; i < list.length; i++) {
        if (list[i].email === email) {
          showError(errEl, "An account with this email already exists. Log in instead.");
          return;
        }
      }
      list.push({ first: first, last: last, email: email, hash: demoHash(pass), dob: dob, gender: genderEl.value });
      write(USERS_KEY, list);
      write(SESSION_KEY, email);
      window.location.href = "feed.html";
    });
  }

  /* ---------- Feed page guard ---------- */
  var logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    var user = currentUser();
    if (!user) {
      window.location.href = "index.html";
      return;
    }
    document.getElementById("welcome").textContent =
      "Logged in as " + user.first + " " + user.last;
    logoutBtn.addEventListener("click", function () {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "index.html";
    });
  }

  seedDemo();
  window.ConnectlyAuth = { users: users, currentUser: currentUser, write: write, read: read, POSTS_KEY: POSTS_KEY };
})();