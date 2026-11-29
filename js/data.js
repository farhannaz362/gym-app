/* GymApp — mock data. No backend. All data is fake demo data for 313 Fitness Club.
   App name / gym / currency live in config.js only — this file only holds demo records. */window.DB = {
  gym: {
    name: "313 Fitness Club", city: "Lahore", address: "Main Boulevard, Gulberg III, Lahore",
    phone: "0321-5550134", whatsapp: "0321-5550134", email: "hello@313fitness.pk",
    members: 120, activeMembers: 104, trainers: 3, frontDesk: 2,
    openingHours: "6:00 AM – 11:00 PM (Mon–Sat), 4:00 PM – 10:00 PM (Sun)",
    plan: "Standard", entryMethods: ["QR", "NFC"],
    primaryColor: "#0B6E4F", accentColor: "#F5B301"
  },

  plans: [
    { id: "gold", name: "Plan Gold", price: 5000, duration: "1 month", members: 58, perks: ["All equipment", "All classes", "Locker", "Diet plan"] },
    { id: "silver", name: "Plan Silver", price: 3000, duration: "1 month", members: 34, perks: ["All equipment", "Locker"] },
    { id: "platinum", name: "Plan Platinum", price: 8000, duration: "1 month", members: 12, perks: ["Everything in Gold", "2 PT sessions / month", "Guest passes"] },
    { id: "student", name: "Student Plan", price: 2500, duration: "1 month", members: 16, perks: ["All equipment", "Off-peak hours"] }
  ],

  packages: [
    { id: "basic", name: "Basic", entry: "QR entry", price: "Rs 4,999/mo", features: ["QR check-in", "Memberships + renewals (5-day grace)", "Payments — cash, JazzCash, Easypaisa", "Live Inside Now", "In-app ticketing", "Notifications + streaks", "Absent 2 weeks list"], current: false },
    { id: "standard", name: "Standard", entry: "QR + NFC", price: "Rs 9,999/mo", features: ["Everything in Basic", "NFC tap entry (card works with a dead phone)", "WhatsApp channel — auto-tickets, fast reply clocks", "Workouts + starter plans", "Meal plans", "Equipment management", "Trainer bookings"], current: true },
    { id: "enterprise", name: "Enterprise", entry: "QR + NFC + Fingerprint", price: "Rs 14,999/mo", features: ["Everything in Standard", "Fingerprint terminal entry (stops sharing)", "Multi-branch", "Drift-before-renewal reports", "Advanced reports + PDF export", "AI coach (bring your own)", "API access", "Priority support"], current: false }
  ],

  hero: {
    id: "ahmed", name: "Ahmed", phone: "0300-1234567", avatar: "A",
    plan: "Plan Gold", planPrice: 5000, status: "active", statusLabel: "Active",
    joined: "1 Nov 2026", startDate: "1 Nov 2026", expiryDate: "4 Dec 2026", daysLeft: 5,
    streak: 12, streakFreezes: 1, checkinsThisWeek: 2, sessionsPerWeek: 3,
    weight: 78.7, weightGoal: 77, workoutsThisMonth: 6, workoutsGoal: 11,
    workoutMinutes: 96, workoutMinutesGoal: 120, trainer: "Coach Imran",
    lastCheckin: "Today, 07:02", insideNow: true, membershipId: "313-0042"
  },

  members: [
    { id: "ahmed", name: "Ahmed", phone: "0300-1234567", plan: "Plan Gold", status: "active", expiry: "4 Dec 2026", daysLeft: 5, streak: 12, trainer: "Coach Imran", lastVisit: "Today, 07:02", avatar: "A" },
    { id: "sara", name: "Sara Khan", phone: "0312-7654321", plan: "Plan Gold", status: "active", expiry: "12 Dec 2026", daysLeft: 13, streak: 3, trainer: "Coach Sana", lastVisit: "Today, 08:15", avatar: "S" },
    { id: "bilal", name: "Bilal Ahmed", phone: "0333-9876543", plan: "Plan Silver", status: "expiring", expiry: "1 Dec 2026", daysLeft: 2, streak: 8, trainer: "Coach Imran", lastVisit: "Yesterday, 18:40", avatar: "B" },
    { id: "usman", name: "Usman Tariq", phone: "0301-5550192", plan: "Plan Gold", status: "in_grace", expiry: "27 Nov 2026", daysLeft: -2, streak: 0, trainer: "Coach Danish", lastVisit: "25 Nov 2026", avatar: "U" },
    { id: "ayesha", name: "Ayesha Malik", phone: "0322-4447810", plan: "Plan Platinum", status: "active", expiry: "20 Dec 2026", daysLeft: 21, streak: 5, trainer: "Coach Sana", lastVisit: "14 Nov 2026", avatar: "Ay" },
    { id: "hamza", name: "Hamza Yousuf", phone: "0345-2228890", plan: "Plan Gold", status: "frozen", expiry: "9 Dec 2026", daysLeft: 10, streak: 0, trainer: "Coach Imran", lastVisit: "18 Nov 2026", avatar: "H" },
    { id: "fatima", name: "Fatima Zahra", phone: "0315-9081234", plan: "Student Plan", status: "active", expiry: "8 Dec 2026", daysLeft: 9, streak: 21, trainer: "Coach Sana", lastVisit: "Today, 06:30", avatar: "F" },
    { id: "omar", name: "Omar Farooq", phone: "0308-1122334", plan: "Plan Silver", status: "expired", expiry: "22 Nov 2026", daysLeft: -7, streak: 0, trainer: "—", lastVisit: "20 Nov 2026", avatar: "O" },
    { id: "hassan", name: "Hassan Raza", phone: "0331-6789012", plan: "Plan Gold", status: "active", expiry: "2 Dec 2026", daysLeft: 3, streak: 15, trainer: "Coach Danish", lastVisit: "Today, 07:45", avatar: "Ha" },
    { id: "mahnoor", name: "Mahnoor Asif", phone: "0304-3344556", plan: "Plan Silver", status: "active", expiry: "15 Dec 2026", daysLeft: 16, streak: 2, trainer: "Coach Sana", lastVisit: "Yesterday, 17:20", avatar: "M" },
    { id: "ali", name: "Ali Nawaz", phone: "0320-9988776", plan: "Plan Gold", status: "expiring", expiry: "30 Nov 2026", daysLeft: 1, streak: 6, trainer: "Coach Imran", lastVisit: "Today, 09:05", avatar: "Al" },
    { id: "zainab", name: "Zainab Hussain", phone: "0344-5566778", plan: "Student Plan", status: "active", expiry: "18 Dec 2026", daysLeft: 19, streak: 9, trainer: "Coach Sana", lastVisit: "Today, 10:12", avatar: "Z" },
    { id: "danish", name: "Danish Iqbal", phone: "0311-2233445", plan: "Plan Platinum", status: "active", expiry: "28 Dec 2026", daysLeft: 29, streak: 30, trainer: "Coach Danish", lastVisit: "Today, 06:05", avatar: "D" },
    { id: "rabia", name: "Rabia Siddiqui", phone: "0302-6677889", plan: "Plan Silver", status: "in_grace", expiry: "26 Nov 2026", daysLeft: -3, streak: 0, trainer: "—", lastVisit: "21 Nov 2026", avatar: "R" }
  ],

  insideNow: [
    { name: "Ahmed", time: "07:02", plan: "Plan Gold" },
    { name: "Danish Iqbal", time: "06:05", plan: "Plan Platinum" },
    { name: "Fatima Zahra", time: "06:30", plan: "Student Plan" },
    { name: "Hassan Raza", time: "07:45", plan: "Plan Gold" },
    { name: "Sara Khan", time: "08:15", plan: "Plan Gold" },
    { name: "Ali Nawaz", time: "09:05", plan: "Plan Gold" },
    { name: "Zainab Hussain", time: "10:12", plan: "Student Plan" },
    { name: "Usman Ghani", time: "10:20", plan: "Plan Silver" },
    { name: "Hina Shahid", time: "10:31", plan: "Plan Gold" },
    { name: "Ahmed Raza", time: "10:44", plan: "Plan Silver" },
    { name: "Maryam Nawaz", time: "10:52", plan: "Plan Gold" },
    { name: "Taha Mehmood", time: "11:05", plan: "Student Plan" },
    { name: "Iqra Aziz", time: "11:18", plan: "Plan Gold" },
    { name: "Saad Khalid", time: "11:26", plan: "Plan Silver" },
    { name: "Nimra Tariq", time: "11:40", plan: "Plan Gold" }
  ],

  drift: [
    { name: "Ayesha Malik", phone: "0322-4447810", lastVisit: "14 Nov 2026", prevFreq: "4 / week", currFreq: "0 / week", daysLeft: 21 },
    { name: "Hamza Yousuf", phone: "0345-2228890", lastVisit: "18 Nov 2026", prevFreq: "3 / week", currFreq: "0 / week", daysLeft: 10, note: "Frozen — call to check in" },
    { name: "Omar Farooq", phone: "0308-1122334", lastVisit: "20 Nov 2026", prevFreq: "3 / week", currFreq: "1 / week", daysLeft: -7, note: "Expired — renewal call" },
    { name: "Rabia Siddiqui", phone: "0302-6677889", lastVisit: "21 Nov 2026", prevFreq: "2 / week", currFreq: "0 / week", daysLeft: -3, note: "In grace — 2 days left" },
    { name: "Bilal Ahmed", phone: "0333-9876543", lastVisit: "Yesterday", prevFreq: "5 / week", currFreq: "2 / week", daysLeft: 2 }
  ],

  payments: [
    { id: "GYM-20261129-0142", member: "Hassan Raza", amount: 5000, method: "JazzCash", trx: "JC-88412093", status: "paid", date: "29 Nov 2026, 09:12", by: "Front Desk — Hassan" },
    { id: "GYM-20261129-0141", member: "Sara Khan", amount: 5000, method: "Easypaisa", trx: "EP-55190823", status: "paid", date: "29 Nov 2026, 08:40", by: "Front Desk — Mahnoor" },
    { id: "GYM-20261128-0139", member: "Danish Iqbal", amount: 8000, method: "Cash", trx: "—", status: "paid", date: "28 Nov 2026, 19:02", by: "Front Desk — Hassan" },
    { id: "GYM-20261128-0138", member: "Zainab Hussain", amount: 2500, method: "JazzCash", trx: "JC-88410177", status: "pending", date: "28 Nov 2026, 17:25", by: "Member (in-app)" },
    { id: "GYM-20261128-0137", member: "Ali Nawaz", amount: 5000, method: "Easypaisa", trx: "EP-55187741", status: "paid", date: "28 Nov 2026, 12:48", by: "Manager — Ali Raza" },
    { id: "GYM-20261127-0135", member: "Fatima Zahra", amount: 2500, method: "Cash", trx: "—", status: "paid", date: "27 Nov 2026, 18:15", by: "Front Desk — Mahnoor" },
    { id: "GYM-20261127-0134", member: "Usman Tariq", amount: 5000, method: "JazzCash", trx: "JC-88409012", status: "failed", date: "27 Nov 2026, 11:03", by: "Member (in-app)", note: "TRX ID not found" },
    { id: "GYM-20261126-0131", member: "Mahnoor Asif", amount: 3000, method: "Easypaisa", trx: "EP-55180209", status: "paid", date: "26 Nov 2026, 16:44", by: "Front Desk — Hassan" },
    { id: "GYM-20261125-0128", member: "Bilal Ahmed", amount: 3000, method: "Cash", trx: "—", status: "paid", date: "25 Nov 2026, 20:11", by: "Front Desk — Mahnoor" },
    { id: "GYM-20261125-0127", member: "Omar Farooq", amount: 3000, method: "JazzCash", trx: "JC-88397751", status: "refunded", date: "25 Nov 2026, 09:30", by: "Manager — Ali Raza", note: "Cancelled before first check-in" }
  ],

  issues: [
    { id: "T-1042", member: "Ahmed", category: "Equipment", title: "Treadmill 2 belt slipping", desc: "The belt on treadmill 2 slips when I run above speed 10. It jerked twice this morning.", status: "open", age: "2h ago", priority: "High", via: "In-app", replies: [] },
    { id: "T-1041", member: "Sara Khan", category: "Payment", title: "Paid via Easypaisa but not showing", desc: "I paid Rs 5,000 on Easypaisa yesterday, TRX EP-55190823, but my plan still shows expiring.", status: "in_progress", age: "5h ago", priority: "High", via: "WhatsApp", replies: [{ by: "Front Desk — Mahnoor", text: "Thanks Sara, we can see the payment. Verifying with Easypaisa and will confirm in an hour.", time: "1h ago" }] },
    { id: "T-1039", member: "Bilal Ahmed", category: "Membership", title: "Freeze request — travelling next week", desc: "I am travelling for work 3–10 Dec. Please freeze my membership for one week.", status: "open", age: "1d ago", priority: "Normal", via: "In-app", replies: [] },
    { id: "T-1037", member: "Fatima Zahra", category: "Cleanliness", title: "Ladies changing room lock broken", desc: "The lock on the second locker in the ladies changing room does not close.", status: "in_progress", age: "1d ago", priority: "Normal", via: "In-app", replies: [{ by: "Manager — Ali Raza", text: "Noted, maintenance is coming tomorrow morning.", time: "20h ago" }] },
    { id: "T-1035", member: "Hassan Raza", category: "Trainer", title: "Want to change trainer", desc: "Can I move from Coach Danish to Coach Imran for strength sessions?", status: "resolved", age: "2d ago", priority: "Normal", via: "WhatsApp", replies: [{ by: "Manager — Ali Raza", text: "Done — you are now with Coach Imran from Monday.", time: "2d ago" }] },
    { id: "T-1031", member: "Ayesha Malik", category: "App", title: "QR did not refresh yesterday", desc: "My Pass QR stayed the same for a few minutes yesterday evening. It worked after I reopened the app.", status: "open", age: "3d ago", priority: "Low", via: "In-app", replies: [], overdue: true }
  ],

  equipment: [
    { id: "eq-tm1", name: "Treadmill 1", type: "Treadmill", category: "Cardio", zone: "Cardio floor", status: "available", lastService: "2 Nov 2026", nextService: "2 Dec 2026" },
    { id: "eq-tm2", name: "Treadmill 2", type: "Treadmill", category: "Cardio", zone: "Cardio floor", status: "needs_service", lastService: "18 Oct 2026", nextService: "18 Nov 2026", reason: "Belt slipping at high speed" },
    { id: "eq-tm3", name: "Treadmill 3", type: "Treadmill", category: "Cardio", zone: "Cardio floor", status: "available", lastService: "2 Nov 2026", nextService: "2 Dec 2026" },
    { id: "eq-el1", name: "Elliptical 1", type: "Elliptical", category: "Cardio", zone: "Cardio floor", status: "available", lastService: "10 Nov 2026", nextService: "10 Dec 2026" },
    { id: "eq-rb1", name: "Rowing Machine 1", type: "Rower", category: "Cardio", zone: "Cardio floor", status: "available", lastService: "10 Nov 2026", nextService: "10 Jan 2027" },
    { id: "eq-sb1", name: "Spin Bike 1", type: "Spin Bike", category: "Cardio", zone: "Spin corner", status: "available", lastService: "5 Nov 2026", nextService: "5 Dec 2026" },
    { id: "eq-sb2", name: "Spin Bike 2", type: "Spin Bike", category: "Cardio", zone: "Spin corner", status: "out_of_service", lastService: "20 Oct 2026", nextService: "—", reason: "Pedal crank cracked — part ordered", returnDate: "4 Dec 2026" },
    { id: "eq-bp1", name: "Bench Press Station", type: "Bench Press", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "1 Nov 2026", nextService: "1 Jan 2027" },
    { id: "eq-sq1", name: "Squat Rack", type: "Squat Rack", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "1 Nov 2026", nextService: "1 Jan 2027" },
    { id: "eq-lp1", name: "Leg Press Machine", type: "Leg Press", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "15 Nov 2026", nextService: "15 Dec 2026" },
    { id: "eq-lat1", name: "Lat Pulldown", type: "Lat Pulldown", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "15 Nov 2026", nextService: "15 Dec 2026" },
    { id: "eq-cb1", name: "Cable Crossover", type: "Cable Machine", category: "Strength machines", zone: "Strength floor", status: "needs_service", lastService: "28 Oct 2026", nextService: "28 Nov 2026", reason: "Left cable fraying — use with care" },
    { id: "eq-sm1", name: "Smith Machine", type: "Smith Machine", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "8 Nov 2026", nextService: "8 Dec 2026" },
    { id: "eq-cp1", name: "Chest Press Machine", type: "Chest Press", category: "Strength machines", zone: "Strength floor", status: "available", lastService: "8 Nov 2026", nextService: "8 Dec 2026" },
    { id: "eq-db1", name: "Dumbbell Rack (2–30 kg)", type: "Dumbbells", category: "Free weights", zone: "Free weights", status: "available", lastService: "—", nextService: "—" },
    { id: "eq-bb1", name: "Olympic Barbell Set (20 kg bar)", type: "Barbell", category: "Free weights", zone: "Free weights", status: "available", lastService: "—", nextService: "—" },
    { id: "eq-kb1", name: "Kettlebell Set", type: "Kettlebells", category: "Free weights", zone: "Free weights", status: "retired", lastService: "—", nextService: "—", reason: "Retired — replaced by new set" }
  ],

  starterPlans: [
    { id: "ppl3", name: "Push / Pull / Legs", days: "3-day", desc: "The classic split — one push day, one pull day, one legs day each week.", routine: ["Push Day", "Pull Day", "Legs Day"] },
    { id: "fb2", name: "Full Body", days: "2-day", desc: "Two full-body sessions a week. Best if you train twice a week.", routine: ["Full Body A", "Full Body B"] },
    { id: "ppl5", name: "Push / Pull / Legs", days: "5-day", desc: "Five sessions a week — Push, Pull, Legs, Push, Pull.", routine: ["Push Day", "Pull Day", "Legs Day", "Push Day", "Pull Day"] }
  ],

  routines: [
    { id: "push", name: "Push Day", day: "Monday", exercises: [
      { name: "Barbell Bench Press", sets: "4 × 8", weight: 60, unit: "kg", last: "60 kg × 8, RIR 3", next: "60 kg × 8 — same again", muscle: "Chest", pr: true },
      { name: "Incline Dumbbell Press", sets: "3 × 10", weight: 22, unit: "kg", last: "22 kg × 10", next: "22 kg × 10", muscle: "Chest" },
      { name: "Barbell Overhead Press", sets: "3 × 10", weight: 40, unit: "kg", last: "40 kg × 9", next: "40 kg × 10", muscle: "Shoulders" },
      { name: "Dumbbell Lateral Raise", sets: "3 × 12", weight: 10, unit: "kg", last: "10 kg × 12", next: "12 kg × 12", muscle: "Shoulders" },
      { name: "Cable Triceps Pushdown", sets: "3 × 12", weight: 25, unit: "kg", last: "25 kg × 12", next: "27.5 kg × 12", muscle: "Triceps" }
    ]},
    { id: "pull", name: "Pull Day", day: "Wednesday", exercises: [
      { name: "Deadlift", sets: "3 × 5", weight: 100, unit: "kg", last: "100 kg × 5", next: "102.5 kg × 5", muscle: "Back", pr: true },
      { name: "Lat Pulldown", sets: "4 × 10", weight: 55, unit: "kg", last: "55 kg × 10", next: "57.5 kg × 10", muscle: "Back" },
      { name: "Seated Cable Row", sets: "3 × 12", weight: 45, unit: "kg", last: "45 kg × 12", next: "47.5 kg × 12", muscle: "Back" },
      { name: "Barbell Curl", sets: "3 × 12", weight: 25, unit: "kg", last: "25 kg × 12", next: "25 kg × 12", muscle: "Biceps" },
      { name: "Face Pull", sets: "3 × 15", weight: 20, unit: "kg", last: "20 kg × 15", next: "20 kg × 15", muscle: "Shoulders" }
    ]},
    { id: "legs", name: "Legs Day", day: "Friday", exercises: [
      { name: "Barbell Back Squat", sets: "4 × 8", weight: 80, unit: "kg", last: "80 kg × 8, RIR 2", next: "82.5 kg × 8", muscle: "Legs", pr: true },
      { name: "Leg Press", sets: "3 × 12", weight: 120, unit: "kg", last: "120 kg × 12", next: "125 kg × 12", muscle: "Legs" },
      { name: "Romanian Deadlift", sets: "3 × 10", weight: 70, unit: "kg", last: "70 kg × 10", next: "70 kg × 10", muscle: "Hamstrings" },
      { name: "Leg Curl", sets: "3 × 12", weight: 35, unit: "kg", last: "35 kg × 12", next: "37.5 kg × 12", muscle: "Hamstrings" },
      { name: "Standing Calf Raise", sets: "4 × 15", weight: 60, unit: "kg", last: "60 kg × 15", next: "60 kg × 15", muscle: "Calves" }
    ]},
    { id: "full-a", name: "Full Body A", day: "Monday", exercises: [
      { name: "Barbell Back Squat", sets: "3 × 8", weight: 80, unit: "kg", last: "80 kg × 8", next: "82.5 kg × 8", muscle: "Legs" },
      { name: "Barbell Bench Press", sets: "3 × 8", weight: 60, unit: "kg", last: "60 kg × 8", next: "60 kg × 8", muscle: "Chest" },
      { name: "Lat Pulldown", sets: "3 × 10", weight: 55, unit: "kg", last: "55 kg × 10", next: "55 kg × 10", muscle: "Back" },
      { name: "Plank", sets: "3 × 60s", weight: 0, unit: "", last: "60s hold", next: "60s hold", muscle: "Core" }
    ]}
  ],

  exerciseLibrary: [
    { name: "Barbell Bench Press", muscle: "Chest", equipment: "Bench Press Station", level: "Intermediate" },
    { name: "Incline Dumbbell Press", muscle: "Chest", equipment: "Dumbbell Rack", level: "Intermediate" },
    { name: "Chest Dip", muscle: "Chest", equipment: "Dip Station", level: "Advanced" },
    { name: "Deadlift", muscle: "Back", equipment: "Olympic Barbell Set", level: "Advanced" },
    { name: "Lat Pulldown", muscle: "Back", equipment: "Lat Pulldown", level: "Beginner" },
    { name: "Seated Cable Row", muscle: "Back", equipment: "Cable Crossover", level: "Beginner" },
    { name: "Barbell Back Squat", muscle: "Legs", equipment: "Squat Rack", level: "Intermediate" },
    { name: "Leg Press", muscle: "Legs", equipment: "Leg Press Machine", level: "Beginner" },
    { name: "Romanian Deadlift", muscle: "Hamstrings", equipment: "Olympic Barbell Set", level: "Intermediate" },
    { name: "Leg Curl", muscle: "Hamstrings", equipment: "Leg Curl Machine", level: "Beginner" },
    { name: "Barbell Overhead Press", muscle: "Shoulders", equipment: "Olympic Barbell Set", level: "Intermediate" },
    { name: "Dumbbell Lateral Raise", muscle: "Shoulders", equipment: "Dumbbell Rack", level: "Beginner" },
    { name: "Barbell Curl", muscle: "Biceps", equipment: "Olympic Barbell Set", level: "Beginner" },
    { name: "Cable Triceps Pushdown", muscle: "Triceps", equipment: "Cable Crossover", level: "Beginner" },
    { name: "Treadmill Run", muscle: "Cardio", equipment: "Treadmill", level: "Beginner" },
    { name: "Rowing", muscle: "Cardio", equipment: "Rowing Machine", level: "Beginner" },
    { name: "Plank", muscle: "Core", equipment: "Bodyweight", level: "Beginner" },
    { name: "Hanging Leg Raise", muscle: "Core", equipment: "Pull-up Bar", level: "Intermediate" },
    { name: "Standing Calf Raise", muscle: "Calves", equipment: "Smith Machine", level: "Beginner" },
    { name: "Face Pull", muscle: "Shoulders", equipment: "Cable Crossover", level: "Beginner" }
  ],

  meals: {
    plans: [
      { id: "gain", name: "Gain Muscle", kcal: "2,800 kcal", protein: "170 g protein", desc: "High-protein desi meals to build muscle on a Pakistani kitchen." },
      { id: "lose", name: "Lose Fat", kcal: "2,000 kcal", protein: "150 g protein", desc: "Filling, high-protein meals that keep you full on fewer calories." },
      { id: "maintain", name: "Maintain", kcal: "2,400 kcal", protein: "140 g protein", desc: "Steady energy and protein to hold your weight and keep training." }
    ],
    today: [
      { meal: "Breakfast", name: "Anda Paratha + Dahi", detail: "2 eggs, 1 whole-wheat paratha, 1 cup dahi", kcal: 520, protein: "28 g" },
      { meal: "Mid-morning", name: "Chana Chaat", detail: "Boiled chana, onion, tomato, lemon, green chilli", kcal: 310, protein: "15 g" },
      { meal: "Lunch", name: "Chicken Karahi + Roti", detail: "150 g chicken, 2 rotis, salad", kcal: 640, protein: "45 g" },
      { meal: "Evening", name: "Lassi + Peanuts", detail: "1 glass lassi, 30 g roasted peanuts", kcal: 340, protein: "14 g" },
      { meal: "Dinner", name: "Daal + Chicken Tikka", detail: "1 bowl daal mash, 120 g chicken tikka, salad", kcal: 590, protein: "48 g" }
    ],
    grocery: ["Eggs (2 dozen)", "Chicken 2 kg", "Daal mash 1 kg", "Chana 1 kg", "Dahi 2 kg", "Whole-wheat atta 5 kg", "Peanuts 500 g", "Milk 7 litres", "Seasonal fruit"]
  },

  notifications: [
    { title: "Membership expires in 5 days", body: "Your Plan Gold ends on 4 Dec 2026. Renew now to keep your streak.", time: "Today, 08:00", unread: true, go: "#/membership" },
    { title: "Payment received", body: "Rs 5,000 received via JazzCash — receipt GYM-20261128-0137.", time: "Yesterday, 12:48", unread: true, go: "#/payments" },
    { title: "Nice — 12 days in a row!", body: "You checked in 12 days straight. 3 more days to your 15-day badge.", time: "Today, 07:02", unread: false, go: "#/stats" },
    { title: "Issue update", body: "Front Desk replied to your treadmill report (T-1042).", time: "Yesterday, 15:20", unread: false, go: "#/issues" },
    { title: "Monthly challenge", body: "You are 6 of 11 workouts in. 5 more to finish November.", time: "26 Nov 2026", unread: false, go: "#/stats" },
    { title: "New starter plan", body: "Try the 3-day Push / Pull / Legs plan — built from your gym's equipment.", time: "24 Nov 2026", unread: false, go: "#/workouts" }
  ],

  attendance: [
    { date: "Sun 29 Nov", time: "07:02", method: "QR", streak: 12 },
    { date: "Sat 28 Nov", time: "—", method: "Rest day", streak: 11 },
    { date: "Fri 27 Nov", time: "18:05", method: "QR", streak: 11 },
    { date: "Thu 26 Nov", time: "—", method: "Rest day", streak: 10 },
    { date: "Wed 25 Nov", time: "07:15", method: "QR", streak: 10 },
    { date: "Tue 24 Nov", time: "—", method: "Rest day", streak: 9 },
    { date: "Mon 23 Nov", time: "07:10", method: "QR", streak: 9 },
    { date: "Sun 22 Nov", time: "08:20", method: "QR", streak: 8 },
    { date: "Sat 21 Nov", time: "—", method: "Rest day", streak: 7 },
    { date: "Fri 20 Nov", time: "17:50", method: "QR", streak: 7 }
  ],

  staff: [
    { name: "Mr Athar", role: "Owner", phone: "0300-9876543", since: "2021" },
    { name: "Ali Raza", role: "Manager", phone: "0312-5550110", since: "2022" },
    { name: "Hassan", role: "Front Desk", phone: "0333-5550145", since: "2023" },
    { name: "Mahnoor", role: "Front Desk", phone: "0321-5550167", since: "2024" },
    { name: "Coach Imran", role: "Trainer — Strength", phone: "0301-5550189", since: "2022" },
    { name: "Coach Sana", role: "Trainer — Cardio & Ladies", phone: "0315-5550123", since: "2023" },
    { name: "Coach Danish", role: "Trainer — Strength", phone: "0345-5550156", since: "2024" }
  ],

  heatmap: [5,3,4,2,5,1,4,3,5,2,4,6,3,5,2,4,1,5,3,4,2,5,6,3,4,2,5,1,4,3,5,2,4,3,5,6,2,4,3,5,1,4,2,5,3,4,6,3,5,2,4,1,5],

  weekStrip: [
    { day: "MON", date: 23, trained: true }, { day: "TUE", date: 24, trained: false },
    { day: "WED", date: 25, trained: true }, { day: "THU", date: 26, trained: false },
    { day: "FRI", date: 27, trained: true }, { day: "SAT", date: 28, trained: false },
    { day: "SUN", date: 29, trained: false, today: true }
  ]
};

/* Mutable mock state — actions in the mock update this, never the source arrays above. */
window.Mock = {
  role: "owner",
  theme: "light",
  loggedInMember: false,
  loggedInDash: false,
  pendingSync: 2,
  checkedInToday: new Set(["ahmed", "sara", "hassan", "danish", "fatima", "ali", "zainab"]),
  issues: JSON.parse(JSON.stringify(window.DB.issues)),
  payments: JSON.parse(JSON.stringify(window.DB.payments)),
  equipment: JSON.parse(JSON.stringify(window.DB.equipment)),
  members: JSON.parse(JSON.stringify(window.DB.members)),
  insideNow: JSON.parse(JSON.stringify(window.DB.insideNow)),
  heroStreak: 12,
  heroCheckedIn: true,
  notifications: JSON.parse(JSON.stringify(window.DB.notifications))
};
