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
      '<circle cx="38" cy="38" r="' + r + '" fill="none" style="stroke:var(--ring-track)" stroke-width="8"/>' +
      '<circle cx="38" cy="38" r="' + r + '" fill="none" style="stroke:' + color + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + (circ * pct).toFixed(1) + " " + circ.toFixed(1) + '"/>' +
      '</svg><div class="ring-num">' + center + "</div></div>";
  }

  /* ---------- SF Symbols-style line icons (inline SVG, no emoji) ----------
     Each icon has an outline (stroke) form; some have a filled form used for
     the active tab. Icons without a filled form render bolder when active. */
  var ICONS = {
    home: { o: '<path d="M4 11.3 12 4l8 7.3"/><path d="M6.5 10v10a1 1 0 0 0 1 1h4v-6h1v6h4a1 1 0 0 0 1-1V10"/>',
            f: '<path d="M12 3.3 3.4 10.8v9.7A1.5 1.5 0 0 0 4.9 22h4.6v-6.2h5v6.2h4.6a1.5 1.5 0 0 0 1.5-1.5v-9.7L12 3.3z"/>' },
    dumbbell: { o: '<path d="M7 7.5v9M4 10v4M17 7.5v9M20 10v4M7 12h10"/>', f: null },
    qr: { o: '<path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7z"/><path d="M13.5 13.5h3v3h-3zM20.5 13.5v3h-3M17 20.5h3.5"/>',
          f: '<path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h3v3h-3zM20.5 13.5h3v3h-3zM17 20.5h3.5v-3"/>' },
    meals: { o: '<path d="M6 3v5a2 2 0 0 0 4 0V3M8 3v7M8 10v11M17 3v18M17 3c2.8 1.8 2.8 5.2 0 7"/>', f: null },
    person: { o: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c.9-3.8 3.7-5.5 7-5.5s6.1 1.7 7 5.5"/>',
              f: '<circle cx="12" cy="7.8" r="3.8"/><path d="M12 14.6c-3.9 0-6.9 2-7.7 6.4h15.4c-.8-4.4-3.8-6.4-7.7-6.4z"/>' },
    scan: { o: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>', f: null },
    members: { o: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 20c.7-3.2 2.9-4.8 5.5-4.8 1.2 0 2.3.3 3.2 1"/><circle cx="16.5" cy="9.5" r="2.6"/><path d="M15.5 15.4c2.6.2 4.4 1.7 5 4.6"/>', f: null },
    payments: { o: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10.5h18"/>', f: null },
    more: { o: '<circle cx="5.5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.5" fill="currentColor" stroke="none"/>', f: null },
    bell: { o: '<path d="M12 4a5.2 5.2 0 0 0-5.2 5.2c0 3.8-1.4 5.3-2 6h14.4c-.6-.7-2-2.2-2-6A5.2 5.2 0 0 0 12 4z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>', f: null },
    play: { o: '<path d="M8 5.8v12.4c0 .9 1 1.5 1.8 1L19 13a1.2 1.2 0 0 0 0-2L9.8 4.9c-.8-.5-1.8 0-1.8.9z"/>',
            f: '<path d="M8 5.8v12.4c0 .9 1 1.5 1.8 1L19 13a1.2 1.2 0 0 0 0-2L9.8 4.9c-.8-.5-1.8 0-1.8.9z"/>' },
    flame: { o: '<path d="M12 3.2s5.2 4.6 5.2 9.3a5.2 5.2 0 0 1-10.4 0c0-1.9.9-3.4 1.9-4.7.4 1.4 1.2 2.2 2.1 2.4-.4-2.4.1-5.2 1.2-7z"/>',
             f: '<path d="M12 3.2s5.2 4.6 5.2 9.3a5.2 5.2 0 0 1-10.4 0c0-1.9.9-3.4 1.9-4.7.4 1.4 1.2 2.2 2.1 2.4-.4-2.4.1-5.2 1.2-7z"/>' },
    search: { o: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', f: null },
    camera: { o: '<path d="M3.5 8h3l1.8-2.5h7.4L17.5 8h3A1.5 1.5 0 0 1 22 9.5v8A1.5 1.5 0 0 1 20.5 19h-17A1.5 1.5 0 0 1 2 17.5v-8A1.5 1.5 0 0 1 3.5 8z"/><circle cx="12" cy="13" r="3.4"/>', f: null },
    clock: { o: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.5 2"/>', f: null },
    checkCircle: { o: '<circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.4l2.5 2.5 4.7-5.2"/>', f: null },
    xCircle: { o: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>', f: null },
    alert: { o: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V13"/><path d="M12 16.6h.01"/>', f: null }
  };
  function icon(name, filled) {
    var ic = ICONS[name];
    if (!ic) return "";
    if (filled && ic.f) {
      return '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">' + ic.f + "</svg>";
    }
    var w = (filled && !ic.f) ? "2.3" : "1.7";
    return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic.o + "</svg>";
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

  /* ---------- phone chrome: status bar, tab bar, toast + overlay ---------- */
  function statusbarHTML() {
    return '<div class="statusbar"><span>9:41</span><span class="sb-icons">' +
      '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden="true"><rect x="0" y="7" width="3" height="4" rx="0.5"/><rect x="4.5" y="5" width="3" height="6" rx="0.5"/><rect x="9" y="2.5" width="3" height="8.5" rx="0.5"/><rect x="13.5" y="0" width="3" height="11" rx="0.5"/></svg>' +
      '<svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M1.5 4.2a10 10 0 0 1 13 0M3.8 6.8a6.5 6.5 0 0 1 8.4 0"/><circle cx="8" cy="9.3" r="1.1" fill="currentColor" stroke="none"/></svg>' +
      '<svg width="25" height="12" viewBox="0 0 25 12" fill="none" aria-hidden="true"><rect x="0.5" y="0.5" width="21" height="11" rx="3.5" stroke="currentColor" opacity="0.4"/><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor"/><path d="M23.5 4v4a2.2 2.2 0 0 0 0-4z" fill="currentColor" opacity="0.4"/></svg>' +
      "</span></div>";
  }
  function overlayHTML() {
    return '<div id="toast" role="status"></div><div id="overlay"></div>';
  }
  function tabbarHTML(tabs, active) {
    var row = tabs.map(function (t) {
      var on = active === t[0];
      var badge = t[3] ? '<span class="cnt">' + t[3] + "</span>" : "";
      return '<button class="' + (on ? "on" : "") + '" onclick="App.go(\'' + t[0] + '\')"><span class="tab-ico">' + icon(t[2], on) + "</span>" + t[1] + badge + "</button>";
    }).join("");
    return '<nav class="tabbar"><div class="tab-row">' + row + '</div><div class="home-indicator"></div></nav>';
  }

  /* ---------- member shell ---------- */
  var MEMBER_TABS = [
    ["#/home", "Home", "home"], ["#/workouts", "Workouts", "dumbbell"],
    ["#/pass", "Pass", "qr"], ["#/meals", "Meals", "meals"], ["#/profile", "Profile", "person"]
  ];
  function memberShell(inner, activeTab, hideTabs) {
    var tabs = hideTabs ? "" : tabbarHTML(MEMBER_TABS, activeTab);
    return '<div class="phone-wrap"><div class="phone">' +
      statusbarHTML() +
      '<div class="screen">' + inner + "</div>" + tabs + overlayHTML() + "</div></div>";
  }

  /* ---------- landing ---------- */
  function landing() {
    return '<div class="phone-wrap"><div class="phone">' + statusbarHTML() +
      '<div class="screen"><div class="landing"><div class="landing-hero">' +
      '<div class="app-mark">' + esc(C.APP_NAME.slice(0, 2).toUpperCase()) + "</div>" +
      "<h1>" + esc(C.APP_NAME) + "</h1>" +
      "<p>White-labelled gym app for gyms in Pakistan — QR attendance, memberships, payments, workouts, meals, and an owner dashboard. This is a <b>clickable mock</b> with demo data for " + esc(C.GYM_NAME) + ", " + esc(C.GYM_CITY) + ". No backend, no real payments.</p>" +
      "</div>" +
      '<div class="card">' +
      '<button class="list-row row-top" onclick="App.go(\'#/login\')"><span class="pick-ico">' + icon("person") + '</span><span class="grow"><span class="bold">Member app</span><span class="small muted" style="display:block">Log in as Ahmed (Plan Gold) — Home, Pass with a fresh QR every 30 seconds, Workouts, Meals, Profile, renewals and issues.</span></span><span class="chev">›</span></button>' +
      '<button class="list-row row-top" onclick="App.go(\'#/dash\')"><span class="pick-ico">' + icon("scan") + '</span><span class="grow"><span class="bold">Owner dashboard</span><span class="small muted" style="display:block">Run ' + esc(C.GYM_NAME) + ' — live Inside Now, scanner, members, payments, issues, equipment, drift reports and settings. Switch roles to see Front Desk and Trainer views.</span></span><span class="chev">›</span></button>' +
      "</div>" +
      '<div class="mock-note">Demo tips — Member app: use any phone number, the OTP is <b>123456</b>. Dashboard: pick a member on the Scanner screen to simulate a scan. Dark mode lives in Profile → Settings and on the dashboard More tab. The app name is a working title and lives in one place (<code>js/config.js</code>).</div>' +
      '<p class="footer-note">' + esc(C.APP_NAME) + " · demo for " + esc(C.GYM_NAME) + " · " + esc(C.TODAY) + " · All data on this site is fake.</p>" +
      "</div></div>" + overlayHTML() + "</div></div>";
  }

  /* ---------- dashboard shell ---------- */
  var DASH_TABS = [
    ["#/dash", "Home", "home"], ["#/dash/scanner", "Scan", "scan"],
    ["#/dash/members", "Members", "members"], ["#/dash/payments", "Payments", "payments"],
    ["#/dash/more", "More", "more"]
  ];
  function dashShell(inner, active) {
    var tabs = DASH_TABS.map(function (t) { return t.slice(); });
    var openIssues = Mock.issues.filter(function (i) { return i.status === "open"; }).length;
    if (openIssues) tabs[4] = ["#/dash/more", "More", "more", openIssues];
    return '<div class="phone-wrap"><div class="phone">' + statusbarHTML() +
      '<div class="screen">' + inner + "</div>" + tabbarHTML(tabs, active) + overlayHTML() + "</div></div>";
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
      var map = { home: "home", scanner: "scanner", live: "live", members: "members", member: "memberDetail", "add-member": "addMember", payments: "payments", payment: "paymentDetail", renewals: "renewals", issues: "issues", issue: "issueDetail", reports: "reports", equipment: "equipment", settings: "settings", more: "more" };
      var fn = map[r] || "home";
      var tabFor = { home: "#/dash", scanner: "#/dash/scanner", live: "#/dash/more", members: "#/dash/members", member: "#/dash/members", "add-member": "#/dash/members", payments: "#/dash/payments", payment: "#/dash/payments", renewals: "#/dash/more", issues: "#/dash/more", issue: "#/dash/more", reports: "#/dash/more", equipment: "#/dash/more", settings: "#/dash/more", more: "#/dash/more" };
      var active = tabFor[r] || "#/dash";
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
      var memberTabFor = { home: "#/home", workouts: "#/workouts", workout: "#/workouts", pass: "#/pass", meals: "#/meals", profile: "#/profile", membership: "#/profile", pay: "#/profile", payments: "#/profile", attendance: "#/profile", issues: "#/profile", equipment: "#/profile", freeze: "#/profile", notifications: "#/profile", settings: "#/profile", stats: "#/home", celebrate: "#/home" };
      var activeTab = memberTabFor[route] || "#/home";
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
    esc: esc, money: money, avatar: avatar, statusBadge: statusBadge, ringHTML: ringHTML, icon: icon,
    startQr: startQr, stopQr: stopQr, refreshQr: refreshQr, drawQR: drawQR,
    sendOtp: sendOtp, verifyOtp: verifyOtp, loginPassword: loginPassword, passwordLoginGo: passwordLoginGo, joinSubmit: joinSubmit,
    renew: renew, submitTrx: submitTrx, requestFreeze: requestFreeze, submitIssue: submitIssue,
    checkInDemo: checkInDemo, loadStarter: loadStarter, exportPdf: exportPdf,
    callMember: callMember, whatsappMember: whatsappMember, render: render
  };

  window.addEventListener("hashchange", render);
  render();
})();
