# TripSplit
<img width="615" height="440" alt="image" src="https://github.com/user-attachments/assets/95a83db7-319e-4a03-a829-908a6ad00a0f" /> <img width="200" height="366" alt="image" src="https://github.com/user-attachments/assets/d3aeae69-2813-4d08-ad2d-c2c6efc043fe" />



Collaborative group trip planner: multi-stop routes, friends who join late or leave early, shared expenses, and a minimised settlement plan.


https://github.com/user-attachments/assets/3adb82f3-d489-489f-b2e9-d7f0b0dd6990


Built for the GDG IIT Patna × Hack2Skill hackathon.

## Live demo

- **Demo join code:** `RAJASTHAN`
- Open the homepage and pick **Aman / Riya / Karan / Neha** to inspect the pre-filled Rajasthan trip.
- Neha joined on Day 4. She is **not** on the Jaipur hotel or Day 2 dinner. She **is** on the Day 4 scooter rental.

- **Live site:** [https://tripsplit-chi-three.vercel.app](https://tripsplit-chi-three.vercel.app)
- **Local:** [http://localhost:3000](http://localhost:3000) (`npm run dev` or `npm start` inside `tripsplit`)

## Features (core)

1. **Trip & group** - name, origin, destination, dates, currency, shareable join code/link, admin vs member, join timestamps, mark left/inactive.                            
2. **Route** - origin + destination + unlimited stops; add in the middle, reorder, edit; travel mode on every leg (car/cab, bus, train, flight, bike, walking) arrival/departure, stay duration, notes.     
3. **Expenses** - title, amount, category, date, payer, equal or exact split, fixed costs, rounding that always sums to the total.                                           
4. **Late joiner / early leaver** - default split list is people who were on the trip at the expense timestamp. Admins can explicitly include someone who was not.           
5. **Live balances** - net owed / owes at any time. 
6. **End-of-trip analysis** - totals, paid vs consumed, category pie, day-wise bar chart, debt-simplified settlement. 
7. **Sync** - all members share one trip record. Server-sent events plus polling. Concurrent route saves use a version check so a stale overwrite is rejected and the latest trip is reloaded.

   <img width="305" height="362" alt="image" src="https://github.com/user-attachments/assets/1968ce27-6ebf-459e-92e5-c725939e3d2e" />    <img width="573" height="440" alt="image" src="https://github.com/user-attachments/assets/bbcf21d5-9a9e-43fe-b5a7-e98a13708cd1" />   <img width="705" height="361" alt="image" src="https://github.com/user-attachments/assets/a5b5d5cb-5d01-4904-8475-f574278c619a" />   <img width="600" height="436" alt="image" src="https://github.com/user-attachments/assets/eff7f09a-03c3-47f4-b20d-3cf2e73fc1b6" /> <img width="300" height="436" alt="image" src="https://github.com/user-attachments/assets/6269f1d4-3eea-4bd5-93d8-73c2f621f5a5" />

## Extra features

- Pre-filled **Rajasthan demo** with persona logins for evaluators
- Route sketch map for known cities (no Maps API key)
- Travel time / distance estimates from haversine + mode speeds
- Per-stop place and food suggestions (offline catalog + generic fallback)
- Activity feed
- Copy invite link and copy settlement text
- Quick-add expense button on mobile
- Admin can reopen a closed trip during evaluation
- Deterministic money math covered by `npm run test:logic`
- Expense search, category filter, CSV export, and “your share” on each card
- Browser cache + merge so expenses are not wiped by a stale refresh
  
  <img width="208" height="149" alt="image" src="https://github.com/user-attachments/assets/f54fb338-afd5-4b07-8a2a-a0d6773a86f2" />  <img width="174" height="281" alt="image" src="https://github.com/user-attachments/assets/0ced0bb1-dc56-4470-a62b-9ce94eb16cca" /> <img width="434" height="241" alt="image" src="https://github.com/user-attachments/assets/01245d18-b3e8-464c-adca-3caef5129914" /> <img width="166" height="28" alt="image" src="https://github.com/user-attachments/assets/62099830-256e-4557-a4ac-77a9d3265c92" /> <img width="441" height="248" alt="image" src="https://github.com/user-attachments/assets/7f19442f-c675-4b03-91c8-7e7d75038ee0" /> <img width="461" height="266" alt="image" src="https://github.com/user-attachments/assets/1bf580c6-79f8-455f-b66a-93fc9efb9812" /> <img width="467" height="221" alt="image" src="https://github.com/user-attachments/assets/2080e7ff-b4bc-4e96-ac79-66960331b056" />


## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- JSON file store (`data/db.json` locally, `/tmp` on Vercel) with an in-process lock
- **Recharts** for category and day charts
- No LLM is used for money. Settlement is plain code in `src/lib/settlement.ts`

## How to run locally

You need Node.js 20+.

```bash
cd tripsplit
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- Click a demo persona, or **Create trip**, or **Join a trip** with code `RAJASTHAN`.
- Open a second browser (or a private window) as another persona to see the same trip. Add a stop or an expense; the other window updates.

```bash
npm run test:logic    # rounding + settlement checks
npm run build         # production build
npm start             # serve the production build
```

## Environment variables

None required. See `.env.example`.

Do not commit secrets. This project has no third-party API keys.

## Late joiner logic

A member is **on the trip at time T** if:

- `joinedAt <= T`, and
- they have no `leftAt`, or `leftAt >= T`

New expenses default to splitting among people who were on the trip at the expense date/time. Someone who joins on Day 4 is not added to Day 1–2 costs unless an **admin** ticks “explicitly include”.

The same rule applies after someone is marked left: later expenses skip them unless an admin includes them.

## Settlement logic

1. For each person, `net = amount paid − amount consumed`.
2. A payer who is also in the split is already netted; they do not owe themselves.
3. Only net debtors and creditors remain, which removes circular A→B→C→A chains.
4. Greedy matching: largest remaining debtor pays largest remaining creditor, until everyone is at zero. Shares are stored as integer paise so the parts always sum to the expense total (`splitEqual` gives leftover paise to the first people).

Demo numbers (Rajasthan seed):

| Person | Paid | Consumed | Net |
| Aman | ₹9,000 | ₹4,100 | +₹4,900 |
| Riya | ₹2,400 | ₹4,100 | −₹1,700 |
| Karan | ₹1,200 | ₹4,100 | −₹2,900 |
| Neha | ₹0 | ₹300 | −₹300 |

Settlement: Karan → Aman ₹2,900; Riya → Aman ₹1,700; Neha → Aman ₹300.

## Deploy

### Vercel

```bash
npx vercel
```

The demo trip is seeded automatically. Serverless instances keep data in memory/`/tmp`, so for a long-lived multi-user contest you can also deploy as a **Node server** (Render / Railway) with `npm run build && npm start` so `data/db.json` stays on disk.

### Render

- Build: `npm install && npm run build`
- Start: `npm start`

## Project layout

```
src/app/api/trips/     REST + SSE
src/lib/settlement.ts  balances + debt simplification
src/lib/split.ts       equal / exact shares
src/lib/eligibility.ts late joiner / early leaver
src/lib/seed.ts        Rajasthan demo
src/components/        UI
```

## Evaluator walkthrough (click-by-click)


**Live:** [https://tripsplit-chi-three.vercel.app](https://tripsplit-chi-three.vercel.app)

**How people work:** each person needs their **own browser profile**. Same Chrome window/tabs share a login, so joining as Kiran there will look like you renamed Rishi. Use **Incognito** (or another browser) for each extra member. Type a **new name** and click **Join as a new person**. There is no 2-person limit.

**Tabs inside a trip:** Overview · Route · Expenses · People · Settle

### Fastest path — pre-filled demo

The homepage **Rajasthan Trip** card is already at sample scenario step 7 (Ajmer is on the route, Neha joined Day 4, hotel / dinner / scooter exist).

1. Open the live site.
2. Click **Aman** (you are admin, code `RAJASTHAN`).
3. Optionally open Incognito and click **Riya** or **Neha** to see the same trip.

---

### 4.1 Trip and group management

**1. Create a trip (name, origin, destination, dates, currency)**

1. Homepage → **Create trip**.
2. Fill Your name, Trip name, Origin, Destination, Start, End, Base currency.
3. Click **Create trip**.
4. Pass: header shows title, `Origin → Destination`, dates, currency, chip **You are admin**.

**2. Invite via shareable link or join code**

1. Note the chip **Code XXXXXX**.
2. Click **Copy invite**.
3. Pass: clipboard has `/join?code=XXXXXX`. Homepage **Join a trip** also accepts the code.

**3. Join anytime + join date/time recorded**

1. Incognito → paste invite (or **Join a trip**).
2. Enter a new name → **Join trip**.
3. Tab **People**.
4. Pass: new person shows **Joined [date and time]**. Demo: open as **Neha** — joined 4 Mar 2026.

**4. Mark left / inactive (not charged later)**

1. As admin → **People** → **Mark left** on a member.
2. Chip becomes **left**; a left timestamp appears.
3. **Add expense** with a date **after** they left.
4. Pass: they show **off-trip at this date** and cannot be ticked unless admin enables the include checkbox.

**5. Roles: Trip Admin and Member**

1. **People**: creator is **admin**; joiners are **member**.
2. Only admin sees **Mark left**, **Make admin** / **Make member**, **Close trip**.

**6. Everyone sees the same data**

1. Window A = Aman, Window B = Riya (Incognito).
2. In A, add an expense or save a route change.
3. In B wait a few seconds or click **Sync**.
4. Pass: B sees the same data.

---

### 4.2 Route planning

Open tab **Route**.

**1. Origin, destination, and intermediate stops**

Demo already has Delhi → Jaipur → Ajmer → Pushkar → Udaipur (not a single A→B hop).

**2. Add / remove / edit / reorder, including in the middle**

- Edit the city name on a card.
- Arrow buttons reorder; trash removes (keep at least two stops).
- Between two stops click **Add stop in between**.
- Click **Save route for everyone**.

**3. Travel mode on every leg**

Dropdown between two stop cards: Car / cab, Bus, Train, Flight, Bike / two-wheeler, Walking. Different legs can differ. Save.

**4. Arrival, departure, stay hours, notes**

Fill those fields on a stop card → save. They persist after reload.

**5. Shared route**

Second window as another member → **Route**. They see the same order and modes after save.

---

### 4.3 Expense tracking

Bottom-right **Add expense**, or tab **Expenses**.

**1. Title, amount, category, date, payer, split people**

Categories: Stay, Food, Transport, Activities, Shopping, Other. Tick who is in the split → **Add expense**.

**2. Equal split and exact amounts**

- **Equal split**: auto shares that sum to the total.
- **Exact amounts**: type each person’s share; save fails if they do not sum to the total.

**3. Late joiner / early leaver**

Already in demo:

- Hotel and Day 2 dinner: Aman, Riya, Karan only.
- Scooter (Day 4): all four including Neha.

To prove admin override: add an expense dated **before** Neha’s join, try ticking Neha (locked / off-trip). Tick **Admin: include people who had not joined / had already left**, then include her. Same idea after **Mark left**.

**4. Fixed / inherent costs**

Tick **Inherent / fixed cost (hotel, tickets, cab booking)**. Demo: Jaipur hotel booking.

**5. Rounding**

Add ₹100 split equally among 3 people. Shares like 34 / 33 / 33 that add to **₹100.00**.

---

### 4.4 Live balances

Tab **Overview** → **Live balances**. Each person is **owed**, **owes**, or **settled**. Demo: Aman is owed; Riya, Karan, Neha owe.

---

### 4.5 End-of-trip analysis

1. As Aman click **Close trip**. Chip **Closed**; tab **Settle**.
2. Confirm on screen: total trip cost, paid vs consumed table, category pie, day-wise bar chart, minimised settlement (who pays whom).
3. Admin can **Reopen** if you still need to edit.

Demo settlement: Karan → Aman ₹2,900; Riya → Aman ₹1,700; Neha → Aman ₹300.

---

### 4.6 Frontend

- Shrink the window or use phone DevTools: tabs scroll, **Add expense** stays bottom-right.
- Loading: “Loading trip…”. Empty expenses: dashed empty state. Bad join code: red error.

### 4.7 Deployment

- Live URL: [https://tripsplit-chi-three.vercel.app](https://tripsplit-chi-three.vercel.app)


---

### Section 5 — edge cases

| Scenario | What to click | Pass if |
|---|---|---|
| Joins mid-trip | Demo Neha, or join a new person and open older expenses | They are not on earlier splits |
| Leaves early | **People** → **Mark left** → expense after that time | Off-trip; not in default split |
| Split among only some | Untick some people on an expense | Only ticked people move; others unchanged |
| Payer is in the split | Aman paid hotel and is in the split | Aman is owed paid − his share, not the full ₹9,000 |
| Uneven divide | ₹100 / 3 people | Shares sum to ₹100.00 |
| Circular debts | New trip: A pays 300 split A+B; B pays 300 split B+C; C pays 300 split C+A → **Settle** | Nets to even (no A→B→C→A loop of payments) |
| Two people edit at once | Two windows on **Route**, both save | One wins; the other gets a conflict message and reloads — no silent overwrite |
| Stop added in the middle | **Add stop in between** Jaipur and Pushkar → Ajmer → save | Order updates for everyone |
| Travel mode changed | Change the dropdown between two stops → save | New mode is stored and shown |

---

### Sample scenario (illustrative)

**A. Show the finished story (~30 seconds)**

1. Homepage → **Aman**.
2. **Route**: Delhi → Jaipur → Ajmer → Pushkar → Udaipur; train / cab / cab / bus. Map, km, hours, and “Local ideas” are extra (step 8).
3. **Expenses**: hotel ₹9,000 fixed (3 people); dinner ₹2,400 Day 2 (3 people); scooter ₹1,200 Day 4 (4 people).
4. **People**: Neha joined Day 4.
5. **Close trip** → charts + settlement.

**B. Recreate from scratch**

1. Aman **Create trip** “Rajasthan Trip”, Delhi → Udaipur, 6-day dates, INR. **Copy invite**. Others join as Riya and Karan from Incognito.
2. **Route**: add Jaipur and Pushkar. Modes: Delhi→Jaipur Train, Jaipur→Pushkar Car/cab, Pushkar→Udaipur Bus. Save.
3. Hotel booking ₹9,000, Stay, Aman paid, equal among three, tick **fixed cost**.
4. Dinner ₹2,400, Food, Day 2, Riya paid, equal among three.
5. **Add stop in between** Jaipur and Pushkar → Ajmer → save. Other member **Sync**.
6. New Incognito → invite → **Neha**. **People** shows join time.
7. Scooter ₹1,200, Transport, Day 4, Karan paid, equal among **four**. Hotel and dinner still exclude Neha.
8. **Route**: map, travel times, local food/places.
9. Aman → **Close trip** → **Settle**.

**Some Points To Be Noted**
1. RAJASTHAN Trip and its demo code is just for illustration purposes. You can create any trip with any demo code.
2. Sometimes a refresh is required on admin to update who all left before adding the expense , so that their names get unmarked. This can be improved later.
3. Currently we can run on different browsers , later a dedicated authentication system with proper login/logout functionality can be added in a future version.

---

**Built with ❤️ for the GDG IIT Patna × Hack2Skill Hackathon.**

*Plan Together. Split Fairly.* 🚀



