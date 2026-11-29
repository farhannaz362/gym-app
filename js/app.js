/* GymApp — router, theme, QR, toasts, sheets. No backend; everything is a mock. */
(function () {
  var C = window.CONFIG, DB = window.DB, Mock = window.Mock;
  var qrTimer = null, countdownTimer = null, qrToken = "", qrSecondsLeft = C.QR_REFRESH_SECONDS;

  /* ---------- theme ---------- */
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", Mock.theme);
    try { localStorage.setItem("gymapp-theme", Mock.theme); } catch (e) {}
    var t = document.querySelectorAll("[data-theme-label]");
    t.forEach(function (el) { el.textContent = Mock.theme === "dark" ? "Dark mode: on" : "Dark mode: off"; });
  }
  try { var saved = localStorage.getItem("gymapp-theme"); if (saved) Mock.theme = saved; }
  catch (e) {}
  if (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) Mock.theme = "dark";

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function money(n) { return C.CURRENCY + " " + Number(n).toLocaleString("en-PK"); }
  function avatar(name, cls) {
    var parts = String(name).split(" ");
    var init = (parts[0] ? parts[0][0] : "?") + (parts[1] ? parts[1][0] : "");
    return '<div class="avatar ' + (cls || "") + '">' + esc(init) + "</div>";
  }
  function statusBadge(status) {
    var map = {
      active: ["b-green", "Active"], expiring: ["b-amber", "Expiring"],
      in_grace: ["b-amber", "In grace"], expired: ["b-red", "Expired"],
      frozen: ["b-blue", "Frozen"], cancelled: ["b-grey", "Cancelled"],
      paid: ["b-green", "Paid"], pending: ["b-amber", "Pending"],
      failed: ["b-red", "Failed"], refunded: ["b-grey", "Refunded"],
      open: ["b-red", "Open"], in_progress: ["b-amber", "In progress"],
      resolved: ["b-green", "Resolved"], closed: ["b-grey", "Closed"],
      available: ["b-green", "Available"], needs_service: ["b-amber", "Needs service"],
      out_of_service: ["b-red", "Out of service"], retired: ["b-grey", "Retired"]
    };
    var m = map[status] || ["b-grey", status];
    return '<span class="badge ' + m[0] + '">' + m[1] + "</span>";
  }
  function ringHTML(value, max, color, center) {
    var pct = Math.max(0, Math.min(1, value / max));
    var r = 32, circ = 2 * Math.PI * r;
    return '<div class="ring"><svg width="76" height="76" viewBox="0 0 76 76">' +
      '<circle cx="38" cy="38" r="' + r + '" fill="none" stroke="var(--surface-2)" stroke-width="8"/>' +
      '<circle cx="38" cy="38" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + (circ * pct).toFixed(1) + " " + circ.toFixed(1) + '"/>' +
      '</svg><div class="ring-num">' + center + "</div></div>";
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  function sheet(html) {
    document.getElementById("overlay").innerHTML =
      '<div class="sheet-backdrop" onclick="if(event.target===this)App.closeOverlay()"><div class="sheet"><div class="grab"></div>' + html + "</div></div>";
  }
  function modal(html) {
    document.getElementById("overlay").innerHTML =
      '<div class="modal-backdrop" onclick="if(event.target===this)App.closeOverlay()"><div class="modal">' + html + "</div></div>";
  }
  function closeOverlay() { document.getElementById("overlay").innerHTML = ""; }
  function go(hash) { location.hash = hash; window.scrollTo(0, 0); }

  /* ---------- QR (mock visual code — deterministic pattern from the token) ---------- */
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function newToken() { return "GQ-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Date.now().toString(36).toUpperCase(); }
  function drawQR(canvas, token) {
    if (!canvas) return;
    var N = 25, ctx = canvas.getContext("2d"), size = canvas.width, cell = size / N;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#111";
    var seed = hashStr(token), rand = function () { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
    function finder(x, y) {
      ctx.fillRect(x * cell, y * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = "#fff"; ctx.fillRect((x + 1) * cell, (y + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = "#111"; ctx.fillRect((x + 2) * cell, (y + 2) * cell, 3 * cell, 3 * cell);
    }
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var inFinder = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
      if (!inFinder && rand() > 0.52) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  }
  function startQr() {
    stopQr();
    qrToken = newToken(); qrSecondsLeft = C.QR_REFRESH_SECONDS;
    var cv = document.getElementById("qrCanvas");
    if (cv) drawQR(cv, qrToken);
    var tok = document.getElementById("qrToken");
    if (tok) tok.textContent = "Code " + qrToken;
    countdownTimer = setInterval(function () {
      qrSecondsLeft--;
      if (qrSecondsLeft <= 0) {
        qrToken = newToken(); qrSecondsLeft = C.QR_REFRESH_SECONDS;
        var c2 = document.getElementById("qrCanvas");
        if (c2) drawQR(c2, qrToken);
        var t2 = document.getElementById("qrToken");
        if (t2) t2.textContent = "Code " + qrToken;
      }
      var cd = document.getElementById("qrCountdown");
      if (cd) cd.innerHTML = "Refreshes in <b>" + qrSecondsLeft + "s</b> — tap the code to refresh now";
    }, 1000);
  }
  function stopQr() { if (countdownTimer) clearInterval(countdownTimer); countdownTimer = null; }
  function refreshQr() {
    qrToken = newToken(); qrSecondsLeft = C.QR_REFRESH_SECONDS;
    var cv = document.getElementById("qrCanvas");
    if (cv) drawQR(cv, qrToken);
    var tok = document.getElementById("qrToken");
    if (tok) tok.textContent = "Code " + qrToken;
    toast("New code generated");
  }

  /* ---------- member shell ---------- */
  var MEMBER_TABS = [
    ["#/home", "Home", "⌂"], ["#/workouts", "Workouts", "🏋"],
    ["#/pass", "Pass", "▦"], ["#/meals", "Meals", "🍽"], ["#/profile", "Profile", "👤"]
  ];
  function memberShell(inner, activeTab, hideTabs) {
    var tabs = "";
    if (!hideTabs) {
      tabs = '<nav class="tabbar">' + MEMBER_TABS.map(function (t) {
        return '<button class="' + (activeTab === t[0] ? "on" : "") + '" onclick="App.go(\'' + t[0] + '\')"><span class="ico">' + t[2] + '</span>' + t[1] + "</button>";
      }).join("") + "</nav>";
    }
    return '<div class="phone-wrap"><div class="phone">' +
      '<div class="statusbar"><span>9:41</span><span>' + C.GYM_NAME + '</span><span>▰▰▰</span></div>' +
      '<div class="screen">' + inner + "</div>" + tabs + "</div></div>";
  }

  /* ---------- landing ---------- */
  function landing() {
    return '<div class="landing"><div class="landing-hero">' +
      '<div class="app-mark">' + esc(C.APP_NAME.slice(0, 2).toUpperCase()) + "</div>" +
      "<h1>" + esc(C.APP_NAME) + "</h1>" +
      "<p>White-labelled gym app for gyms in Pakistan — QR attendance, memberships, payments, workouts, meals, and an owner dashboard. This is a <b>clickable mock</b> with demo data for " + esc(C.GYM_NAME) + ", " + esc(C.GYM_CITY) + ". No backend, no real payments.</p>" +
      "</div>" +
      '<div class="pick-grid">' +
      '<button class="pick-card" onclick="App.go(\'#/login\')"><div class="pick-ico">📱</div><h2>Member app</h2><p>Log in as Ahmed (Plan Gold) — Home, Pass with a fresh QR every 30 seconds, Workouts, Meals, Profile, renewals and issues.</p><span class="go">Open member app →</span></button>' +
      '<button class="pick-card" onclick="App.go(\'#/dash\')"><div class="pick-ico">🖥️</div><h2>Owner dashboard</h2><p>Run ' + esc(C.GYM_NAME) + ' — live Inside Now, scanner, members, payments, issues, equipment, drift reports and settings. Switch roles to see Front Desk and Trainer views.</p><span class="go">Open dashboard →</span></button>' +
      "</div>" +
      '<div class="mock-note">Demo tips — Member app: use any phone number, the OTP is <b>123456</b>. Dashboard: pick a member on the Scanner screen to simulate a scan. Dark mode lives in Profile → Settings and in the dashboard sidebar. The app name is a working title and lives in one place (<code>js/config.js</code>).</div>' +
      '<p class="footer-note">' + esc(C.APP_NAME) + " · demo for " + esc(C.GYM_NAME) + " · " + esc(C.TODAY) + " · All data on this site is fake.</p>" +
      "</div>";
  }

  /* ---------- dashboard shell ---------- */
  var DASH_LINKS = [
    ["#/dash", "Dashboard", "⌂"], ["#/dash/scanner", "Scanner", "▦"],
    ["#/dash/live", "Inside now", "●"], ["#/dash/members", "Members", "👥"],
    ["#/dash/payments", "Payments", "💳"], ["#/dash/renewals", "Renewals", "↻"],
    ["#/dash/issues", "Issues", "✉"], ["#/dash/equipment", "Equipment", "🏋"],
    ["#/dash/reports", "Reports", "📊"], ["#/dash/settings", "Settings", "⚙"]
  ];
  function dashShell(inner, active) {
    var openIssues = Mock.issues.filter(function (i) { return i.status === "open"; }).length;
    var links = DASH_LINKS.map(function (l) {
      var badge = (l[0] === "#/dash/issues" && openIssues) ? '<span class="cnt">' + openIssues + "</span>" : "";
      return '<button class="side-link ' + (active === l[0] ? "on" : "") + '" onclick="App.go(\'' + l[0] + '\')"><span>' + l[2] + "</span>" + l[1] + badge + "</button>";
    }).join("");
    var roles = ["owner", "manager", "frontdesk", "trainer"].map(function (r) {
      return '<option value="' + r + '"' + (Mock.role === r ? " selected" : "") + ">" + r[0].toUpperCase() + r.slice(1) + "</option>";
    }).join("");
    return '<div class="dash"><aside class="dash-side">' +
      '<div class="brand"><div class="mark">' + esc(C.APP_NAME.slice(0, 2).toUpperCase()) + '</div><div><b>' + esc(C.GYM_NAME) + '</b><span>' + esc(C.APP_NAME) + " · Owner dashboard</span></div></div>" +
      "<nav>" + links + "</nav>" +
      '<div class="mt24"><label class="small muted">View as role</label><select class="input mt8" onchange="App.setRole(this.value)">' + roles + "</select>" +
      '<p class="small muted mt8">Trainer sees assigned members read-only. Front Desk can scan, check in and take cash, but cannot change prices.</p>' +
      '<button class="btn btn-ghost btn-block mt12" onclick="App.toggleTheme()">🌓 Toggle dark mode</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/\')">← Back to member app</button></div>' +
      "</aside>" +
      '<main class="dash-main">' + inner + "</main></div>";
  }

  /* ---------- router ---------- */
  function render() {
    stopQr();
    var raw = location.hash.replace(/^#/, "") || "/";
    var parts = raw.split("/").filter(Boolean);
    var view = document.getElementById("view");
    var html = "";
    if (parts.length === 0) { view.innerHTML = landing(); }
    else if (parts[0] === "dash") {
      var D = window.DashViews || {};
      var r = parts[1] || "home", id = parts[2] ? decodeURIComponent(parts[2]) : null;
      var map = { home: "home", scanner: "scanner", live: "live", members: "members", member: "memberDetail", "add-member": "addMember", payments: "payments", payment: "paymentDetail", renewals: "renewals", issues: "issues", issue: "issueDetail", reports: "reports", equipment: "equipment", settings: "settings" };
      var fn = map[r] || "home";
      var active = "#/dash" + (r === "home" ? "" : "/" + r);
      var inner = D[fn] ? D[fn](id) : "<p>Screen not built yet.</p>";
      if (r === "equipment" && id && D.equipmentDetail) inner = D.equipmentDetail(id);
      if (r === "member" && id && D.memberDetail) inner = D.memberDetail(id);
      html = dashShell(inner, active);
      view.innerHTML = html;
      if (D.mount) D.mount(r, id);
    } else {
      var M = window.MemberViews || {};
      var route = parts[0], id = parts[1] ? decodeURIComponent(parts[1]) : null;
      var mmap = { login: "login", join: "join", home: "home", pass: "pass", workouts: "workouts", workout: "workout", meals: "meals", stats: "stats", profile: "profile", membership: "membership", pay: "pay", payments: "payments", attendance: "attendance", issues: "issues", equipment: "equipment", freeze: "freeze", notifications: "notifications", settings: "settings", celebrate: "celebrate" };
      var mfn = mmap[route] || "home";
      var inner = M[mfn] ? M[mfn](id) : "<p>Screen not built yet.</p>";
      if (route === "workout" && id && M.workout) inner = M.workout(id);
      if (route === "equipment" && id && M.equipmentDetail) inner = M.equipmentDetail(id);
      var hideTabs = (route === "login" || route === "join" || route === "celebrate");
      var activeTab = "#/" + (route === "workout" ? "workouts" : route);
      html = memberShell(inner, activeTab, hideTabs);
      view.innerHTML = html;
      if (M.mount) M.mount(route, id);
    }
    applyTheme();
    window.scrollTo(0, 0);
  }

  /* ---------- shared actions used by the views ---------- */
  function setRole(role) { Mock.role = role; toast("Viewing as " + role[0].toUpperCase() + role.slice(1)); render(); }
  function toggleTheme() { Mock.theme = Mock.theme === "dark" ? "light" : "dark"; applyTheme(); }
  function toggleLang() { toast("Urdu toggle is a mock — English is shown in this demo"); }

  function sendOtp() {
    var phone = (document.getElementById("loginPhone") || {}).value || "0300-1234567";
    if (phone.replace(/\D/g, "").length < 10) { toast("Enter a valid phone number"); return; }
    document.getElementById("otpStep").style.display = "block";
    document.getElementById("sendOtpBtn").style.display = "none";
    toast("OTP sent to " + phone + " (demo code: 123456)");
  }
  function verifyOtp() {
    var code = Array.from(document.querySelectorAll(".otp-row input")).map(function (i) { return i.value; }).join("");
    if (code === "123456" || code === "") {
      Mock.loggedInMember = true; toast("Welcome back, Ahmed"); go("#/home");
    } else toast("Wrong OTP — try again (demo code: 123456)");
  }
  function loginPassword() {
    sheet("<h3>Login with password</h3><p class='muted mb12'>Use your password instead of an OTP.</p>" +
      '<div class="field"><label>Password</label><input class="input" type="password" id="pwField" placeholder="Your password"></div>' +
      '<button class="btn btn-primary btn-block" onclick="App.passwordLoginGo()">Login</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }
  function passwordLoginGo() {
    var pw = (document.getElementById("pwField") || {}).value || "";
    if (!pw) { toast("Enter your password"); return; }
    closeOverlay(); Mock.loggedInMember = true; toast("Welcome back, Ahmed"); go("#/home");
  }
  function joinSubmit() {
    var code = (document.getElementById("inviteCode") || {}).value || "";
    if (code.trim().toUpperCase() !== "GYM-313") { toast("Invalid code — check with Front Desk (demo code: GYM-313)"); return; }
    Mock.loggedInMember = true; toast("Welcome to " + C.GYM_NAME + "!"); go("#/home");
  }

  function renew(method) {
    var plan = DB.hero.plan, price = DB.hero.planPrice;
    if (method === "cash") {
      sheet("<h3>Pay cash at the gym</h3><p class='muted'>Show this at Front Desk. They mark it paid and you get a receipt in the app.</p>" +
        '<div class="kv"><span class="k">Plan</span><span class="v">' + esc(plan) + '</span></div>' +
        '<div class="kv"><span class="k">Amount</span><span class="v">' + money(price) + '</span></div>' +
        '<div class="kv"><span class="k">Reference</span><span class="v">CASH-313-0042</span></div>' +
        '<button class="btn btn-primary btn-block mt12" onclick="App.closeOverlay();App.toast(\'Cash payment noted — pay at Front Desk\')">Done</button>');
      return;
    }
    sheet("<h3>Pay with " + (method === "jazzcash" ? "JazzCash" : "Easypaisa") + "</h3>" +
      '<p class="muted">Send ' + money(price) + " to the gym's " + (method === "jazzcash" ? "JazzCash" : "Easypaisa") + " number <b>0321-5550134</b>, then enter the TRX ID.</p>" +
      '<div class="field"><label>TRX ID</label><input class="input" id="trxField" placeholder="e.g. JC-88412093"></div>' +
      '<button class="btn btn-primary btn-block" onclick="App.submitTrx(\'' + method + "')\">Submit payment</button>" +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }
  function submitTrx(method) {
    var trx = (document.getElementById("trxField") || {}).value || "";
    if (trx.trim().length < 6) { toast("Enter the TRX ID from your wallet"); return; }
    closeOverlay();
    Mock.payments.unshift({ id: "GYM-20261129-0143", member: "Ahmed", amount: DB.hero.planPrice, method: method === "jazzcash" ? "JazzCash" : "Easypaisa", trx: trx.trim().toUpperCase(), status: "pending", date: "29 Nov 2026, just now", by: "Member (in-app)" });
    toast("Payment submitted — Front Desk will approve it");
    go("#/payments");
  }
  function requestFreeze() {
    var from = (document.getElementById("freezeFrom") || {}).value || "";
    var to = (document.getElementById("freezeTo") || {}).value || "";
    var reason = (document.getElementById("freezeReason") || {}).value || "";
    if (!from || !to) { toast("Pick the freeze dates"); return; }
    Mock.issues.unshift({ id: "T-1043", member: "Ahmed", category: "Membership", title: "Freeze request " + from + " → " + to, desc: reason || "Freeze requested from the app.", status: "open", age: "just now", priority: "Normal", via: "In-app", replies: [] });
    toast("Freeze request sent — the Manager will approve it");
    go("#/issues");
  }
  function submitIssue() {
    var cat = (document.getElementById("issueCat") || {}).value || "General";
    var desc = (document.getElementById("issueDesc") || {}).value || "";
    if (desc.trim().length < 5) { toast("Describe the issue first"); return; }
    Mock.issues.unshift({ id: "T-1044", member: "Ahmed", category: cat, title: desc.trim().slice(0, 48), desc: desc.trim(), status: "open", age: "just now", priority: "Normal", via: "In-app", replies: [] });
    toast("Issue submitted — the gym replies within 24 hours");
    go("#/issues");
  }
  function checkInDemo() {
    if (Mock.heroCheckedIn) { toast("Already checked in today at 07:02 — second check-in opens after 4 hours"); return; }
    Mock.heroCheckedIn = true; Mock.heroStreak += 1;
    Mock.insideNow.unshift({ name: "Ahmed", time: "now", plan: "Plan Gold" });
    toast("Checked in! Streak is now " + Mock.heroStreak + " days");
    render();
  }
  function loadStarter(id) {
    var p = DB.starterPlans.find(function (x) { return x.id === id; });
    toast((p ? p.name + " " + p.days : "Starter plan") + " loaded — see Workouts");
    go("#/workouts");
  }
  function exportPdf() { toast("PDF export is a mock — the report would download here"); }
  function callMember(phone) { toast("Calling " + phone + " (mock)"); }
  function whatsappMember(name) { toast("WhatsApp message to " + name + " (mock) — auto-ticket created"); }

  window.App = {
    go: go, toast: toast, sheet: sheet, modal: modal, closeOverlay: closeOverlay,
    toggleTheme: toggleTheme, toggleLang: toggleLang, setRole: setRole,
    esc: esc, money: money, avatar: avatar, statusBadge: statusBadge, ringHTML: ringHTML,
    startQr: startQr, stopQr: stopQr, refreshQr: refreshQr, drawQR: drawQR,
    sendOtp: sendOtp, verifyOtp: verifyOtp, loginPassword: loginPassword, passwordLoginGo: passwordLoginGo, joinSubmit: joinSubmit,
    renew: renew, submitTrx: submitTrx, requestFreeze: requestFreeze, submitIssue: submitIssue,
    checkInDemo: checkInDemo, loadStarter: loadStarter, exportPdf: exportPdf,
    callMember: callMember, whatsappMember: whatsappMember, render: render
  };

  window.addEventListener("hashchange", render);
  render();
})();
