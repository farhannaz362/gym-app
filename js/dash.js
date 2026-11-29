/* GymApp — owner dashboard views (static mock, no backend).
   One file, plain classic script. Reads CONFIG / DB / Mock, renders HTML
   strings; window.App (router, sheets, toasts) is looked up at call time
   because app.js loads after this file. Role gating via Mock.role. */
(function () {
  var C = window.CONFIG, DB = window.DB, Mock = window.Mock;

  /* ---------- small helpers ---------- */
  function esc(s) { return window.App.esc(s); }
  function money(n) { return window.App.money(n); }
  function badge(s) { return window.App.statusBadge(s); }
  function avatar(name, cls) { return window.App.avatar(name, cls); }
  function role() { return Mock.role; }
  function canManage() { return role() === "owner" || role() === "manager"; }
  function isTrainer() { return role() === "trainer"; }
  function roleLabel() { var r = role(); return r.charAt(0).toUpperCase() + r.slice(1); }

  function nowTime() {
    try {
      return new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return "11:52"; }
  }
  function memberById(id) { return Mock.members.find(function (m) { return m.id === id; }); }
  function paymentById(id) { return Mock.payments.find(function (p) { return p.id === id; }); }
  function issueById(id) { return Mock.issues.find(function (i) { return i.id === id; }); }
  function equipById(id) { return Mock.equipment.find(function (e) { return e.id === id; }); }

  function memberStatusLabel(s) {
    return { active: "Active", expiring: "Expiring", in_grace: "In grace", expired: "Expired", frozen: "Frozen", cancelled: "Cancelled" }[s] || s;
  }
  function graceLeft(m) { return Math.max(0, C.GRACE_DAYS + m.daysLeft); }
  function daysLeftText(m) {
    if (m.status === "in_grace") return "In grace — " + graceLeft(m) + "d left";
    if (m.daysLeft === 0) return "Expires today";
    if (m.daysLeft < 0) return "Expired " + Math.abs(m.daysLeft) + "d ago";
    return m.daysLeft + "d left";
  }
  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1><p class="sub">' + sub + '</p></div>' +
      (actions ? '<div class="flex">' + actions + '</div>' : '') + '</div>';
  }
  function scanHTML(kind, ico, title, body, extra) {
    return '<div class="scan-result ' + kind + '"><div class="big-ico">' + ico + '</div><h2>' + esc(title) +
      '</h2><p>' + body + '</p>' + (extra || '') + '</div>';
  }

  /* ---------- shared renew sheet ---------- */
  function renewSheet(m) {
    var plan = DB.plans.find(function (p) { return p.name === m.plan; });
    var price = plan ? plan.price : 5000;
    window.App.sheet(
      '<h3>Renew — ' + esc(m.name) + '</h3>' +
      '<p class="muted mb12">' + esc(m.plan) + ' · ' + money(price) + ' / month · Renews for 1 month.</p>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.confirmRenew(\'jazzcash\', \'' + m.id + '\')">JazzCash</button>' +
      '<button class="btn btn-primary btn-block mt8" onclick="DashViews.confirmRenew(\'easypaisa\', \'' + m.id + '\')">Easypaisa</button>' +
      '<button class="btn btn-block mt8" onclick="DashViews.confirmRenew(\'cash\', \'' + m.id + '\')">Cash at gym</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  /* ---------- filter state ---------- */
  var _memberStatus = "all", _payStatus = "all", _issueStatus = "all",
      _equipStatus = "all", _manualPick = null, _equipLogs = {}, _settingsTab = "gym";

  function setChipOn(containerId, el) {
    var btns = document.querySelectorAll("#" + containerId + " .chip");
    btns.forEach(function (b) { b.classList.remove("chip-on"); });
    if (el) el.classList.add("chip-on");
  }

  /* ================= 1. HOME (D-02) ================= */
  function home() {
    var inside = Mock.insideNow.slice(0, 6);
    var expiring = Mock.members.filter(function (m) {
      return m.daysLeft <= 7 && (m.status === "expiring" || m.status === "in_grace");
    });
    var recent = Mock.payments.slice(0, 4);
    var drift3 = DB.drift.slice(0, 3);

    var insideRows = inside.map(function (p) {
      return '<div class="list-row"><div class="grow"><b>' + esc(p.name) + '</b><div class="small muted">' +
        esc(p.plan) + ' · in at ' + esc(p.time) + '</div></div></div>';
    }).join("");

    var driftRows = drift3.map(function (d) {
      return '<div class="list-row">' + avatar(d.name, "sm") + '<div class="grow"><b>' + esc(d.name) +
        '</b><div class="small muted">Last visit ' + esc(d.lastVisit) + ' · ' + esc(d.prevFreq) + ' → ' + esc(d.currFreq) +
        ' · ' + (d.daysLeft < 0 ? "Expired " + Math.abs(d.daysLeft) + "d ago" : d.daysLeft + "d left") + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" onclick="App.callMember(\'' + esc(d.phone) + '\')">Call</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="App.whatsappMember(\'' + esc(d.name) + '\')">WhatsApp</button></div>';
    }).join("");

    var expRows = expiring.length ? expiring.map(function (m) {
      return '<div class="list-row">' + avatar(m.name, "sm") + '<div class="grow"><b>' + esc(m.name) +
        '</b><div class="small muted">' + esc(m.plan) + ' · expires ' + esc(m.expiry) + ' · ' + daysLeftText(m) + '</div></div>' +
        badge(m.status) +
        (isTrainer() ? '' : '<button class="btn btn-primary btn-sm" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew</button>') +
        '</div>';
    }).join("") : '<div class="empty">No renewals due this week.</div>';

    var payRows = recent.map(function (p) {
      return '<div class="list-row"><div class="grow"><b>' + esc(p.member) + '</b><div class="small muted">' +
        esc(p.method) + ' · ' + esc(p.date) + '</div></div><b>' + money(p.amount) + '</b>' + badge(p.status) + '</div>';
    }).join("");

    return pageHead("Dashboard", esc(C.GYM_NAME) + " · " + esc(C.TODAY) + " · Viewing as " + roleLabel(),
        '<button class="btn btn-primary" onclick="App.go(\'#/dash/scanner\')">Scan</button>') +
      '<div class="grid-4 mb16">' +
        '<div class="stat"><div class="stat-num">' + Mock.insideNow.length + '</div><div class="stat-label">Inside now</div></div>' +
        '<div class="stat"><div class="stat-num">42</div><div class="stat-label">Check-ins today</div></div>' +
        '<div class="stat"><div class="stat-num">' + money(28500) + '</div><div class="stat-label">Revenue today</div></div>' +
        '<div class="stat"><div class="stat-num">6</div><div class="stat-label">Expiring this week</div></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><div class="flex-between"><h3>Inside now</h3><button class="btn btn-ghost btn-sm" onclick="App.go(\'#/dash/live\')">View all ›</button></div>' + insideRows + '</div>' +
        '<div class="card"><div class="flex-between"><h3>Drift before renewal</h3><button class="btn btn-ghost btn-sm" onclick="App.go(\'#/dash/reports\')">Full report ›</button></div>' +
          '<p class="card-sub">Training is fading while the plan still has time left.</p>' + driftRows + '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><div class="flex-between"><h3>Expiring this week</h3><button class="btn btn-ghost btn-sm" onclick="App.go(\'#/dash/renewals\')">View all ›</button></div>' + expRows + '</div>' +
        '<div class="card"><div class="flex-between"><h3>Recent payments</h3><button class="btn btn-ghost btn-sm" onclick="App.go(\'#/dash/payments\')">View all ›</button></div>' + payRows + '</div>' +
      '</div>';
  }

  /* ================= 2. SCANNER (D-07 + D-21) ================= */
  function scanner() {
    var opts = Mock.members.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.name) + ' — ' + esc(m.plan) + ' — ' + memberStatusLabel(m.status) + '</option>';
    }).join("");
    return pageHead("Scanner", "Scan a member QR to check in · " + esc(C.GYM_NAME),
        '<button class="btn btn-ghost" onclick="DashViews.openManualCheckin()">Manual check-in</button>') +
      '<div class="card"><div class="field"><label>Member (demo — pick who is scanning)</label>' +
        '<select class="input" id="scanMember">' + opts +
        '<option value="walkin">Walk-in (no membership — other gym card)</option></select></div>' +
        '<button class="btn btn-primary btn-block" onclick="DashViews.doScan()">Simulate scan</button>' +
        '<button class="btn btn-ghost btn-block mt8" onclick="DashViews.codeUsed()">Code already used — demo</button>' +
        '<div id="scanResult" class="mt16"><div class="empty"><span class="big-ico">' + window.App.icon("qr") + '</span>Ready to scan — pick a member and tap “Simulate scan”.</div></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><h3>Pending sync</h3><p class="card-sub">Scans taken offline wait here until the connection returns.</p>' +
          '<p class="mt12">Pending sync: <b id="pendingSyncCount">' + Mock.pendingSync + '</b></p>' +
          '<button class="btn btn-primary mt8" onclick="DashViews.syncNow()">Sync now</button></div>' +
        '<div class="card"><h3>Manual check-in</h3><p class="card-sub">Phone dead, screenshot, or no QR? Check the member in by hand — a reason is required and it is logged.</p>' +
          '<button class="btn btn-block mt12" onclick="DashViews.openManualCheckin()">Open manual check-in</button></div>' +
      '</div>';
  }

  function doScan() {
    var sel = document.getElementById("scanMember");
    var box = document.getElementById("scanResult");
    if (!sel || !box) return;
    var val = sel.value;
    if (val === "walkin") {
      box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Wrong gym",
        "This pass belongs to another gym. No entry — ask them to check with their own gym.");
      return;
    }
    var m = memberById(val);
    if (!m) { box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Member not found", "Pick a member from the list and scan again."); return; }
    var t = nowTime();
    if (m.status === "expired") {
      box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Membership expired",
        esc(m.name) + " — " + esc(m.plan) + ", expired " + esc(m.expiry) + ". No entry — send to renew.",
        '<button class="btn btn-primary mt12" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew now</button>');
      return;
    }
    if (m.status === "frozen") {
      box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Membership frozen",
        esc(m.name) + " — " + esc(m.plan) + ". No entry — contact Front Desk.");
      return;
    }
    if (m.status === "cancelled") {
      box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Membership cancelled",
        esc(m.name) + " — this membership is cancelled. No entry — speak to the Manager.");
      return;
    }
    if (m.status === "in_grace") {
      if (!Mock.checkedInToday.has(m.id)) {
        Mock.checkedInToday.add(m.id);
        Mock.insideNow.unshift({ name: m.name, time: t, plan: m.plan });
      }
      box.innerHTML = scanHTML("amber", window.App.icon("alert"),
        "In grace period — " + graceLeft(m) + " days left",
        esc(m.name) + " — " + esc(m.plan) + ". Let them in, remind to renew.",
        '<button class="btn btn-primary mt12" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew now</button>');
      return;
    }
    /* active / expiring */
    if (Mock.checkedInToday.has(m.id)) {
      var prev = Mock.insideNow.find(function (p) { return p.name === m.name; });
      var at = prev ? prev.time : "earlier today";
      box.innerHTML = scanHTML("amber", window.App.icon("alert"),
        "Already checked in today at " + esc(at),
        esc(m.name) + " — " + esc(m.plan) + ". Second check-in opens after 4 hours.");
      return;
    }
    Mock.checkedInToday.add(m.id);
    m.streak = (m.streak || 0) + 1;
    Mock.insideNow.unshift({ name: m.name, time: t, plan: m.plan });
    box.innerHTML = scanHTML("green", window.App.icon("checkCircle"),
      "Checked in — " + m.name + ", " + m.plan + ", " + t + ", streak +1",
      "Welcome in. Streak is now " + m.streak + " day" + (m.streak === 1 ? "" : "s") + ".",
      '<button class="btn btn-ghost mt12" onclick="App.go(\'#/dash/member/' + m.id + '\')">View member ›</button>');
  }

  function codeUsed() {
    var box = document.getElementById("scanResult");
    if (!box) return;
    box.innerHTML = scanHTML("red", window.App.icon("xCircle"), "Code already used",
      "Possible screenshot — this code was already scanned. Verify ID or OTP before letting them in.",
      '<button class="btn btn-primary mt12" onclick="DashViews.openManualCheckin()">Open manual check-in</button>');
  }

  function syncNow() {
    Mock.pendingSync = 0;
    var c = document.getElementById("pendingSyncCount");
    if (c) c.textContent = "0";
    window.App.toast("All scans synced");
  }

  function openManualCheckin() {
    _manualPick = null;
    var rows = Mock.members.map(function (m) {
      return '<button class="list-row" data-name="' + esc(m.name.toLowerCase() + " " + m.phone) + '" onclick="DashViews.pickManual(\'' + m.id + '\')">' +
        avatar(m.name, "sm") + '<span class="grow"><b>' + esc(m.name) + '</b><span class="small muted"> · ' + esc(m.plan) + ' · ' + esc(m.phone) + '</span></span>' +
        badge(m.status) + '</button>';
    }).join("");
    window.App.sheet(
      '<h3>Manual check-in</h3>' +
      '<p class="muted mb12">For a dead phone, a screenshot code, or a failed scan. The check-in is logged for review.</p>' +
      '<div class="field"><label>Search member</label><input class="input" id="manualSearch" placeholder="Name or phone" oninput="DashViews.filterManual()"></div>' +
      '<div id="manualList">' + rows + '</div>' +
      '<p class="small mt12" id="manualPicked">No member selected yet.</p>' +
      '<button class="btn btn-block mt8" onclick="DashViews.verifyManualOtp()">Verify OTP</button>' +
      '<div class="field mt12"><label>Reason (required)</label><input class="input" id="manualReason" placeholder="e.g. Phone dead — verified by ID"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.submitManualCheckin()">Check in manually</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function filterManual() {
    var q = (document.getElementById("manualSearch") || {}).value || "";
    q = q.toLowerCase();
    document.querySelectorAll("#manualList [data-name]").forEach(function (row) {
      row.style.display = row.getAttribute("data-name").indexOf(q) !== -1 ? "" : "none";
    });
  }

  function pickManual(id) {
    var m = memberById(id);
    if (!m) return;
    _manualPick = id;
    var p = document.getElementById("manualPicked");
    if (p) p.innerHTML = "Selected: <b>" + esc(m.name) + "</b> — " + esc(m.plan);
  }

  function verifyManualOtp() {
    if (!_manualPick) { window.App.toast("Pick a member first"); return; }
    window.App.toast("OTP verified — identity confirmed");
  }

  function submitManualCheckin() {
    var reason = ((document.getElementById("manualReason") || {}).value || "").trim();
    if (!_manualPick) { window.App.toast("Pick a member first"); return; }
    if (!reason) { window.App.toast("Enter a reason for manual check-in"); return; }
    var m = memberById(_manualPick);
    if (!m) return;
    if (m.status === "expired" || m.status === "frozen" || m.status === "cancelled") {
      window.App.toast("Cannot check in — membership is " + memberStatusLabel(m.status)); return;
    }
    if (!Mock.insideNow.some(function (p) { return p.name === m.name; })) {
      Mock.insideNow.unshift({ name: m.name, time: nowTime(), plan: m.plan });
    }
    Mock.checkedInToday.add(m.id);
    window.App.closeOverlay();
    window.App.toast("Manual check-in recorded for " + m.name);
    window.App.render();
  }

  /* ================= 3. LIVE / INSIDE NOW (D-06) ================= */
  function live() {
    var rows = Mock.insideNow.map(function (p, i) {
      return '<tr><td><div class="flex">' + avatar(p.name, "sm") + '<button class="btn btn-ghost btn-sm" onclick="DashViews.openInsideMember(' + i + ')">' +
        esc(p.name) + '</button></div></td><td>' + esc(p.time) + '</td><td>' + esc(p.plan) + '</td>' +
        '<td><button class="btn btn-ghost btn-sm" onclick="DashViews.markOut(' + i + ')">Mark out</button></td></tr>';
    }).join("");
    var body = Mock.insideNow.length
      ? '<div class="table-wrap"><table class="table"><thead><tr><th>Member</th><th>Checked in</th><th>Plan</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<div class="empty">Nobody inside right now.<br><button class="btn btn-primary mt12" onclick="App.go(\'#/dash/scanner\')">Scan someone in</button></div>';
    return pageHead("Inside now", Mock.insideNow.length + " members in the gym right now · " + esc(C.TODAY),
        '<button class="btn btn-primary" onclick="App.go(\'#/dash/scanner\')">Scan</button>') +
      '<div class="card">' + body + '</div>';
  }

  function openInsideMember(i) {
    var p = Mock.insideNow[i];
    if (!p) return;
    var m = Mock.members.find(function (x) { return x.name === p.name; });
    if (m) window.App.go("#/dash/member/" + m.id);
    else window.App.toast("No member profile for this record");
  }

  function markOut(i) {
    var p = Mock.insideNow[i];
    if (!p) return;
    Mock.insideNow.splice(i, 1);
    window.App.toast("Marked out — " + p.name);
    window.App.render();
  }

  /* ================= 4. MEMBERS (D-03) ================= */
  function members() {
    var chips = [["all", "All"], ["active", "Active"], ["expiring", "Expiring"], ["in_grace", "In grace"], ["expired", "Expired"], ["frozen", "Frozen"]]
      .map(function (c, i) {
        return '<button class="chip' + (i === 0 ? " chip-on" : "") + '" onclick="DashViews.setMemberFilter(\'' + c[0] + '\', this)">' + c[1] + '</button>';
      }).join("");
    var rows = Mock.members.map(function (m) {
      var acts = '<button class="btn btn-ghost btn-sm" onclick="App.go(\'#/dash/member/' + m.id + '\')">View</button>';
      if (!isTrainer()) {
        acts += ' <button class="btn btn-sm" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew</button>' +
          ' <button class="btn btn-primary btn-sm" onclick="DashViews.checkInMember(\'' + m.id + '\')">Check in</button>';
      }
      return '<tr data-search="' + esc((m.name + " " + m.phone).toLowerCase()) + '" data-status="' + m.status + '">' +
        '<td><div class="flex">' + avatar(m.name, "sm") + '<b>' + esc(m.name) + '</b></div></td>' +
        '<td>' + esc(m.phone) + '</td><td>' + esc(m.plan) + '</td><td>' + esc(m.expiry) + '</td>' +
        '<td>' + badge(m.status) + '</td><td>' + m.streak + ' days</td><td>' + acts + '</td></tr>';
    }).join("");
    return pageHead("Members", DB.gym.members + " members · " + esc(C.GYM_NAME),
        isTrainer() ? "" : '<button class="btn btn-primary" onclick="App.go(\'#/dash/add-member\')">Add member</button>') +
      (isTrainer() ? '<div class="callout callout-blue">Trainer view — read only.</div>' : "") +
      '<div class="card"><div class="search mb12"><input class="input" id="memberSearch" placeholder="Search name or phone" oninput="DashViews.filterMembers()"></div>' +
      '<div class="chip-row mb12" id="memberChips">' + chips + '</div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Member</th><th>Phone</th><th>Plan</th><th>Expiry</th><th>Status</th><th>Streak</th><th>Actions</th></tr></thead>' +
      '<tbody id="memberRows">' + rows + '</tbody></table></div></div>';
  }

  function setMemberFilter(status, el) { _memberStatus = status; setChipOn("memberChips", el); filterMembers(); }
  function filterMembers() {
    var q = ((document.getElementById("memberSearch") || {}).value || "").toLowerCase();
    document.querySelectorAll("#memberRows tr").forEach(function (row) {
      var okQ = row.getAttribute("data-search").indexOf(q) !== -1;
      var okS = _memberStatus === "all" || row.getAttribute("data-status") === _memberStatus;
      row.style.display = (okQ && okS) ? "" : "none";
    });
  }

  function checkInMember(id) {
    var m = memberById(id);
    if (!m) return;
    if (m.status === "expired") { window.App.toast("Cannot check in — membership expired"); return; }
    if (m.status === "frozen") { window.App.toast("Cannot check in — membership frozen"); return; }
    if (m.status === "cancelled") { window.App.toast("Cannot check in — membership cancelled"); return; }
    if (Mock.insideNow.some(function (p) { return p.name === m.name; })) {
      window.App.toast(m.name + " is already inside now"); return;
    }
    Mock.insideNow.unshift({ name: m.name, time: nowTime(), plan: m.plan });
    Mock.checkedInToday.add(m.id);
    window.App.toast("Checked in — " + m.name);
    window.App.render();
  }

  /* ================= 5. MEMBER DETAIL (D-04) ================= */
  function memberDetail(id) {
    var m = memberById(id);
    if (!m) {
      return pageHead("Member", "Member not found") +
        '<div class="card"><div class="empty">No member with this ID in the demo list.</div>' +
        '<button class="btn btn-primary btn-block" onclick="App.go(\'#/dash/members\')">Back to members</button></div>';
    }
    var actions = "";
    if (isTrainer()) {
      actions = '<div class="callout callout-blue">Trainer view — read only.</div>';
    } else {
      actions = '<div class="flex mt12">' +
        '<button class="btn btn-primary" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew</button>' +
        '<button class="btn" onclick="DashViews.openFreeze(\'' + m.id + '\')">Freeze</button>' +
        '<button class="btn" onclick="DashViews.openEditMember(\'' + m.id + '\')">Edit</button>' +
        '<button class="btn btn-danger" onclick="DashViews.confirmDeactivate(\'' + m.id + '\')">Deactivate</button>' +
        '<button class="btn btn-ghost" onclick="DashViews.checkInMember(\'' + m.id + '\')">Manual check-in</button></div>';
    }
    var attRows = DB.attendance.map(function (a) {
      return '<tr><td>' + esc(a.date) + '</td><td>' + esc(a.time) + '</td><td>' + esc(a.method) + '</td><td>' + a.streak + ' days</td></tr>';
    }).join("");
    var pays = Mock.payments.filter(function (p) { return p.member === m.name; });
    var payRows = pays.length ? pays.map(function (p) {
      return '<div class="list-row" onclick="App.go(\'#/dash/payment/' + p.id + '\')" style="cursor:pointer"><div class="grow"><b>' +
        money(p.amount) + '</b><div class="small muted">' + esc(p.method) + ' · ' + esc(p.date) + ' · ' + esc(p.id) + '</div></div>' + badge(p.status) + '</div>';
    }).join("") : '<div class="empty">No payments recorded yet.</div>';
    var iss = Mock.issues.filter(function (i) { return i.member === m.name; });
    var issRows = iss.length ? iss.map(function (i) {
      return '<div class="list-row" onclick="App.go(\'#/dash/issue/' + i.id + '\')" style="cursor:pointer"><div class="grow"><b>' +
        esc(i.id) + ' — ' + esc(i.title) + '</b><div class="small muted">' + esc(i.category) + ' · ' + esc(i.age) + '</div></div>' + badge(i.status) + '</div>';
    }).join("") : '<div class="empty">No issues from this member.</div>';

    return pageHead(m.name, esc(C.GYM_NAME) + " · Member profile",
        '<button class="btn btn-ghost" onclick="App.go(\'#/dash/members\')">‹ Members</button>') +
      '<div class="card"><div class="flex">' + avatar(m.name) + '<div class="grow"><h3>' + esc(m.name) + '</h3>' +
        '<p class="card-sub">' + esc(m.phone) + ' · Trainer: ' + esc(m.trainer) + '</p></div>' + badge(m.status) + '</div>' +
        '<div class="kv"><span class="k">Plan</span><span class="v">' + esc(m.plan) + '</span></div>' +
        '<div class="kv"><span class="k">Expiry</span><span class="v">' + esc(m.expiry) + ' · ' + daysLeftText(m) + '</span></div>' +
        '<div class="kv"><span class="k">Streak</span><span class="v">' + m.streak + ' days</span></div>' +
        '<div class="kv"><span class="k">Last visit</span><span class="v">' + esc(m.lastVisit) + '</span></div>' +
        actions + '</div>' +
      '<div class="card"><h3>Attendance</h3><p class="card-sub">Recent check-ins.</p>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Time</th><th>Method</th><th>Streak</th></tr></thead><tbody>' + attRows + '</tbody></table></div></div>' +
      '<div class="card"><h3>Payments</h3>' + payRows + '</div>' +
      '<div class="card"><h3>Issues</h3>' + issRows + '</div>';
  }

  function openRenew(id) {
    var m = memberById(id);
    if (!m) return;
    if (isTrainer()) { window.App.toast("Trainers cannot renew memberships"); return; }
    renewSheet(m);
  }

  function confirmRenew(method, id) {
    var label = { jazzcash: "JazzCash", easypaisa: "Easypaisa", cash: "Cash at gym" }[method] || method;
    var m = memberById(id);
    window.App.closeOverlay();
    window.App.toast("Renewal recorded — " + label + (m ? " for " + m.name : "") + " — receipt sent via WhatsApp");
  }

  function openFreeze(id) {
    var m = memberById(id);
    if (!m) return;
    window.App.sheet(
      '<h3>Freeze — ' + esc(m.name) + '</h3><p class="muted mb12">The streak pauses (it does not reset) and the expiry moves forward by the frozen days.</p>' +
      '<div class="field"><label>From</label><input class="input" type="date" id="freezeFrom"></div>' +
      '<div class="field"><label>To</label><input class="input" type="date" id="freezeTo"></div>' +
      '<div class="field"><label>Reason</label><input class="input" id="freezeReason" placeholder="e.g. Travelling for work"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.submitFreeze(\'' + m.id + '\')">Request freeze</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function submitFreeze(id) {
    var from = ((document.getElementById("freezeFrom") || {}).value || "");
    var to = ((document.getElementById("freezeTo") || {}).value || "");
    if (!from || !to) { window.App.toast("Pick the freeze dates"); return; }
    window.App.closeOverlay();
    window.App.toast("Freeze recorded — " + from + " to " + to + " — Manager will approve it");
  }

  function openEditMember(id) {
    var m = memberById(id);
    if (!m) return;
    window.App.sheet(
      '<h3>Edit member</h3><p class="muted mb12">Name and phone only — plan and price changes stay with the Manager / Owner.</p>' +
      '<div class="field"><label>Name</label><input class="input" id="editName" value="' + esc(m.name) + '"></div>' +
      '<div class="field"><label>Phone</label><input class="input" id="editPhone" value="' + esc(m.phone) + '"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.saveEditMember(\'' + m.id + '\')">Save</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function saveEditMember(id) {
    var m = memberById(id);
    if (!m) return;
    var name = ((document.getElementById("editName") || {}).value || "").trim();
    var phone = ((document.getElementById("editPhone") || {}).value || "").trim();
    if (!name) { window.App.toast("Enter a name"); return; }
    if (phone.replace(/\D/g, "").length < 10) { window.App.toast("Enter a valid phone number"); return; }
    m.name = name; m.phone = phone;
    window.App.closeOverlay();
    window.App.toast("Saved");
    window.App.render();
  }

  function confirmDeactivate(id) {
    var m = memberById(id);
    if (!m) return;
    window.App.modal(
      '<h3>Deactivate ' + esc(m.name) + '?</h3>' +
      '<p class="muted mb12">Their membership stops and their QR stops working. You can re-activate them later from this screen.</p>' +
      '<button class="btn btn-danger btn-block" onclick="DashViews.doDeactivate(\'' + m.id + '\')">Deactivate member</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function doDeactivate(id) {
    var m = memberById(id);
    if (!m) return;
    m.status = "cancelled";
    window.App.closeOverlay();
    window.App.toast("Member deactivated");
    window.App.render();
  }

  /* ================= 6. ADD MEMBER (D-05) ================= */
  function addMember() {
    if (isTrainer()) {
      return pageHead("Add member", esc(C.GYM_NAME)) +
        '<div class="card"><div class="callout callout-blue">Trainer view — read only. Trainers cannot add members.</div>' +
        '<button class="btn btn-primary btn-block" onclick="App.go(\'#/dash/members\')">Back to members</button></div>';
    }
    var planOpts = DB.plans.map(function (p) {
      return '<option value="' + esc(p.name) + '">' + esc(p.name) + ' — ' + money(p.price) + ' / ' + esc(p.duration) + '</option>';
    }).join("");
    return pageHead("Add member", "Create a member and send them a WhatsApp invite · " + esc(C.GYM_NAME),
        '<button class="btn btn-ghost" onclick="App.go(\'#/dash/members\')">‹ Members</button>') +
      '<div class="card">' +
        '<div class="field"><label>Full name</label><input class="input" id="addName" placeholder="e.g. Ahmed Raza"></div>' +
        '<div class="field"><label>Phone</label><input class="input" id="addPhone" placeholder="03XX-XXXXXXX" inputmode="tel"></div>' +
        '<div class="field"><label>Plan</label><select class="input" id="addPlan">' + planOpts + '</select></div>' +
        '<div class="field"><label>Start date</label><input class="input" type="date" id="addStart" value="2026-11-29"></div>' +
        '<button class="btn btn-primary btn-block" onclick="DashViews.createMember()">Create member</button>' +
        '<p class="small muted mt12">An invite code is generated automatically and sent via WhatsApp.</p>' +
      '</div>';
  }

  function createMember() {
    var name = ((document.getElementById("addName") || {}).value || "").trim();
    var phone = ((document.getElementById("addPhone") || {}).value || "").trim();
    var plan = ((document.getElementById("addPlan") || {}).value || "");
    var start = ((document.getElementById("addStart") || {}).value || "");
    if (!name) { window.App.toast("Enter the member name"); return; }
    if (phone.replace(/\D/g, "").length < 10) { window.App.toast("Enter a valid phone number"); return; }
    if (!plan) { window.App.toast("Pick a plan"); return; }
    if (!start) { window.App.toast("Pick a start date"); return; }
    if (Mock.members.some(function (m) { return m.phone === phone; })) {
      window.App.toast("Phone already exists for this gym"); return;
    }
    var d = new Date(start + "T00:00:00");
    var exp = new Date(d); exp.setDate(exp.getDate() + 30);
    var expiry = exp.getDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][exp.getMonth()] + " " + exp.getFullYear();
    Mock.members.unshift({
      id: "m" + Date.now().toString(36), name: name, phone: phone, plan: plan,
      status: "active", expiry: expiry, daysLeft: 30, streak: 0, trainer: "—",
      lastVisit: "—", avatar: name.charAt(0).toUpperCase()
    });
    window.App.toast("Member created — invite sent via WhatsApp");
    window.App.go("#/dash/members");
  }

  /* ================= 7. PAYMENTS (D-08) ================= */
  function payments() {
    var pending = Mock.payments.filter(function (p) { return p.status === "pending"; }).length;
    var failed = Mock.payments.filter(function (p) { return p.status === "failed"; }).length;
    var chips = [["all", "All"], ["pending", "Pending"], ["paid", "Paid"], ["failed", "Failed"], ["refunded", "Refunded"]]
      .map(function (c, i) {
        return '<button class="chip' + (i === 0 ? " chip-on" : "") + '" onclick="DashViews.setPayFilter(\'' + c[0] + '\', this)">' + c[1] + '</button>';
      }).join("");
    var rows = Mock.payments.map(function (p) {
      var acts = "";
      if (p.status === "pending" && !isTrainer()) {
        acts = '<button class="btn btn-bright btn-sm" onclick="event.stopPropagation();DashViews.setPaymentStatus(\'' + p.id + '\', \'paid\')">Approve</button> ' +
          '<button class="btn btn-danger btn-sm" onclick="event.stopPropagation();DashViews.setPaymentStatus(\'' + p.id + '\', \'failed\')">Reject</button>';
      } else if (p.status === "pending" && isTrainer()) {
        acts = '<span class="small muted">Trainer — read only</span>';
      }
      return '<tr class="clickable" data-status="' + p.status + '" onclick="App.go(\'#/dash/payment/' + p.id + '\')">' +
        '<td><b>' + esc(p.id) + '</b><div class="small muted">' + esc(p.date) + '</div></td>' +
        '<td>' + esc(p.member) + '</td><td>' + money(p.amount) + '</td><td>' + esc(p.method) + '</td>' +
        '<td>' + esc(p.trx) + '</td><td>' + badge(p.status) + '</td><td>' + acts + '</td></tr>';
    }).join("");
    return pageHead("Payments", esc(C.GYM_NAME) + " · " + esc(C.TODAY)) +
      '<div class="grid-3 mb16">' +
        '<div class="stat"><div class="stat-num">' + money(28500) + '</div><div class="stat-label">Collected today</div></div>' +
        '<div class="stat"><div class="stat-num">' + pending + '</div><div class="stat-label">Pending approvals</div></div>' +
        '<div class="stat"><div class="stat-num">' + failed + '</div><div class="stat-label">Failed</div></div>' +
      '</div>' +
      '<div class="card"><div class="chip-row mb12" id="payChips">' + chips + '</div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Receipt</th><th>Member</th><th>Amount</th><th>Method</th><th>TRX ID</th><th>Status</th><th>Actions</th></tr></thead>' +
      '<tbody id="payRows">' + rows + '</tbody></table></div></div>';
  }

  function setPayFilter(status, el) { _payStatus = status; setChipOn("payChips", el); filterPayments(); }
  function filterPayments() {
    document.querySelectorAll("#payRows tr").forEach(function (row) {
      row.style.display = (_payStatus === "all" || row.getAttribute("data-status") === _payStatus) ? "" : "none";
    });
  }

  function setPaymentStatus(id, status) {
    var p = paymentById(id);
    if (!p) return;
    p.status = status;
    window.App.toast(status === "paid" ? "Payment approved — receipt sent" : "Payment rejected");
    window.App.render();
  }

  /* ================= 8. PAYMENT DETAIL (D-09) ================= */
  function paymentDetail(id) {
    var p = paymentById(id);
    if (!p) {
      return pageHead("Payment", "Payment not found") +
        '<div class="card"><div class="empty">No payment with this receipt number.</div>' +
        '<button class="btn btn-primary btn-block" onclick="App.go(\'#/dash/payments\')">Back to payments</button></div>';
    }
    var btns = "";
    if (p.status === "pending" && !isTrainer()) {
      btns += '<button class="btn btn-bright" onclick="DashViews.setPaymentStatus(\'' + p.id + '\', \'paid\')">Approve</button>' +
        '<button class="btn btn-danger" onclick="DashViews.setPaymentStatus(\'' + p.id + '\', \'failed\')">Reject</button>';
      if (p.method === "Cash") {
        btns += '<button class="btn" onclick="DashViews.recordCash(\'' + p.id + '\')">Record cash received</button>';
      }
    } else if (p.status === "pending" && isTrainer()) {
      btns = '<div class="callout callout-blue">Trainer view — read only.</div>';
    }
    return pageHead("Payment " + p.id, esc(p.member) + " · " + esc(p.date),
        '<button class="btn btn-ghost" onclick="App.go(\'#/dash/payments\')">‹ Payments</button>') +
      '<div class="card">' +
        '<div class="kv"><span class="k">Member</span><span class="v">' + esc(p.member) + '</span></div>' +
        '<div class="kv"><span class="k">Amount</span><span class="v">' + money(p.amount) + '</span></div>' +
        '<div class="kv"><span class="k">Method</span><span class="v">' + esc(p.method) + '</span></div>' +
        '<div class="kv"><span class="k">TRX ID</span><span class="v">' + esc(p.trx) + '</span></div>' +
        '<div class="kv"><span class="k">Recorded by</span><span class="v">' + esc(p.by) + '</span></div>' +
        '<div class="kv"><span class="k">Date</span><span class="v">' + esc(p.date) + '</span></div>' +
        '<div class="kv"><span class="k">Receipt number</span><span class="v">' + esc(p.id) + '</span></div>' +
        '<div class="kv"><span class="k">Status</span><span class="v">' + badge(p.status) + '</span></div>' +
        (p.note ? '<div class="callout callout-amber mt12">' + esc(p.note) + '</div>' : "") +
        (btns ? '<div class="flex mt16">' + btns + '</div>' : "") +
      '</div>';
  }

  function recordCash(id) {
    var p = paymentById(id);
    if (!p) return;
    p.status = "paid";
    window.App.toast("Cash received — " + money(p.amount) + " recorded");
    window.App.render();
  }

  /* ================= 9. RENEWALS (D-10) ================= */
  function renewals() {
    var list = Mock.members.filter(function (m) {
      return (m.daysLeft >= 0 && m.daysLeft <= 7) || m.status === "in_grace";
    }).sort(function (a, b) { return a.daysLeft - b.daysLeft; });
    var rows = list.length ? list.map(function (m) {
      var renewBtn = isTrainer() ? "" : '<button class="btn btn-primary btn-sm" onclick="DashViews.openRenew(\'' + m.id + '\')">Renew</button>';
      return '<tr><td><div class="flex">' + avatar(m.name, "sm") + '<b>' + esc(m.name) + '</b></div></td>' +
        '<td>' + daysLeftText(m) + '</td><td>' + esc(m.plan) + '</td><td>' + esc(m.phone) + '</td>' +
        '<td><div class="flex">' + renewBtn +
        '<button class="btn btn-ghost btn-sm" onclick="App.callMember(\'' + esc(m.phone) + '\')">Call</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="App.whatsappMember(\'' + esc(m.name) + '\')">WhatsApp</button></div></td></tr>';
    }).join("") : "";
    return pageHead("Renewals", "Expiring in the next 7 days, or in the 5-day grace period · " + esc(C.TODAY)) +
      '<div class="card">' + (list.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Member</th><th>Days left</th><th>Plan</th><th>Phone</th><th>Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty">No renewals due this week.</div>') + '</div>';
  }

  /* ================= 10. ISSUES (D-12) ================= */
  function issueIsOverdue(i) {
    if (i.overdue) return true;
    if (i.status !== "open") return false;
    var m = /(\d+)d ago/.exec(i.age || "");
    return !!(m && Number(m[1]) >= 1);
  }

  function issues() {
    var cats = ["All"].concat(Mock.issues.map(function (i) { return i.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var catOpts = cats.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === "All" ? " selected" : "") + '>' + esc(c) + '</option>';
    }).join("");
    var chips = [["all", "All"], ["open", "Open"], ["in_progress", "In progress"], ["resolved", "Resolved"]]
      .map(function (c, i) {
        return '<button class="chip' + (i === 0 ? " chip-on" : "") + '" onclick="DashViews.setIssueFilter(\'' + c[0] + '\', this)">' + c[1] + '</button>';
      }).join("");
    var rank = { open: 0, in_progress: 1, resolved: 2, closed: 3 };
    var sorted = Mock.issues.slice().sort(function (a, b) {
      var r = (rank[a.status] || 0) - (rank[b.status] || 0);
      if (r !== 0) return r;
      return a.id.localeCompare(b.id);
    });
    var rows = sorted.map(function (i) {
      var od = issueIsOverdue(i);
      return '<div class="card" data-status="' + i.status + '" data-cat="' + esc(i.category) + '" onclick="App.go(\'#/dash/issue/' + i.id + '\')" style="cursor:pointer">' +
        '<div class="flex-between"><b>' + esc(i.id) + ' — ' + esc(i.title) + '</b>' + badge(i.status) + '</div>' +
        '<p class="small muted mt8">' + esc(i.member) + ' · ' + esc(i.category) + ' · via ' + esc(i.via) + ' · ' + esc(i.age) +
        ' · Priority: ' + esc(i.priority) + '</p>' +
        (od ? '<p class="mt8"><span class="badge b-red">Overdue — needs a reply</span></p>' : "") +
        '</div>';
    }).join("");
    var openCount = Mock.issues.filter(function (i) { return i.status === "open"; }).length;
    return pageHead("Issues", openCount + " open · oldest open first · " + esc(C.GYM_NAME)) +
      '<div class="card"><div class="flex-between mb12"><div class="chip-row" id="issueChips">' + chips + '</div>' +
      '<select class="input" style="max-width:200px" id="issueCat" onchange="DashViews.filterIssues()">' + catOpts + '</select></div>' +
      '<div id="issueList">' + rows + '</div></div>';
  }

  function setIssueFilter(status, el) { _issueStatus = status; setChipOn("issueChips", el); filterIssues(); }
  function filterIssues() {
    var cat = ((document.getElementById("issueCat") || {}).value || "All");
    document.querySelectorAll("#issueList [data-status]").forEach(function (row) {
      var okS = _issueStatus === "all" || row.getAttribute("data-status") === _issueStatus;
      var okC = cat === "All" || row.getAttribute("data-cat") === cat;
      row.style.display = (okS && okC) ? "" : "none";
    });
  }

  /* ================= 11. ISSUE DETAIL (D-13) ================= */
  function issueDetail(id) {
    var i = issueById(id);
    if (!i) {
      return pageHead("Issue", "Issue not found") +
        '<div class="card"><div class="empty">No issue with this ID.</div>' +
        '<button class="btn btn-primary btn-block" onclick="App.go(\'#/dash/issues\')">Back to issues</button></div>';
    }
    var assigned = i.category === "Payment" ? "Manager — Ali Raza"
      : i.category === "Equipment" ? "Front Desk — Hassan" : "Manager — Ali Raza";
    var replies = i.replies.length ? i.replies.map(function (r) {
      return '<div class="list-row"><div class="grow"><b>' + esc(r.by) + '</b> <span class="small muted">' + esc(r.time) + '</span><div class="mt8">' + esc(r.text) + '</div></div></div>';
    }).join("") : '<div class="empty">No replies yet — send the first reply below.</div>';
    var btns = "";
    if (!isTrainer()) {
      if (i.status === "open" || i.status === "in_progress") {
        btns = '<button class="btn btn-bright" onclick="DashViews.setIssueStatus(\'' + i.id + '\', \'resolved\')">Resolve</button>' +
          '<button class="btn" onclick="DashViews.setIssueStatus(\'' + i.id + '\', \'closed\')">Close</button>';
      } else {
        btns = '<button class="btn btn-primary" onclick="DashViews.setIssueStatus(\'' + i.id + '\', \'open\')">Reopen</button>';
      }
    }
    return pageHead("Issue " + i.id, esc(i.member) + " · " + esc(i.age),
        '<button class="btn btn-ghost" onclick="App.go(\'#/dash/issues\')">‹ Issues</button>') +
      '<div class="card"><div class="flex-between"><h3>' + esc(i.title) + '</h3>' + badge(i.status) + '</div>' +
        '<div class="kv"><span class="k">Member</span><span class="v">' + esc(i.member) + '</span></div>' +
        '<div class="kv"><span class="k">Category</span><span class="v">' + esc(i.category) + ' · Priority ' + esc(i.priority) + '</span></div>' +
        '<div class="kv"><span class="k">Via</span><span class="v">' + esc(i.via) + '</span></div>' +
        '<div class="kv"><span class="k">Assigned to</span><span class="v">' + esc(assigned) + '</span></div>' +
        '<p class="mt12">' + esc(i.desc) + '</p>' +
        (issueIsOverdue(i) ? '<div class="callout callout-red mt12">Overdue — open for 24 hours or more. Reply today.</div>' : "") +
        '<div class="callout callout-amber mt12"><b>Reply targets:</b> WhatsApp — first reply in 15 min during gym hours, 2 hours outside hours. ' +
        'Payment issues escalate to the Manager immediately. In-app issues — first reply within 24 hours.</div>' +
        (btns ? '<div class="flex mt12">' + btns + '</div>' : "") +
        (isTrainer() ? '<div class="callout callout-blue mt12">Trainer view — read only.</div>' : "") +
      '</div>' +
      '<div class="card"><h3>Replies</h3>' + replies + '</div>' +
      (isTrainer() ? "" :
        '<div class="card"><h3>Reply</h3><div class="field mt12"><textarea class="input" id="issueReply" placeholder="Write a reply to ' + esc(i.member) + '…"></textarea></div>' +
        '<button class="btn btn-primary btn-block" onclick="DashViews.sendIssueReply(\'' + i.id + '\')">Send reply</button></div>');
  }

  function sendIssueReply(id) {
    var i = issueById(id);
    if (!i) return;
    var text = ((document.getElementById("issueReply") || {}).value || "").trim();
    if (!text) { window.App.toast("Write a reply first"); return; }
    i.replies.push({ by: "Manager — Ali Raza", text: text, time: "just now" });
    if (i.status === "open") i.status = "in_progress";
    window.App.toast("Reply sent");
    window.App.render();
  }

  function setIssueStatus(id, status) {
    var i = issueById(id);
    if (!i) return;
    i.status = status;
    window.App.toast(status === "resolved" ? "Issue resolved" : status === "closed" ? "Issue closed" : "Issue reopened");
    window.App.render();
  }

  /* ================= 12. REPORTS (D-14) ================= */
  function reports() {
    var driftRows = DB.drift.map(function (d) {
      return '<tr><td><b>' + esc(d.name) + '</b><div class="small muted">' + esc(d.phone) + '</div></td>' +
        '<td>' + esc(d.lastVisit) + '</td><td>' + esc(d.prevFreq) + ' → ' + esc(d.currFreq) + '</td>' +
        '<td>' + (d.daysLeft < 0 ? "Expired " + Math.abs(d.daysLeft) + "d ago" : d.daysLeft + "d left") + (d.note ? '<div class="small muted">' + esc(d.note) + '</div>' : "") + '</td>' +
        '<td><div class="flex"><button class="btn btn-ghost btn-sm" onclick="App.callMember(\'' + esc(d.phone) + '\')">Call</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="App.whatsappMember(\'' + esc(d.name) + '\')">WhatsApp</button></div></td></tr>';
    }).join("");
    var week = [["Mon", 18], ["Tue", 22], ["Wed", 25], ["Thu", 20], ["Fri", 28], ["Sat", 15], ["Sun", 12]];
    var bars = week.map(function (w) {
      var pct = Math.round((w[1] / 28) * 100);
      return '<div class="bar' + (w[0] === "Fri" ? " gold" : "") + '" style="height:' + pct + '%" title="' + w[0] + ' — ' + w[1] + ' check-ins"></div>';
    }).join("");
    var labels = week.map(function (w) {
      return '<span style="flex:1;text-align:center">' + w[0] + ' · ' + w[1] + '</span>';
    }).join("");
    return pageHead("Reports", esc(C.GYM_NAME) + " · Week of 23–29 Nov 2026",
        '<button class="btn btn-primary" onclick="App.exportPdf()">Export PDF</button>') +
      '<div class="card"><h3>Drift before renewal</h3><p class="card-sub">Training is fading while the plan still has time left — call before they lapse.</p>' +
        '<div class="table-wrap mt12"><table class="table"><thead><tr><th>Member</th><th>Last visit</th><th>Frequency</th><th>Days left</th><th>Actions</th></tr></thead><tbody>' +
        driftRows + '</tbody></table></div></div>' +
      '<div class="grid-2">' +
        '<div class="card"><h3>Attendance this week</h3><p class="card-sub">Check-ins per day, Mon–Sun.</p>' +
          '<div class="bar-chart">' + bars + '</div>' +
          '<div class="flex small muted mt8">' + labels + '</div></div>' +
        '<div class="card"><h3>Revenue</h3><p class="card-sub">This month, by payment method.</p>' +
          '<div class="grid-2 mt12">' +
            '<div class="stat"><div class="stat-num">' + money(486000) + '</div><div class="stat-label">This month</div></div>' +
            '<div class="stat"><div class="stat-num">42%</div><div class="stat-label">JazzCash</div></div>' +
            '<div class="stat"><div class="stat-num">33%</div><div class="stat-label">Easypaisa</div></div>' +
            '<div class="stat"><div class="stat-num">25%</div><div class="stat-label">Cash</div></div>' +
          '</div></div>' +
      '</div>';
  }

  /* ================= 13. EQUIPMENT (D-19) ================= */
  function equipment() {
    var avail = Mock.equipment.filter(function (e) { return e.status === "available"; }).length;
    var need = Mock.equipment.filter(function (e) { return e.status === "needs_service"; }).length;
    var oos = Mock.equipment.filter(function (e) { return e.status === "out_of_service"; }).length;
    var chips = [["all", "All"], ["available", "Available"], ["needs_service", "Needs service"], ["out_of_service", "Out of service"], ["retired", "Retired"]]
      .map(function (c, i) {
        return '<button class="chip' + (i === 0 ? " chip-on" : "") + '" onclick="DashViews.setEquipFilter(\'' + c[0] + '\', this)">' + c[1] + '</button>';
      }).join("");
    var rows = Mock.equipment.map(function (e) {
      return '<tr class="clickable" data-search="' + esc((e.name + " " + e.type + " " + e.zone).toLowerCase()) + '" data-status="' + e.status + '" onclick="App.go(\'#/dash/equipment/' + e.id + '\')">' +
        '<td><b>' + esc(e.name) + '</b></td><td>' + esc(e.type) + '</td><td>' + esc(e.zone) + '</td>' +
        '<td>' + badge(e.status) + '</td><td>' + esc(e.lastService) + '</td><td>' + esc(e.nextService) + '</td></tr>';
    }).join("");
    return pageHead("Equipment", Mock.equipment.length + " items · " + esc(C.GYM_NAME),
        '<button class="btn btn-primary" onclick="DashViews.addEquipment()">Add equipment</button>') +
      '<div class="grid-3 mb16">' +
        '<div class="stat"><div class="stat-num">' + avail + '</div><div class="stat-label">Available</div></div>' +
        '<div class="stat"><div class="stat-num">' + need + '</div><div class="stat-label">Needs service</div></div>' +
        '<div class="stat"><div class="stat-num">' + oos + '</div><div class="stat-label">Out of service</div></div>' +
      '</div>' +
      '<div class="card"><div class="search mb12"><input class="input" id="equipSearch" placeholder="Search name, type or zone" oninput="DashViews.filterEquipment()"></div>' +
      '<div class="chip-row mb12" id="equipChips">' + chips + '</div>' +
      (Mock.equipment.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Type</th><th>Zone</th><th>Status</th><th>Last service</th><th>Next service</th></tr></thead>' +
          '<tbody id="equipRows">' + rows + '</tbody></table></div>'
        : '<div class="empty">No equipment listed yet — add your first machine.</div>') + '</div>';
  }

  function setEquipFilter(status, el) { _equipStatus = status; setChipOn("equipChips", el); filterEquipment(); }
  function filterEquipment() {
    var q = ((document.getElementById("equipSearch") || {}).value || "").toLowerCase();
    document.querySelectorAll("#equipRows tr").forEach(function (row) {
      var okQ = row.getAttribute("data-search").indexOf(q) !== -1;
      var okS = _equipStatus === "all" || row.getAttribute("data-status") === _equipStatus;
      row.style.display = (okQ && okS) ? "" : "none";
    });
  }

  function addEquipment() {
    if (!canManage()) { window.App.toast("Only Manager/Owner can add equipment"); return; }
    window.App.sheet(
      '<h3>Add equipment</h3>' +
      '<div class="field"><label>Name</label><input class="input" id="eqName" placeholder="e.g. Treadmill 4"></div>' +
      '<div class="field"><label>Type</label><input class="input" id="eqType" placeholder="e.g. Treadmill"></div>' +
      '<div class="field"><label>Zone</label><input class="input" id="eqZone" placeholder="e.g. Cardio floor"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.saveEquipment()">Add equipment</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function saveEquipment() {
    var name = ((document.getElementById("eqName") || {}).value || "").trim();
    var type = ((document.getElementById("eqType") || {}).value || "").trim();
    var zone = ((document.getElementById("eqZone") || {}).value || "").trim();
    if (!name) { window.App.toast("Enter a name"); return; }
    if (!type) { window.App.toast("Enter a type"); return; }
    Mock.equipment.push({
      id: "eq-" + Date.now().toString(36), name: name, type: type,
      category: "Other", zone: zone || "—", status: "available",
      lastService: "—", nextService: "—"
    });
    window.App.closeOverlay();
    window.App.toast("Equipment added — " + name);
    window.App.render();
  }

  /* ================= 14. EQUIPMENT DETAIL (D-20) ================= */
  function equipmentDetail(id) {
    var e = equipById(id);
    if (!e) {
      return pageHead("Equipment", "Item not found") +
        '<div class="card"><div class="empty">No equipment with this ID.</div>' +
        '<button class="btn btn-primary btn-block" onclick="App.go(\'#/dash/equipment\')">Back to equipment</button></div>';
    }
    var serial = "SN-313-" + e.id.replace("eq-", "").toUpperCase();
    var logs = (_equipLogs[e.id] || []).concat([
      { date: e.lastService, text: "Full service — safety check and cleaning", by: "Technician" },
      { date: "12 Oct 2026", text: "Inspection — no issues found", by: "Front Desk — Hassan" }
    ]);
    var logRows = logs.map(function (l) {
      return '<div class="list-row"><div class="grow"><b>' + esc(l.text) + '</b><div class="small muted">' + esc(l.date) + ' · ' + esc(l.by) + '</div></div></div>';
    }).join("");
    var btns = "";
    if (!isTrainer()) {
      btns += e.status === "out_of_service"
        ? '<button class="btn btn-bright" onclick="DashViews.toggleEquipStatus(\'' + e.id + '\')">Back in service</button>'
        : '<button class="btn btn-danger" onclick="DashViews.toggleEquipStatus(\'' + e.id + '\')">Mark out of service</button>';
      btns += '<button class="btn" onclick="DashViews.logService(\'' + e.id + '\')">Log service</button>';
      if (canManage()) {
        btns += '<button class="btn" onclick="DashViews.editEquipment(\'' + e.id + '\')">Edit</button>' +
          '<button class="btn btn-danger" onclick="DashViews.confirmRetire(\'' + e.id + '\')">Retire</button>';
      }
    }
    return pageHead(e.name, esc(e.type) + " · " + esc(e.zone),
        '<button class="btn btn-ghost" onclick="App.go(\'#/dash/equipment\')">‹ Equipment</button>') +
      '<div class="card"><div class="flex">' + avatar(e.name, "gold") + '<div class="grow"><h3>' + esc(e.name) + '</h3>' +
        '<p class="card-sub">Serial ' + esc(serial) + '</p></div>' + badge(e.status) + '</div>' +
        '<div class="kv"><span class="k">Type</span><span class="v">' + esc(e.type) + '</span></div>' +
        '<div class="kv"><span class="k">Zone</span><span class="v">' + esc(e.zone) + '</span></div>' +
        '<div class="kv"><span class="k">Serial</span><span class="v">' + esc(serial) + '</span></div>' +
        '<div class="kv"><span class="k">Last service</span><span class="v">' + esc(e.lastService) + '</span></div>' +
        '<div class="kv"><span class="k">Next service</span><span class="v">' + esc(e.nextService) + '</span></div>' +
        (e.reason ? '<div class="callout callout-amber mt12">' + esc(e.reason) + '</div>' : "") +
        (e.returnDate ? '<div class="callout callout-blue">Expected back: ' + esc(e.returnDate) + '</div>' : "") +
        (btns ? '<div class="flex mt16">' + btns + '</div>' : "") +
        (isTrainer() ? '<div class="callout callout-blue mt12">Trainer view — read only.</div>' : "") +
      '</div>' +
      '<div class="card"><h3>Maintenance log</h3>' + logRows + '</div>';
  }

  function toggleEquipStatus(id) {
    var e = equipById(id);
    if (!e) return;
    if (e.status === "out_of_service") {
      e.status = "available"; delete e.reason; delete e.returnDate;
      window.App.toast("Back in service — " + e.name);
    } else {
      e.status = "out_of_service";
      e.reason = "Marked out of service from dashboard — 29 Nov 2026";
      window.App.toast("Marked out of service — " + e.name);
    }
    window.App.render();
  }

  function logService(id) {
    var e = equipById(id);
    if (!e) return;
    if (!_equipLogs[id]) _equipLogs[id] = [];
    _equipLogs[id].unshift({ date: "29 Nov 2026", text: "Routine service logged", by: "Front Desk" });
    e.lastService = "29 Nov 2026";
    window.App.toast("Service logged — " + e.name);
    window.App.render();
  }

  function editEquipment(id) {
    var e = equipById(id);
    if (!e) return;
    if (!canManage()) { window.App.toast("Only Manager/Owner can edit equipment"); return; }
    var statusOpts = [["available", "Available"], ["needs_service", "Needs service"], ["out_of_service", "Out of service"], ["retired", "Retired"]]
      .map(function (s) {
        return '<option value="' + s[0] + '"' + (e.status === s[0] ? " selected" : "") + '>' + s[1] + '</option>';
      }).join("");
    window.App.sheet(
      '<h3>Edit — ' + esc(e.name) + '</h3>' +
      '<div class="field"><label>Name</label><input class="input" id="eqEditName" value="' + esc(e.name) + '"></div>' +
      '<div class="field"><label>Zone</label><input class="input" id="eqEditZone" value="' + esc(e.zone) + '"></div>' +
      '<div class="field"><label>Status</label><select class="input" id="eqEditStatus">' + statusOpts + '</select></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.saveEquipmentEdit(\'' + e.id + '\')">Save</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function saveEquipmentEdit(id) {
    var e = equipById(id);
    if (!e) return;
    var name = ((document.getElementById("eqEditName") || {}).value || "").trim();
    var zone = ((document.getElementById("eqEditZone") || {}).value || "").trim();
    var status = ((document.getElementById("eqEditStatus") || {}).value || e.status);
    if (!name) { window.App.toast("Enter a name"); return; }
    e.name = name; e.zone = zone || e.zone; e.status = status;
    if (status !== "out_of_service") delete e.reason;
    window.App.closeOverlay();
    window.App.toast("Saved");
    window.App.render();
  }

  function confirmRetire(id) {
    var e = equipById(id);
    if (!e) return;
    if (!canManage()) { window.App.toast("Only Manager/Owner can retire equipment"); return; }
    window.App.modal(
      '<h3>Retire ' + esc(e.name) + '?</h3>' +
      '<p class="muted mb12">Retired items are hidden from members and from workout plans. You can bring them back by editing the status.</p>' +
      '<button class="btn btn-danger btn-block" onclick="DashViews.doRetire(\'' + e.id + '\')">Retire equipment</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function doRetire(id) {
    var e = equipById(id);
    if (!e) return;
    e.status = "retired";
    e.reason = "Retired — 29 Nov 2026";
    window.App.closeOverlay();
    window.App.toast("Equipment retired — " + e.name);
    window.App.render();
  }

  /* ================= 15. SETTINGS (D-15/16/17 + Packages) ================= */
  function settings() {
    var g = DB.gym;
    var planRows = DB.plans.map(function (p) {
      return '<div class="list-row">' + avatar(p.name, "sm") + '<div class="grow"><b>' + esc(p.name) + '</b><div class="small muted">' +
        money(p.price) + ' / ' + esc(p.duration) + ' · ' + p.members + ' members · ' + esc(p.perks.join(", ")) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" onclick="DashViews.editPlan(\'' + p.id + '\')">Edit</button></div>';
    }).join("");
    var staffRows = DB.staff.map(function (s) {
      return '<div class="list-row">' + avatar(s.name, "sm") + '<div class="grow"><b>' + esc(s.name) + '</b><div class="small muted">' +
        esc(s.role) + ' · ' + esc(s.phone) + ' · since ' + esc(s.since) + '</div></div></div>';
    }).join("");
    var pkgCards = DB.packages.map(function (pkg) {
      var feats = pkg.features.map(function (f) { return '<div class="small">✓ ' + esc(f) + '</div>'; }).join("");
      return '<div class="card"><div class="flex-between"><h3>' + esc(pkg.name) + '</h3>' +
        (pkg.current ? '<span class="badge b-gold">Current plan</span>' : '') + '</div>' +
        '<p class="card-sub">' + esc(pkg.entry) + ' · ' + esc(pkg.price) + '</p><div class="mt12">' + feats + '</div>' +
        '<button class="btn btn-block mt12" onclick="DashViews.switchPackage(\'' + pkg.id + '\')">' +
        (pkg.current ? "Current package" : "Switch to " + esc(pkg.name)) + '</button></div>';
    }).join("");
    return pageHead("Settings", esc(C.GYM_NAME) + " · Viewing as " + roleLabel()) +
      (isTrainer() ? '<div class="callout callout-blue">Trainer view — read only.</div>' : "") +
      '<div class="seg mb16" id="settingsSeg">' +
        '<button class="on" data-tab="gym" onclick="DashViews.setSettingsTab(\'gym\', this)">Gym</button>' +
        '<button data-tab="plans" onclick="DashViews.setSettingsTab(\'plans\', this)">Plans</button>' +
        '<button data-tab="staff" onclick="DashViews.setSettingsTab(\'staff\', this)">Staff</button>' +
        '<button data-tab="packages" onclick="DashViews.setSettingsTab(\'packages\', this)">Packages</button>' +
      '</div>' +
      '<div id="set-gym"><div class="card"><h3>Gym details</h3>' +
        '<div class="field mt12"><label>Gym name</label><input class="input" id="gymName" value="' + esc(g.name) + '"></div>' +
        '<div class="field"><label>Address</label><input class="input" id="gymAddress" value="' + esc(g.address) + '"></div>' +
        '<div class="field"><label>Phone</label><input class="input" id="gymPhone" value="' + esc(g.phone) + '"></div>' +
        '<div class="field"><label>WhatsApp</label><input class="input" id="gymWhatsApp" value="' + esc(g.whatsapp) + '"></div>' +
        '<div class="field"><label>Opening hours</label><input class="input" id="gymHours" value="' + esc(g.openingHours) + '"></div>' +
        '<button class="btn btn-primary btn-block" onclick="DashViews.saveGymSettings()">Save gym settings</button></div>' +
      '<div class="card"><h3>Entry methods</h3><p class="card-sub">How members check in at the door.</p>' +
        '<label class="flex mt12"><input type="checkbox" checked onchange="App.toast(\'QR check-in is on\')"> QR check-in — fresh code in the member app</label>' +
        '<label class="flex mt12"><input type="checkbox" checked onchange="App.toast(\'NFC tap entry is on\')"> NFC tap entry — card works with a dead phone</label>' +
        '<label class="flex mt12"><input type="checkbox" onchange="DashViews.toggleFingerprint(this)"> Fingerprint terminal</label>' +
        '<div class="callout callout-amber mt12" id="fpCost" style="display:none">ZKTeco terminal ~Rs 16,000–26,500 one-time, gym buys hardware. It stores fingerprints itself and pushes check-ins to the cloud over WiFi.</div>' +
      '</div></div>' +
      '<div id="set-plans" style="display:none"><div class="card"><div class="flex-between"><h3>Plans</h3>' +
        '<button class="btn btn-primary btn-sm" onclick="DashViews.addPlan()">Add plan</button></div>' + planRows +
        '<p class="small muted mt12">Price changes apply to new sign-ups only.</p></div></div>' +
      '<div id="set-staff" style="display:none"><div class="card"><div class="flex-between"><h3>Staff</h3>' +
        '<button class="btn btn-primary btn-sm" onclick="DashViews.addStaff()">Add staff</button></div>' + staffRows + '</div></div>' +
      '<div id="set-packages" style="display:none"><div class="grid-3">' + pkgCards + '</div></div>';
  }

  function setSettingsTab(tab, el) {
    _settingsTab = tab;
    setChipOn("settingsSeg", el);
    /* seg buttons use .on, not .chip-on — fix the class swap above */
    var btns = document.querySelectorAll("#settingsSeg button");
    btns.forEach(function (b) { b.classList.remove("on"); b.classList.remove("chip-on"); });
    if (el) el.classList.add("on");
    ["gym", "plans", "staff", "packages"].forEach(function (t) {
      var d = document.getElementById("set-" + t);
      if (d) d.style.display = (t === tab) ? "block" : "none";
    });
  }

  function saveGymSettings() {
    if (isTrainer()) { window.App.toast("Trainers cannot change settings"); return; }
    var name = ((document.getElementById("gymName") || {}).value || "").trim();
    if (!name) { window.App.toast("Enter a gym name"); return; }
    window.App.toast("Gym settings saved");
  }

  function toggleFingerprint(box) {
    var note = document.getElementById("fpCost");
    if (note) note.style.display = box.checked ? "block" : "none";
    if (box.checked) window.App.toast("Fingerprint terminal — gym buys the hardware");
  }

  function editPlan(id) {
    if (!canManage()) { window.App.toast("Only Manager/Owner can edit plans"); return; }
    var p = DB.plans.find(function (x) { return x.id === id; });
    if (!p) return;
    window.App.sheet(
      '<h3>Edit — ' + esc(p.name) + '</h3><p class="muted mb12">New prices apply to new sign-ups only.</p>' +
      '<div class="field"><label>Plan name</label><input class="input" id="planName" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label>Price (' + esc(C.CURRENCY) + ' / month)</label><input class="input" id="planPrice" type="number" value="' + p.price + '"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.savePlan(\'' + p.id + '\')">Save plan</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function savePlan(id) {
    var name = ((document.getElementById("planName") || {}).value || "").trim();
    var price = Number(((document.getElementById("planPrice") || {}).value || "0"));
    if (!name) { window.App.toast("Enter a plan name"); return; }
    if (!price || price <= 0) { window.App.toast("Enter a valid price"); return; }
    window.App.closeOverlay();
    window.App.toast("Plan saved — new price applies to new sign-ups only");
  }

  function addPlan() {
    if (!canManage()) { window.App.toast("Only Manager/Owner can add plans"); return; }
    window.App.sheet(
      '<h3>Add plan</h3>' +
      '<div class="field"><label>Plan name</label><input class="input" id="newPlanName" placeholder="e.g. Plan Couple"></div>' +
      '<div class="field"><label>Price (' + esc(C.CURRENCY) + ' / month)</label><input class="input" id="newPlanPrice" type="number" placeholder="5000"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.saveNewPlan()">Add plan</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function saveNewPlan() {
    var name = ((document.getElementById("newPlanName") || {}).value || "").trim();
    var price = Number(((document.getElementById("newPlanPrice") || {}).value || "0"));
    if (!name) { window.App.toast("Enter a plan name"); return; }
    if (!price || price <= 0) { window.App.toast("Enter a valid price"); return; }
    window.App.closeOverlay();
    window.App.toast("Plan added — " + name);
  }

  function addStaff() {
    if (!canManage()) { window.App.toast("Only Manager/Owner can manage staff"); return; }
    window.App.sheet(
      '<h3>Add staff</h3>' +
      '<div class="field"><label>Name</label><input class="input" id="staffName" placeholder="Full name"></div>' +
      '<div class="field"><label>Role</label><select class="input" id="staffRole"><option>Front Desk</option><option>Trainer — Strength</option><option>Trainer — Cardio &amp; Ladies</option><option>Manager</option></select></div>' +
      '<div class="field"><label>Phone</label><input class="input" id="staffPhone" placeholder="03XX-XXXXXXX"></div>' +
      '<button class="btn btn-primary btn-block" onclick="DashViews.saveStaff()">Add staff</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }

  function saveStaff() {
    var name = ((document.getElementById("staffName") || {}).value || "").trim();
    var phone = ((document.getElementById("staffPhone") || {}).value || "").trim();
    if (!name) { window.App.toast("Enter a name"); return; }
    if (phone.replace(/\D/g, "").length < 10) { window.App.toast("Enter a valid phone number"); return; }
    window.App.closeOverlay();
    window.App.toast("Staff member added — invite sent");
  }

  function switchPackage(id) {
    var pkg = DB.packages.find(function (x) { return x.id === id; });
    if (!pkg) return;
    if (pkg.current) { window.App.toast("Already on the " + pkg.name + " package"); return; }
    window.App.toast("Switched to " + pkg.name + " — billing updated");
  }

  /* ================= 16. MORE (tab bar overflow) ================= */
  function more() {
    var openCount = Mock.issues.filter(function (i) { return i.status === "open"; }).length;
    function row(label, sub, goTo, extra) {
      return '<button class="list-row" onclick="App.go(\'' + goTo + '\')"><div class="grow"><div class="bold">' + esc(label) + '</div>' +
        (sub ? '<div class="small muted">' + esc(sub) + '</div>' : '') + '</div>' + (extra || '') + '<span class="chev">›</span></button>';
    }
    var roles = ["owner", "manager", "frontdesk", "trainer"].map(function (r) {
      return '<option value="' + r + '"' + (Mock.role === r ? " selected" : "") + ">" + r[0].toUpperCase() + r.slice(1) + "</option>";
    }).join("");
    return pageHead("More", esc(C.GYM_NAME) + " · Viewing as " + roleLabel()) +
      '<div class="card">' +
      row("Inside now", Mock.insideNow.length + " members in the gym right now", "#/dash/live") +
      row("Renewals", "Expiring in the next 7 days, or in grace", "#/dash/renewals") +
      row("Issues", openCount + " open · oldest open first", "#/dash/issues", openCount ? '<span class="badge b-red">' + openCount + ' open</span>' : "") +
      row("Equipment", Mock.equipment.length + " items", "#/dash/equipment") +
      row("Reports", "Drift, attendance and revenue", "#/dash/reports") +
      row("Settings", "Gym details, plans, staff, packages", "#/dash/settings") + "</div>" +
      '<div class="card"><div class="field"><label>View as role</label><select class="input" onchange="App.setRole(this.value)">' + roles + "</select>" +
      '<p class="small muted mt8">Trainer sees assigned members read-only. Front Desk can scan, check in and take cash, but cannot change prices.</p></div></div>' +
      '<div class="card"><div class="list-row"><div class="grow"><div class="bold">Dark mode</div>' +
      '<div class="small muted">Easier on the eyes at night</div></div>' +
      '<span class="toggle"><input type="checkbox" id="themeToggle"' + (Mock.theme === "dark" ? " checked" : "") + ' onchange="App.toggleTheme()"><span class="track"></span></span></div></div>' +
      '<button class="btn btn-ghost btn-block" onclick="App.go(\'#/\')">Back to member app</button>';
  }

  /* ---------- mount (runs after render) ---------- */
  function mount(route, id) {
    if (route === "settings" && _settingsTab && _settingsTab !== "gym") {
      var btn = document.querySelector('#settingsSeg button[data-tab="' + _settingsTab + '"]');
      setSettingsTab(_settingsTab, btn);
    }
  }

  /* ---------- export ---------- */
  window.DashViews = {
    home: home,
    scanner: scanner,
    live: live,
    members: members,
    memberDetail: memberDetail,
    addMember: addMember,
    payments: payments,
    paymentDetail: paymentDetail,
    renewals: renewals,
    issues: issues,
    issueDetail: issueDetail,
    reports: reports,
    equipment: equipment,
    equipmentDetail: equipmentDetail,
    settings: settings,
    more: more,
    mount: mount,
    /* actions used by inline onclick handlers */
    doScan: doScan,
    codeUsed: codeUsed,
    syncNow: syncNow,
    openManualCheckin: openManualCheckin,
    filterManual: filterManual,
    pickManual: pickManual,
    verifyManualOtp: verifyManualOtp,
    submitManualCheckin: submitManualCheckin,
    markOut: markOut,
    openInsideMember: openInsideMember,
    setMemberFilter: setMemberFilter,
    filterMembers: filterMembers,
    checkInMember: checkInMember,
    openRenew: openRenew,
    confirmRenew: confirmRenew,
    openFreeze: openFreeze,
    submitFreeze: submitFreeze,
    openEditMember: openEditMember,
    saveEditMember: saveEditMember,
    confirmDeactivate: confirmDeactivate,
    doDeactivate: doDeactivate,
    createMember: createMember,
    setPayFilter: setPayFilter,
    filterPayments: filterPayments,
    setPaymentStatus: setPaymentStatus,
    recordCash: recordCash,
    setIssueFilter: setIssueFilter,
    filterIssues: filterIssues,
    sendIssueReply: sendIssueReply,
    setIssueStatus: setIssueStatus,
    setEquipFilter: setEquipFilter,
    filterEquipment: filterEquipment,
    addEquipment: addEquipment,
    saveEquipment: saveEquipment,
    toggleEquipStatus: toggleEquipStatus,
    logService: logService,
    editEquipment: editEquipment,
    saveEquipmentEdit: saveEquipmentEdit,
    confirmRetire: confirmRetire,
    doRetire: doRetire,
    setSettingsTab: setSettingsTab,
    saveGymSettings: saveGymSettings,
    toggleFingerprint: toggleFingerprint,
    editPlan: editPlan,
    savePlan: savePlan,
    addPlan: addPlan,
    saveNewPlan: saveNewPlan,
    addStaff: addStaff,
    saveStaff: saveStaff,
    switchPackage: switchPackage,
    _settingsTab: _settingsTab
  };
})();
