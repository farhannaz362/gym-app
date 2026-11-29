/* GymApp — member app views. Plain classic script, no modules, no build step.
   Every function returns an HTML string. mount(route, id) runs after render.
   App name / gym / currency come from window.CONFIG only — never hardcoded here. */
(function () {
  var C = window.CONFIG, DB = window.DB, Mock = window.Mock;
  /* app.js loads AFTER this file, so resolve window.App lazily at call time. */
  var App = new Proxy({}, { get: function (t, k) { return window.App ? window.App[k] : undefined; } });
  var workoutTimer = null, workoutSeconds = 0;

  function esc(s) { return App.esc(s); }
  function money(n) { return App.money(n); }
  function hero() { return DB.hero; }
  function streak() { return Mock.heroStreak; }

  function head(title, sub) {
    return '<div class="screen-head"><h1>' + esc(title) + '</h1>' +
      (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>';
  }
  function back(to, label) {
    return '<button class="back-link" onclick="App.go(\'' + to + '\')">‹ ' + esc(label || 'Back') + '</button>';
  }
  function segBtn(label, on, onclick) {
    return '<button class="' + (on ? 'on' : '') + '" onclick="' + onclick + '">' + esc(label) + '</button>';
  }

  /* ---------- shared small builders ---------- */
  function weekStripHTML() {
    return '<div class="week-strip">' + DB.weekStrip.map(function (d) {
      var cls = 'day-cell' + (d.trained ? ' done' : '') + (d.today ? ' today' : '');
      return '<div class="' + cls + '"><div class="dow">' + esc(d.day) + '</div>' +
        '<div class="dnum">' + d.date + '</div></div>';
    }).join('') + '</div>';
  }
  function heatmapHTML() {
    return '<div class="heatmap">' + DB.heatmap.map(function (v) {
      return '<i class="l' + Math.max(0, Math.min(4, v)) + '"></i>';
    }).join('') + '</div>';
  }
  function equipmentNote(libEquipment) {
    var out = null, need = null;
    Mock.equipment.forEach(function (eq) {
      if (eq.name === libEquipment || eq.type === libEquipment) {
        if (eq.status === 'out_of_service') out = eq;
        if (eq.status === 'needs_service') need = eq;
      }
    });
    if (out) return { kind: 'out', text: 'Unavailable — ' + out.name + ' is out of service' + (out.reason ? ': ' + out.reason : '') };
    if (need) return { kind: 'need', text: 'Heads up — ' + need.name + ' needs service' + (need.reason ? ': ' + need.reason : '') };
    return null;
  }
  function libraryRow(ex) {
    var note = equipmentNote(ex.equipment);
    var unavailable = note && note.kind === 'out';
    var addBtn = unavailable
      ? '<button class="btn btn-sm" disabled>Unavailable</button>'
      : '<button class="btn btn-sm btn-ghost" onclick="MemberViews.addExercise(\'' + esc(ex.name).replace(/'/g, '') + '\')">Add to plan</button>';
    return '<div class="list-row" data-name="' + esc(ex.name.toLowerCase()) + '" data-muscle="' + esc(ex.muscle.toLowerCase()) + '">' +
      '<div class="grow"><div class="bold">' + esc(ex.name) + '</div>' +
      '<div class="small muted">' + esc(ex.equipment) + ' · ' + esc(ex.level) + '</div>' +
      (note ? '<div class="small ' + (note.kind === 'out' ? 'bold' : '') + '" style="color:' + (note.kind === 'out' ? 'var(--coral)' : 'var(--amber)') + '">' + esc(note.text) + '</div>' : '') +
      '</div><span class="chip">' + esc(ex.muscle) + '</span>' + addBtn + '</div>';
  }
  function renderLibrary(q) {
    var list = document.getElementById('exList');
    if (!list) return;
    q = (q || '').toLowerCase();
    var rows = DB.exerciseLibrary.filter(function (ex) {
      return !q || ex.name.toLowerCase().indexOf(q) !== -1 || ex.muscle.toLowerCase().indexOf(q) !== -1;
    });
    list.innerHTML = rows.length ? rows.map(libraryRow).join('')
      : '<div class="empty"><span class="big-ico">' + App.icon('search') + '</span><p>No exercises match that search.</p><button class="btn btn-ghost btn-sm mt8" onclick="MemberViews.filterExercises(\'\');document.getElementById(\'exSearch\').value=\'\'">Clear search</button></div>';
  }
  function parseSets(setsStr) {
    var m = String(setsStr || '').match(/(\d+)\s*[×x]\s*(\d+)/);
    return m ? { count: parseInt(m[1], 10), reps: parseInt(m[2], 10) } : { count: 3, reps: 10 };
  }
  function routineVolume(r) {
    var total = 0;
    r.exercises.forEach(function (ex) {
      var p = parseSets(ex.sets);
      total += (ex.weight || 0) * p.reps * p.count;
    });
    return total;
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }
  function fixedAhmedPayment() {
    return { id: 'GYM-20261128-0137', member: 'Ahmed', amount: 5000, method: 'Easypaisa', trx: 'EP-55187741', status: 'paid', date: '28 Nov 2026, 12:48', by: 'Front Desk' };
  }
  function allAhmedPayments() {
    var mine = Mock.payments.filter(function (p) { return p.member === 'Ahmed'; });
    var fixed = fixedAhmedPayment();
    if (!mine.some(function (p) { return p.id === fixed.id; })) mine.push(fixed);
    return mine;
  }

  /* ---------- 1. login ---------- */
  function login() {
    return head(C.APP_NAME, C.GYM_NAME + ' · Member login') +
      '<div class="card"><div class="center mb16">' +
      '<div class="avatar gold" style="width:64px;height:64px;font-size:26px;margin:0 auto">' + esc(C.APP_NAME.slice(0, 2).toUpperCase()) + '</div>' +
      '<h3 class="mt12">Welcome back</h3><p class="small muted">Log in with your phone number.</p></div>' +
      '<div class="field"><label>Phone number</label>' +
      '<input class="input" id="loginPhone" type="tel" value="+92 " placeholder="+92 300 1234567"></div>' +
      '<button class="btn btn-primary btn-block" id="sendOtpBtn" onclick="App.sendOtp()">Send OTP</button>' +
      '<div id="otpStep" style="display:none" class="mt16">' +
      '<div class="field"><label>Enter the 6-digit code</label><div class="otp-row">' +
      [0, 1, 2, 3, 4, 5].map(function (i) {
        return '<input class="input" type="text" inputmode="numeric" maxlength="1" oninput="MemberViews.otpMove(this,' + i + ')">';
      }).join('') + '</div></div>' +
      '<button class="btn btn-bright btn-block" onclick="App.verifyOtp()">Verify &amp; log in</button></div>' +
      '<p class="small muted center mt12">Demo OTP is <b>123456</b> — any phone number works in this mock.</p></div>' +
      '<button class="btn btn-ghost btn-block" onclick="App.loginPassword()">Login with password instead</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/join\')">Join with invite code</button>';
  }

  /* ---------- 2. join ---------- */
  function join() {
    return head('Join ' + C.GYM_NAME, 'Ask Front Desk for an invite code if you do not have one.') +
      '<div class="card">' +
      '<div class="field"><label>Invite code</label><input class="input" id="inviteCode" placeholder="e.g. GYM-313"></div>' +
      '<div class="field"><label>Phone number</label><input class="input" id="joinPhone" type="tel" value="+92 " placeholder="+92 300 1234567"></div>' +
      '<div class="field"><label>Your name</label><input class="input" id="joinName" placeholder="Your full name"></div>' +
      '<button class="btn btn-primary btn-block" onclick="App.joinSubmit()">Join the gym</button>' +
      '<p class="small muted center mt12">Demo invite code is <b>GYM-313</b>.</p></div>' +
      '<button class="btn btn-ghost btn-block" onclick="App.go(\'#/login\')">Already a member? Log in</button>';
  }

  /* ---------- 3. home ---------- */
  function home() {
    var h = hero();
    return '<div class="flex-between"><div><div class="screen-head" style="padding-bottom:0"><h1>Good morning, Ahmed</h1>' +
      '<div class="sub">' + esc(C.TODAY) + ' · ' + esc(C.GYM_NAME) + '</div></div></div>' +
      '<button class="btn btn-ghost btn-sm" onclick="App.go(\'#/notifications\')"><span class="ico-inline">' + App.icon('bell') + '</span>Notifications</button></div>' +
      '<div class="card mt12"><div class="flex-between"><span class="chip chip-on">' + esc(h.plan) + '</span>' +
      App.statusBadge(h.status) + '</div>' + weekStripHTML() +
      '<div class="rings mt12">' +
      '<div>' + App.ringHTML(h.checkinsThisWeek, h.sessionsPerWeek, 'var(--accent)', h.checkinsThisWeek + '/' + h.sessionsPerWeek) + '<div class="ring-label">Check-ins</div><div class="ring-sub">this week</div></div>' +
      '<div>' + App.ringHTML(streak(), 15, 'var(--gold)', String(streak())) + '<div class="ring-label">Streak</div><div class="ring-sub">days in a row</div></div>' +
      '<div>' + App.ringHTML(h.workoutMinutes, h.workoutMinutesGoal, 'var(--ring-grey)', String(h.workoutMinutes)) + '<div class="ring-label">Minutes</div><div class="ring-sub">of ' + h.workoutMinutesGoal + ' this month</div></div>' +
      '</div>' +
      '<p class="small muted center mt8">2 of 3 sessions left this week — one more and the week is yours.</p></div>' +
      '<button class="next-card" onclick="App.go(\'#/workout/pull\')"><span class="tag">Today · Rest day</span>' +
      '<h3>Pull Day</h3><p>Next session · Wednesday · 5 exercises</p><span class="play">' + App.icon('play', true) + '</span></button>' +
      '<div class="card"><div class="flex-between"><h3>Monthly challenge</h3><span class="bold">6 / 11</span></div>' +
      '<p class="card-sub">Workouts this month — 5 more to finish November.</p>' +
      '<div class="progress gold mt8"><i style="width:55%"></i></div></div>' +
      '<button class="card card-click" onclick="App.go(\'#/stats\')"><div class="flex-between"><div><h3>Body weight</h3>' +
      '<p class="card-sub">78.7 kg · goal 77 kg — 1.7 kg to go</p></div><span class="bold">78.7 kg ›</span></div></button>' +
      '<div class="card"><div class="flex-between"><div><h3>' + esc(h.plan) + '</h3>' +
      '<p class="card-sub">Expires 4 Dec 2026 · ' + h.daysLeft + ' days left</p></div>' +
      App.statusBadge(h.status) + '</div>' +
      '<button class="btn btn-primary btn-block mt12" onclick="App.go(\'#/pay\')">Renew — ' + money(h.planPrice) + '</button></div>' +
      '<div class="flex"><button class="btn btn-ghost grow" onclick="App.go(\'#/issues\')">Report an issue</button>' +
      '<button class="btn btn-ghost grow" onclick="App.go(\'#/equipment\')">Our equipment</button></div>';
  }

  /* ---------- 4. pass ---------- */
  function pass() {
    var h = hero();
    var checked = Mock.heroCheckedIn
      ? '<div class="callout callout-green">Checked in today at 07:02 — streak ' + streak() + ' days. Keep it going!</div>' : '';
    return head('My Pass', esc(C.GYM_NAME) + ' · Show this at reception') +
      '<div class="center"><div class="qr-box" onclick="App.refreshQr()"><canvas id="qrCanvas" width="212" height="212"></canvas></div>' +
      '<div class="countdown" id="qrCountdown">Refreshes in <b>30s</b> — tap the code to refresh now</div>' +
      '<div id="qrToken" class="small muted center mt8">Code —</div></div>' +
      '<div class="card mt16 center"><div class="avatar gold" style="margin:0 auto">A</div>' +
      '<h3 class="mt8">Ahmed</h3><p class="small muted">' + esc(h.plan) + ' · Member 313-0042</p>' +
      '<p class="small muted">Expires 4 Dec 2026</p></div>' +
      checked +
      '<div class="callout callout-amber">Expires in 5 days — renew now to keep checking in without a break.</div>' +
      '<button class="btn btn-primary btn-block" onclick="App.go(\'#/pay\')">Renew — ' + money(h.planPrice) + '</button>' +
      '<button class="btn btn-bright btn-block mt8" onclick="App.checkInDemo()">Simulate a scan at reception</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="MemberViews.showExpiredPass()">Preview expired state</button>' +
      '<p class="small muted center mt12">A fresh code is generated every 30 seconds. The scanner reads it even if your phone is offline.</p>';
  }

  /* ---------- 5. workouts ---------- */
  function workouts() {
    return head('Workouts', 'Built only from equipment your gym actually has.') +
      '<div class="seg mb12"><button class="on" id="segSchedule" onclick="MemberViews.switchWorkouts(\'schedule\')">Schedule</button>' +
      '<button id="segRoutines" onclick="MemberViews.switchWorkouts(\'routines\')">Routines</button></div>' +
      '<div id="ws-schedule"><div class="card"><h3>This week</h3>' +
      DB.routines.map(function (r) {
        return '<button class="list-row" onclick="App.go(\'#/workout/' + r.id + '\')"><div class="grow"><div class="bold">' + esc(r.name) + '</div>' +
          '<div class="small muted">' + esc(r.day) + ' · ' + r.exercises.length + ' exercises</div></div><span class="chev">›</span></button>';
      }).join('') +
      '<div class="list-row"><div class="grow"><div class="bold">Rest days</div><div class="small muted">Tue · Thu · Sat · Sun — tap a rest day to plan</div></div>' +
      '<button class="btn btn-sm btn-ghost" onclick="App.toast(\'Rest day — plan it from Routines\')">Plan</button></div></div></div>' +
      '<div id="ws-routines" style="display:none">' +
      '<div class="card"><h3>Load a starter plan</h3><p class="card-sub">One tap, ready to train.</p>' +
      DB.starterPlans.map(function (p) {
        return '<div class="list-row"><div class="grow"><div class="bold">' + esc(p.name) + ' · ' + esc(p.days) + '</div>' +
          '<div class="small muted">' + esc(p.desc) + '</div><div class="small muted">' + p.routine.map(esc).join(' · ') + '</div></div>' +
          '<button class="btn btn-sm btn-primary" onclick="App.loadStarter(\'' + p.id + '\')">Load</button></div>';
      }).join('') + '</div>' +
      '<div class="card"><h3>My routines</h3>' +
      DB.routines.map(function (r) {
        return '<div class="list-row"><div class="grow"><div class="bold">' + esc(r.name) + '</div>' +
          '<div class="small muted">' + esc(r.day) + ' · ' + r.exercises.length + ' exercises</div></div>' +
          '<button class="btn btn-sm btn-bright" onclick="App.go(\'#/workout/' + r.id + '\')">Start</button></div>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Exercise library</h3><p class="card-sub">Search by name or muscle.</p>' +
      '<div class="field mt8"><input class="input" id="exSearch" placeholder="Search exercises…" oninput="MemberViews.filterExercises(this.value)"></div>' +
      '<div class="chip-row mb8"><button class="chip" onclick="MemberViews.filterExercises(\'chest\')">Chest</button>' +
      '<button class="chip" onclick="MemberViews.filterExercises(\'back\')">Back</button>' +
      '<button class="chip" onclick="MemberViews.filterExercises(\'legs\')">Legs</button>' +
      '<button class="chip" onclick="MemberViews.filterExercises(\'\')">All</button></div>' +
      '<div id="exList">' + DB.exerciseLibrary.map(libraryRow).join('') + '</div></div></div>';
  }

  /* ---------- 6. workout player ---------- */
  function workout(id) {
    var r = DB.routines.find(function (x) { return x.id === id; }) || DB.routines[0];
    var totalSets = 0;
    r.exercises.forEach(function (ex) { totalSets += parseSets(ex.sets).count; });
    var volume = routineVolume(r);
    var html = back('#/workouts', 'Workouts') + head(r.name, esc(r.day) + ' · ' + r.exercises.length + ' exercises · ' + totalSets + ' sets') +
      '<div class="card"><div class="flex-between"><div><div class="small muted">Elapsed</div><div class="stat-num" id="workoutTimer">00:00</div></div>' +
      '<div class="center"><div class="small muted">Sets done</div><div class="stat-num"><span id="setsDone">0</span> / ' + totalSets + '</div></div>' +
      '<div class="center"><div class="small muted">Volume</div><div class="stat-num">' + volume.toLocaleString('en-PK') + ' kg</div></div></div>' +
      '<div class="progress mt12"><i id="workoutProgress" style="width:0%"></i></div></div>';
    r.exercises.forEach(function (ex, ei) {
      var p = parseSets(ex.sets);
      html += '<div class="card"><div class="flex-between"><div><h3>' + esc(ex.name) + (ex.pr ? ' <span class="badge b-gold">PR</span>' : '') + '</h3>' +
        '<p class="card-sub">' + esc(ex.sets) + ' · ' + esc(ex.muscle) + '</p></div></div>' +
        '<p class="small muted mt8">Last time: ' + esc(ex.last) + '<br>Next time: ' + esc(ex.next) + '</p>';
      for (var s = 0; s < p.count; s++) {
        html += '<div class="set-row"><span class="n">' + (s + 1) + '</span>' +
          '<div class="grow"><div class="flex"><div class="stepper">' +
          '<button onclick="MemberViews.bump(this,-2.5,\'w\')">−</button><span class="set-w">' + ex.weight + ' kg</span>' +
          '<button onclick="MemberViews.bump(this,2.5,\'w\')">+</button></div>' +
          '<div class="stepper"><button onclick="MemberViews.bump(this,-1,\'r\')">−</button><span class="set-r">' + p.reps + ' reps</span>' +
          '<button onclick="MemberViews.bump(this,1,\'r\')">+</button></div></div></div>' +
          '<button class="check" onclick="MemberViews.toggleSet(this)">✓</button></div>';
      }
      if (ex.name.indexOf('Bench Press') !== -1) {
        html += '<p class="small muted mt8">Plate maths: 60 kg bench = 20 kg per side on a 20 kg bar.</p>';
      }
      html += '</div>';
    });
    html += '<button class="btn btn-ghost btn-block" onclick="MemberViews.restSheet()">Rest timer — 1:30</button>' +
      '<button class="btn btn-primary btn-block mt8" onclick="MemberViews.finishSheet(\'' + r.id + '\')">Finish workout</button>';
    return html;
  }

  /* ---------- 7. meals ---------- */
  function meals() {
    var plans = DB.meals.plans;
    return head('Meal plans', 'High-protein desi meals, made for a Pakistani kitchen.') +
      '<div class="seg mb12">' + plans.map(function (p, i) {
        return segBtn(p.name, i === 0, 'MemberViews.pickMeal(\'' + p.id + '\',this)');
      }).join('') + '</div>' +
      '<div class="card center"><div class="stat-num" id="mealKcal">' + esc(plans[0].kcal) + '</div>' +
      '<div class="stat-label" id="mealProtein">' + esc(plans[0].protein) + ' per day</div>' +
      '<p class="small muted mt8" id="mealDesc">' + esc(plans[0].desc) + '</p></div>' +
      '<div class="card"><h3>Today\'s meals</h3>' +
      DB.meals.today.map(function (m) {
        return '<div class="list-row"><div class="grow"><div class="bold">' + esc(m.name) + '</div>' +
          '<div class="small muted">' + esc(m.meal) + ' · ' + esc(m.detail) + '</div></div>' +
          '<div class="center"><div class="bold">' + m.kcal + ' kcal</div><div class="small muted">' + esc(m.protein) + ' protein</div></div>' +
          '<button class="btn btn-sm btn-ghost" onclick="App.toast(\'Swapped — a similar meal is on its way (mock)\')">Swap</button></div>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Grocery list</h3><p class="card-sub">For this week\'s plan.</p>' +
      DB.meals.grocery.map(function (g) {
        return '<div class="list-row"><div class="grow">' + esc(g) + '</div><button class="btn btn-sm btn-ghost" onclick="App.toast(\'Ticked off (mock)\')">✓</button></div>';
      }).join('') + '</div>';
  }

  /* ---------- 8. stats ---------- */
  function stats() {
    var bars = [
      { h: 45, cls: '' }, { h: 0, cls: 'dim' }, { h: 70, cls: '' }, { h: 0, cls: 'dim' },
      { h: 85, cls: 'gold' }, { h: 20, cls: '' }, { h: 60, cls: '' }
    ];
    var lifts = [
      ['Chest', '8 / 10–20'], ['Back', '6 / 10–20'], ['Legs', '9 / 10–20'],
      ['Shoulders', '5 / 6–16'], ['Arms', '4 / 6–16']
    ];
    return head('Stats', 'Your training, at a glance.') +
      '<div class="seg mb12">' +
      segBtn('Overview', true, 'MemberViews.switchStats(\'overview\',this)') +
      segBtn('Body', false, 'MemberViews.switchStats(\'body\',this)') +
      segBtn('Lifts', false, 'MemberViews.switchStats(\'lifts\',this)') +
      segBtn('Effort', false, 'MemberViews.switchStats(\'effort\',this)') + '</div>' +
      '<div id="st-overview"><div class="card"><h3>Volume this week</h3><p class="card-sub">Mon–Sun · heaviest day was Friday.</p>' +
      '<div class="bar-chart">' + bars.map(function (b) {
        return '<div class="bar ' + b.cls + '" style="height:' + Math.max(4, b.h) + '%"></div>';
      }).join('') + '</div></div>' +
      '<div class="card"><h3>Activity</h3><p class="card-sub">Check-in days over the last weeks.</p>' + heatmapHTML() + '</div>' +
      '<div class="card"><div class="flex-between"><h3>Monthly challenge</h3><span class="bold">6 / 11</span></div>' +
      '<div class="progress gold mt8"><i style="width:55%"></i></div><p class="small muted mt8">5 more workouts to finish November.</p></div>' +
      '<div class="card"><h3>Badges</h3><div class="chip-row mt8"><span class="chip chip-on">12-day streak</span>' +
      '<span class="chip">Early bird</span><span class="chip">6 workouts</span><span class="chip">15-day badge: 3 to go</span></div></div></div>' +
      '<div id="st-body" style="display:none"><div class="card"><div class="flex-between"><div><h3>Body weight</h3>' +
      '<p class="card-sub">Goal 77 kg — 1.7 kg to go</p></div><span class="stat-num">78.7 kg</span></div>' +
      '<div class="progress mt8"><i style="width:72%"></i></div></div>' +
      '<div class="card"><h3>Measurements</h3>' +
      '<div class="kv"><span class="k">Chest</span><span class="v">102 cm</span></div>' +
      '<div class="kv"><span class="k">Waist</span><span class="v">86 cm</span></div>' +
      '<div class="kv"><span class="k">Arms</span><span class="v">38 cm</span></div>' +
      '<div class="kv"><span class="k">Thighs</span><span class="v">58 cm</span></div></div></div>' +
      '<div id="st-lifts" style="display:none"><div class="card"><h3>Weekly sets vs target</h3><p class="card-sub">Sets per muscle, this week.</p>' +
      lifts.map(function (l) {
        return '<div class="kv"><span class="k">' + esc(l[0]) + '</span><span class="v">' + esc(l[1]) + ' sets</span></div>';
      }).join('') + '<div class="callout callout-blue mt12">Not trained: Calves — add a calf day or a finisher.</div></div>' +
      '<div class="card"><h3>Personal records</h3>' +
      '<div class="kv"><span class="k">Bench Press</span><span class="v">60 kg × 8</span></div>' +
      '<div class="kv"><span class="k">Deadlift</span><span class="v">100 kg × 5</span></div>' +
      '<div class="kv"><span class="k">Back Squat</span><span class="v">80 kg × 8</span></div></div></div>' +
      '<div id="st-effort" style="display:none"><div class="card"><h3>Effort</h3>' +
      '<div class="kv"><span class="k">Average RIR</span><span class="v">2.5 reps in reserve</span></div>' +
      '<div class="kv"><span class="k">Effort per set</span><span class="v">Hard, not maximal</span></div>' +
      '<p class="small muted mt8">Most sets finish 2–3 reps short of failure — the sweet spot for steady progress without burnout.</p></div></div>' +
      '<button class="btn btn-primary btn-block mt12" onclick="App.exportPdf()">Create PDF report</button>';
  }

  /* ---------- 9. profile ---------- */
  function profile() {
    var h = hero();
    function row(label, sub, goTo) {
      return '<button class="list-row" onclick="App.go(\'' + goTo + '\')"><div class="grow"><div class="bold">' + esc(label) + '</div>' +
        (sub ? '<div class="small muted">' + esc(sub) + '</div>' : '') + '</div><span class="chev">›</span></button>';
    }
    return head('Profile', esc(C.GYM_NAME)) +
      '<div class="card center"><div class="avatar gold" style="width:64px;height:64px;font-size:26px;margin:0 auto">A</div>' +
      '<h3 class="mt8">Ahmed</h3><p class="small muted">' + esc(h.phone) + ' · Member 313-0042</p>' +
      '<p class="small muted">Trainer: ' + esc(h.trainer) + '</p></div>' +
      '<button class="card card-click" onclick="App.go(\'#/membership\')"><div class="flex-between"><div><h3>' + esc(h.plan) + '</h3>' +
      '<p class="card-sub">Expires 4 Dec 2026 · ' + h.daysLeft + ' days left</p></div>' + App.statusBadge(h.status) + '</div></button>' +
      '<div class="card">' +
      row('Attendance history', 'Every check-in, with your streak', '#/attendance') +
      row('My Issues', 'Reports and replies from the gym', '#/issues') +
      row('Our Equipment', 'Machines at ' + C.GYM_NAME, '#/equipment') +
      row('Notifications', 'Expiry, payments and streaks', '#/notifications') +
      row('Settings', 'Theme, language, streak strictness', '#/settings') + '</div>' +
      '<button class="btn btn-ghost btn-block" onclick="App.toast(\'Logged out — see you soon, Ahmed\');App.go(\'#/login\')">Log out</button>';
  }

  /* ---------- 10. membership ---------- */
  function membership() {
    var h = hero();
    return back('#/profile', 'Profile') + head('Membership', esc(C.GYM_NAME)) +
      '<div class="card"><div class="flex-between"><h3>' + esc(h.plan) + '</h3>' + App.statusBadge(h.status) + '</div>' +
      '<div class="kv"><span class="k">Price</span><span class="v">' + money(h.planPrice) + ' / month</span></div>' +
      '<div class="kv"><span class="k">Duration</span><span class="v">1 month</span></div>' +
      '<div class="kv"><span class="k">Started</span><span class="v">1 Nov 2026</span></div>' +
      '<div class="kv"><span class="k">Expires</span><span class="v">4 Dec 2026</span></div>' +
      '<div class="kv"><span class="k">Days left</span><span class="v">' + h.daysLeft + ' days</span></div></div>' +
      '<div class="callout callout-blue">5-day grace after expiry — you can still check in while you sort payment, then renew to keep your streak.</div>' +
      '<button class="btn btn-primary btn-block" onclick="App.go(\'#/pay\')">Renew — ' + money(h.planPrice) + '</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/freeze\')">Freeze membership</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/payments\')">Payment history</button>';
  }

  /* ---------- 11. pay ---------- */
  function pay() {
    var h = hero();
    return back('#/membership', 'Membership') + head('Renew membership', 'Keep your streak and your plan.') +
      '<div class="card"><div class="flex-between"><h3>' + esc(h.plan) + '</h3><span class="stat-num">' + money(h.planPrice) + '</span></div>' +
      '<div class="kv"><span class="k">New period</span><span class="v">5 Dec 2026 – 4 Jan 2027</span></div>' +
      '<div class="kv"><span class="k">Duration</span><span class="v">1 month</span></div>' +
      '<div class="kv"><span class="k">Gym</span><span class="v">' + esc(C.GYM_NAME) + '</span></div></div>' +
      '<p class="small muted mb8">Choose how to pay:</p>' +
      '<button class="btn btn-primary btn-block" onclick="App.renew(\'jazzcash\')">JazzCash</button>' +
      '<button class="btn btn-primary btn-block mt8" onclick="App.renew(\'easypaisa\')">Easypaisa</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.renew(\'cash\')">Cash at gym</button>' +
      '<p class="small muted center mt12">Wallet payments need the TRX ID — Front Desk approves them, usually within an hour.</p>';
  }

  /* ---------- 12. payments ---------- */
  function payments() {
    var list = allAhmedPayments();
    var rows = list.map(function (p) {
      return '<button class="card card-click" onclick="MemberViews.showPayment(\'' + p.id + '\')"><div class="flex-between"><div><div class="bold">' + money(p.amount) + ' · ' + esc(p.method) + '</div>' +
        '<div class="small muted">' + esc(p.id) + ' · ' + esc(p.date) + '</div></div>' + App.statusBadge(p.status) + '</div></button>';
    }).join('');
    return back('#/membership', 'Membership') + head('Payment history', 'Receipts for Plan Gold.') +
      (list.length ? rows : '<div class="empty"><p>No payments yet.</p>' +
      '<button class="btn btn-primary mt12" onclick="App.go(\'#/pay\')">Renew now</button></div>');
  }

  /* ---------- 13. attendance ---------- */
  function attendance() {
    return back('#/profile', 'Profile') + head('Attendance history', 'Streak: ' + streak() + ' days in a row.') +
      '<div class="card"><h3>Activity</h3>' + heatmapHTML() + '</div>' +
      '<div class="card">' + DB.attendance.map(function (a) {
        return '<div class="list-row"><div class="grow"><div class="bold">' + esc(a.date) + '</div>' +
          '<div class="small muted">' + esc(a.method) + (a.time !== '—' ? ' · ' + esc(a.time) : '') + '</div></div>' +
          '<span class="badge b-gold">' + a.streak + ' days</span></div>';
      }).join('') + '</div>';
  }

  /* ---------- 14. issues ---------- */
  function issues() {
    var mine = Mock.issues.filter(function (i) { return i.member === 'Ahmed'; });
    return head('My Issues', 'The gym replies within 24 hours.') +
      '<button class="btn btn-primary btn-block mb12" onclick="MemberViews.toggleIssueForm()">Report an issue</button>' +
      '<div id="issueForm" class="card" style="display:none"><div class="field"><label>Category</label>' +
      '<select class="input" id="issueCat"><option>Equipment</option><option>Payment</option><option>Membership</option>' +
      '<option>Cleanliness</option><option>Trainer</option><option>App</option></select></div>' +
      '<div class="field"><label>Description <span class="muted" id="issueCount">0 / 500</span></label>' +
      '<textarea class="input" id="issueDesc" maxlength="500" placeholder="What happened? Where, and when?" oninput="MemberViews.updateIssueCount()"></textarea></div>' +
      '<div class="flex"><button class="btn btn-ghost grow" onclick="App.toast(\'Photo attach is a mock\')">Add a photo</button>' +
      '<button class="btn btn-primary grow" onclick="App.submitIssue()">Submit</button></div></div>' +
      '<div class="card"><h3>My reports</h3>' + (mine.length ? mine.map(function (i) {
        return '<div class="list-row"><div class="grow"><div class="bold">' + esc(i.title) + '</div>' +
          '<div class="small muted">' + esc(i.id) + ' · ' + esc(i.category) + ' · ' + esc(i.age) + '</div>' +
          '<div class="small muted">' + esc(i.desc) + '</div>' +
          (i.replies || []).map(function (r) {
            return '<div class="callout callout-blue mt8"><b>' + esc(r.by) + ':</b> ' + esc(r.text) + ' <span class="small muted">' + esc(r.time) + '</span></div>';
          }).join('') + '</div>' + App.statusBadge(i.status) + '</div>';
      }).join('') : '<div class="empty"><p>No issues yet — good news.</p></div>') + '</div>';
  }

  /* ---------- 15. equipment ---------- */
  function equipment() {
    var cats = ['Cardio', 'Strength machines', 'Free weights'];
    var html = head('Our Equipment', esc(C.GYM_NAME) + ' · Tap an item for details.');
    cats.forEach(function (cat) {
      var items = Mock.equipment.filter(function (e) { return e.category === cat && e.status !== 'retired'; });
      if (!items.length) return;
      html += '<div class="card"><h3>' + esc(cat) + '</h3>' + items.map(equipmentCard).join('') + '</div>';
    });
    var retired = Mock.equipment.filter(function (e) { return e.status === 'retired'; });
    html += '<button class="btn btn-ghost btn-block" id="retiredToggle" onclick="MemberViews.toggleRetired(this)">Show retired (' + retired.length + ')</button>' +
      '<div id="retiredGroup" style="display:none"><div class="card"><h3>Retired</h3>' + retired.map(equipmentCard).join('') + '</div></div>';
    return html;
  }
  function equipmentCard(eq) {
    return '<div class="card" style="box-shadow:none"><div class="flex-between"><div><div class="bold">' + esc(eq.name) + '</div>' +
      '<div class="small muted">' + esc(eq.type) + ' · ' + esc(eq.zone) + '</div>' +
      (eq.reason ? '<div class="small" style="color:var(--amber)">' + esc(eq.reason) + '</div>' : '') + '</div>' +
      App.statusBadge(eq.status) + '</div>' +
      '<div class="flex mt8"><button class="btn btn-sm grow" onclick="App.go(\'#/equipment/' + eq.id + '\')">View details</button>' +
      '<button class="btn btn-sm btn-ghost grow" onclick="MemberViews.reportEquipment(\'' + eq.id + '\')">Report a problem</button></div></div>';
  }

  /* ---------- 16. equipment detail ---------- */
  function equipmentDetail(id) {
    var eq = Mock.equipment.find(function (e) { return e.id === id; });
    if (!eq) return back('#/equipment', 'Equipment') + head('Not found', 'That machine is not listed.') +
      '<button class="btn btn-primary btn-block" onclick="App.go(\'#/equipment\')">Back to equipment</button>';
    return back('#/equipment', 'Equipment') + head(eq.name, esc(eq.type) + ' · ' + esc(eq.zone)) +
      '<div class="card"><div class="flex-between"><h3>Status</h3>' + App.statusBadge(eq.status) + '</div>' +
      (eq.reason ? '<div class="callout callout-amber mt12">' + esc(eq.reason) + '</div>' : '') +
      '<div class="kv"><span class="k">Type</span><span class="v">' + esc(eq.type) + '</span></div>' +
      '<div class="kv"><span class="k">Zone</span><span class="v">' + esc(eq.zone) + '</span></div>' +
      '<div class="kv"><span class="k">Last service</span><span class="v">' + esc(eq.lastService) + '</span></div>' +
      '<div class="kv"><span class="k">Next service</span><span class="v">' + esc(eq.nextService) + '</span></div>' +
      (eq.returnDate ? '<div class="kv"><span class="k">Back by</span><span class="v">' + esc(eq.returnDate) + '</span></div>' : '') + '</div>' +
      '<div class="card"><h3>Maintenance log</h3>' +
      '<div class="kv"><span class="k">' + esc(eq.lastService) + '</span><span class="v">Full service &amp; safety check</span></div>' +
      '<div class="kv"><span class="k">15 Sep 2026</span><span class="v">Routine inspection — passed</span></div></div>' +
      '<button class="btn btn-primary btn-block" onclick="MemberViews.reportEquipment(\'' + eq.id + '\')">Report a problem</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/equipment\')">Back to equipment</button>';
  }

  /* ---------- 17. freeze ---------- */
  function freeze() {
    return back('#/membership', 'Membership') + head('Freeze membership', 'Going away? Pause, don\'t lose your streak.') +
      '<div class="card"><p class="small">Freezing pauses your streak — it does not reset it. Your expiry moves forward by the frozen days, and the Manager approves the request.</p></div>' +
      '<div class="card"><div class="field"><label>Freeze from</label><input class="input" type="date" id="freezeFrom"></div>' +
      '<div class="field"><label>Freeze until</label><input class="input" type="date" id="freezeTo"></div>' +
      '<div class="field"><label>Reason (optional)</label><textarea class="input" id="freezeReason" placeholder="e.g. Travelling for work"></textarea></div>' +
      '<button class="btn btn-primary btn-block" onclick="App.requestFreeze()">Submit freeze request</button></div>';
  }

  /* ---------- 18. notifications ---------- */
  function notifications() {
    var unread = Mock.notifications.filter(function (n) { return n.unread; }).length;
    return head('Notifications', unread ? unread + ' unread' : 'All caught up.') +
      '<button class="btn btn-ghost btn-block mb12" onclick="App.toast(\'All caught up — marked as read\')">Mark all read</button>' +
      '<div class="card">' + Mock.notifications.map(function (n) {
        return '<button class="list-row" onclick="App.go(\'' + n.go + '\')"><div class="grow"><div class="' + (n.unread ? 'bold' : '') + '">' +
          (n.unread ? '<span class="badge b-gold">New</span> ' : '') + esc(n.title) + '</div>' +
          '<div class="small muted">' + esc(n.body) + '</div><div class="small muted">' + esc(n.time) + '</div></div><span class="chev">›</span></button>';
      }).join('') + '</div>';
  }

  /* ---------- 19. settings ---------- */
  function settings() {
    return back('#/profile', 'Profile') + head('Settings', esc(C.APP_NAME) + ' · ' + esc(C.GYM_NAME)) +
      '<div class="card"><div class="list-row"><div class="grow"><div class="bold">Dark mode</div>' +
      '<div class="small muted">Easier on the eyes at night</div></div>' +
      '<span class="toggle"><input type="checkbox" id="themeToggle" onchange="App.toggleTheme()"><span class="track"></span></span></div>' +
      '<div class="list-row"><div class="grow"><div class="bold">Notifications</div><div class="small muted">Reminders, renewals, streaks</div></div>' +
      '<span class="toggle"><input type="checkbox" checked onchange="App.toast(\'Notification preference saved (mock)\')"><span class="track"></span></span></div></div>' +
      '<div class="card"><h3>Language</h3><div class="seg mt8">' +
      segBtn('English', true, 'App.toggleLang()') + segBtn('Urdu', false, 'App.toggleLang()') + '</div></div>' +
      '<div class="card"><h3>Streak strictness</h3><p class="card-sub">How a missed day treats your streak.</p><div class="seg mt8">' +
      segBtn('Strict', true, 'MemberViews.streakMode(\'Strict\')') +
      segBtn('Gentle', false, 'MemberViews.streakMode(\'Gentle\')') +
      segBtn('Off', false, 'MemberViews.streakMode(\'Off\')') + '</div></div>' +
      '<button class="btn btn-ghost btn-block" onclick="App.loginPassword()">Change password</button>' +
      '<button class="btn btn-danger btn-block mt8" onclick="App.toast(\'Logged out — see you soon, Ahmed\');App.go(\'#/login\')">Log out</button>';
  }

  /* ---------- 20. celebrate ---------- */
  function celebrate() {
    return '<div class="center mt24"><span class="celebrate-flame">' + App.icon('flame', true) + '</span>' +
      '<h1 class="mt12">13 days in a row!</h1>' +
      '<p class="muted mt8">Nice — you checked in 13 days straight.</p>' +
      '<div class="card mt16"><h3>Badge earned soon</h3><p class="card-sub">15-day badge: 2 days to go</p>' +
      '<div class="progress gold mt8"><i style="width:87%"></i></div></div>' +
      '<button class="btn btn-primary btn-block mt16" onclick="App.toast(\'Shared your streak (mock)\')">Share</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.go(\'#/home\')">Continue</button></div>';
  }

  /* ---------- actions defined in this file ---------- */
  function otpMove(input, i) {
    if (input.value && i < 5) {
      var next = document.querySelectorAll('.otp-row input')[i + 1];
      if (next) next.focus();
    }
  }
  function showExpiredPass() {
    App.sheet('<h3>Membership expired</h3>' +
      '<div class="callout callout-red mt12">Membership expired — renew to check in.</div>' +
      '<p class="muted">No QR is shown while your membership is expired. Renew, and your Pass comes straight back.</p>' +
      '<div class="kv"><span class="k">Plan</span><span class="v">Plan Gold</span></div>' +
      '<div class="kv"><span class="k">Amount</span><span class="v">' + money(DB.hero.planPrice) + '</span></div>' +
      '<button class="btn btn-primary btn-block mt12" onclick="App.closeOverlay();App.go(\'#/pay\')">Renew now</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Close</button>');
  }
  function showPayment(id) {
    var p = allAhmedPayments().find(function (x) { return x.id === id; });
    if (!p) { App.toast('Receipt not found'); return; }
    App.sheet('<h3>Receipt ' + esc(p.id) + '</h3>' +
      '<div class="kv"><span class="k">Amount</span><span class="v">' + money(p.amount) + '</span></div>' +
      '<div class="kv"><span class="k">Method</span><span class="v">' + esc(p.method) + '</span></div>' +
      '<div class="kv"><span class="k">Status</span><span class="v">' + esc(p.status) + '</span></div>' +
      '<div class="kv"><span class="k">Date</span><span class="v">' + esc(p.date) + '</span></div>' +
      '<div class="kv"><span class="k">TRX ID</span><span class="v">' + esc(p.trx || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Recorded by</span><span class="v">' + esc(p.by || 'Front Desk') + '</span></div>' +
      '<button class="btn btn-primary btn-block mt12" onclick="App.closeOverlay()">Done</button>');
  }
  function switchWorkouts(tab) {
    var s = document.getElementById('ws-schedule'), r = document.getElementById('ws-routines');
    if (!s || !r) return;
    s.style.display = tab === 'schedule' ? '' : 'none';
    r.style.display = tab === 'routines' ? '' : 'none';
    var a = document.getElementById('segSchedule'), b = document.getElementById('segRoutines');
    if (a) a.className = tab === 'schedule' ? 'on' : '';
    if (b) b.className = tab === 'routines' ? 'on' : '';
  }
  function switchStats(tab, btn) {
    ['overview', 'body', 'lifts', 'effort'].forEach(function (t) {
      var el = document.getElementById('st-' + t);
      if (el) el.style.display = t === tab ? '' : 'none';
    });
    if (btn && btn.parentNode) {
      Array.prototype.forEach.call(btn.parentNode.querySelectorAll('button'), function (b) { b.className = b === btn ? 'on' : ''; });
    }
  }
  function pickMeal(planId, btn) {
    var p = DB.meals.plans.find(function (x) { return x.id === planId; }) || DB.meals.plans[0];
    var k = document.getElementById('mealKcal'), pr = document.getElementById('mealProtein'), d = document.getElementById('mealDesc');
    if (k) k.textContent = p.kcal;
    if (pr) pr.textContent = p.protein + ' per day';
    if (d) d.textContent = p.desc;
    if (btn && btn.parentNode) {
      Array.prototype.forEach.call(btn.parentNode.querySelectorAll('button'), function (b) { b.className = b === btn ? 'on' : ''; });
    }
    App.toast(p.name + ' plan selected');
  }
  function filterExercises(q) { renderLibrary(q); }
  function addExercise(name) { App.toast(name + ' added to your plan (mock)'); }
  function bump(btn, delta, field) {
    var row = btn.closest('.set-row');
    if (!row) return;
    var span = row.querySelector(field === 'w' ? '.set-w' : '.set-r');
    if (!span) return;
    var val = parseFloat(span.textContent) || 0;
    val = Math.max(0, val + delta);
    span.textContent = field === 'w' ? (val % 1 ? val.toFixed(1) : val) + ' kg' : val + ' reps';
  }
  function toggleSet(btn) {
    var row = btn.closest('.set-row');
    if (!row) return;
    row.classList.toggle('done');
    btn.classList.toggle('done');
    btn.textContent = btn.classList.contains('done') ? '✓' : '✓';
    var done = document.querySelectorAll('.set-row.done').length;
    var total = document.querySelectorAll('.set-row').length;
    var el = document.getElementById('setsDone');
    if (el) el.textContent = done;
    var bar = document.getElementById('workoutProgress');
    if (bar && total) bar.style.width = Math.round(done / total * 100) + '%';
    if (done === total && total) App.toast('All sets done — nice work!');
  }
  function restSheet() {
    App.sheet('<h3>Rest timer</h3><div class="center mt12"><div class="stat-num">1:30</div>' +
      '<p class="small muted">Take a breath — next set when you are ready.</p></div>' +
      '<div class="flex mt16"><button class="btn btn-ghost grow" onclick="App.toast(\'Rest paused (mock)\')">Pause</button>' +
      '<button class="btn btn-primary grow" onclick="App.closeOverlay();App.toast(\'Rest skipped — back to it\')">Skip</button></div>');
  }
  function finishSheet(id) {
    var r = DB.routines.find(function (x) { return x.id === id; }) || DB.routines[0];
    var timer = document.getElementById('workoutTimer');
    var duration = timer ? timer.textContent : '00:00';
    var done = document.querySelectorAll('.set-row.done').length;
    var total = document.querySelectorAll('.set-row').length;
    var prs = r.exercises.filter(function (ex) { return ex.pr; });
    App.sheet('<h3>Workout done!</h3>' +
      '<div class="kv"><span class="k">Routine</span><span class="v">' + esc(r.name) + '</span></div>' +
      '<div class="kv"><span class="k">Duration</span><span class="v">' + esc(duration) + '</span></div>' +
      '<div class="kv"><span class="k">Sets</span><span class="v">' + done + ' / ' + total + ' done</span></div>' +
      '<div class="kv"><span class="k">Volume</span><span class="v">' + routineVolume(r).toLocaleString('en-PK') + ' kg</span></div>' +
      (prs.length ? '<h3 class="mt12">New PRs</h3>' + prs.map(function (ex) {
        return '<p class="small">New PR: ' + esc(ex.name) + ' — ' + esc(ex.last) + '</p>';
      }).join('') : '<p class="small muted mt12">No new PRs this time — next session is yours.</p>') +
      '<button class="btn btn-primary btn-block mt16" onclick="App.closeOverlay();App.go(\'#/workouts\')">Back to Workouts</button>');
  }
  function toggleIssueForm() {
    var f = document.getElementById('issueForm');
    if (f) f.style.display = f.style.display === 'none' ? '' : 'none';
  }
  function updateIssueCount() {
    var d = document.getElementById('issueDesc'), c = document.getElementById('issueCount');
    if (d && c) c.textContent = d.value.length + ' / 500';
  }
  function toggleRetired(btn) {
    var g = document.getElementById('retiredGroup');
    if (!g) return;
    var show = g.style.display === 'none';
    g.style.display = show ? '' : 'none';
    if (btn) btn.textContent = show ? 'Hide retired' : 'Show retired (' + Mock.equipment.filter(function (e) { return e.status === 'retired'; }).length + ')';
  }
  function reportEquipment(id) {
    var eq = Mock.equipment.find(function (e) { return e.id === id; });
    var name = eq ? eq.name : 'Equipment';
    App.sheet('<h3>Report a problem</h3><p class="muted">' + esc(name) + ' · Category: Equipment</p>' +
      '<div class="field"><label>What is wrong?</label><textarea class="input" id="eqIssueDesc" placeholder="e.g. The belt slips at high speed"></textarea></div>' +
      '<button class="btn btn-primary btn-block" onclick="App.toast(\'Problem reported for ' + esc(name).replace(/'/g, '') + '\');App.closeOverlay()">Submit report</button>' +
      '<button class="btn btn-ghost btn-block mt8" onclick="App.closeOverlay()">Cancel</button>');
  }
  function streakMode(mode) { App.toast('Streak strictness: ' + mode + ' (mock)'); }

  function mount(route, id) {
    if (workoutTimer) { clearInterval(workoutTimer); workoutTimer = null; }
    if (route === 'pass') App.startQr();
    if (route === 'workout') {
      workoutSeconds = 0;
      var t = document.getElementById('workoutTimer');
      if (t) t.textContent = '00:00';
      workoutTimer = setInterval(function () {
        workoutSeconds++;
        var el = document.getElementById('workoutTimer');
        if (el) el.textContent = fmtTime(workoutSeconds);
        else { clearInterval(workoutTimer); workoutTimer = null; }
      }, 1000);
    }
    if (route === 'settings') {
      var tog = document.getElementById('themeToggle');
      if (tog) tog.checked = document.documentElement.getAttribute('data-theme') === 'dark';
    }
  }

  window.MemberViews = {
    login: login, join: join, home: home, pass: pass, workouts: workouts, workout: workout,
    meals: meals, stats: stats, profile: profile, membership: membership, pay: pay,
    payments: payments, attendance: attendance, issues: issues, equipment: equipment,
    equipmentDetail: equipmentDetail, freeze: freeze, notifications: notifications,
    settings: settings, celebrate: celebrate, mount: mount,
    /* helpers used by inline handlers in these views */
    filterExercises: filterExercises, addExercise: addExercise, toggleSet: toggleSet, bump: bump,
    otpMove: otpMove, showExpiredPass: showExpiredPass, showPayment: showPayment,
    switchWorkouts: switchWorkouts, switchStats: switchStats, pickMeal: pickMeal,
    restSheet: restSheet, finishSheet: finishSheet, toggleIssueForm: toggleIssueForm,
    updateIssueCount: updateIssueCount, toggleRetired: toggleRetired,
    reportEquipment: reportEquipment, streakMode: streakMode
  };
})();
