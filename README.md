# Ledger — Personal Expense Tracker (MongoDB version)

Same app as before, but using **MongoDB + Mongoose** instead of MySQL —
no schema/SQL setup needed, just a running MongoDB instance.

**Stack:** HTML, CSS, JavaScript (frontend) · Node.js + Express (backend) · MongoDB + Mongoose (database) · JWT + bcrypt (auth)

## Project structure
```
expense-tracker-mongo/
├── server.js              # Express app entry point, connects to MongoDB
├── db.js                  # Mongoose connection setup
├── models/
│   ├── User.js            # username + hashed password
│   ├── Expense.js         # amount, category, note, date, linked to a user
│   └── Budget.js          # monthly limit per (user, category)
├── middleware/
│   └── auth.js            # JWT verification middleware
├── routes/
│   ├── auth.js            # /api/auth (register, login)
│   ├── expenses.js        # /api/expenses (CRUD)
│   └── budgets.js         # /api/budgets (set + check budgets)
└── public/
    ├── index.html
    ├── style.css
    └── script.js           # frontend logic (unchanged from the MySQL version --
                             # it just talks to the same API endpoints)
```

## Setup

1. **Make sure MongoDB is running.**
   - If installed as a Windows service, it's usually already running in the background.
   - To check: open a terminal and run `mongosh` — if it connects, MongoDB is running.
   - If not running, start it via the "MongoDB" service in Windows Services, or run `mongod` manually.

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   Copy-Item .env.example .env
   ```
   Then open `.env` — the default `MONGODB_URI` usually works as-is for a local install:
   ```
   MONGODB_URI=mongodb://127.0.0.1:27017/expense_tracker
   JWT_SECRET=replace_this_with_a_long_random_string
   PORT=3000
   ```
   (Just make sure `JWT_SECRET` is some random string — it doesn't need to match anything, you're making it up.)

4. **Run the server:**
   ```bash
   npm start
   ```
   You should see:
   ```
   Connected to MongoDB
   Server running at http://localhost:3000
   ```

5. Open `http://localhost:3000` in your browser.

## Key differences from the MySQL version (good to understand for interviews)

- **No schema file needed.** MongoDB is schema-less at the database level —
  Mongoose enforces structure at the *application* level instead, through
  the schemas defined in `models/`.
- **IDs**: MongoDB uses `_id` (an ObjectId) instead of an auto-incrementing
  integer `id`.
- **Relationships**: instead of a `user_id` foreign key column + a SQL
  `JOIN`, each `Expense`/`Budget` document stores a reference
  (`user: ObjectId`) to its owning `User` document.
- **Aggregation**: instead of SQL's `GROUP BY`, MongoDB uses an
  **aggregation pipeline** (`$match`, `$group`) to sum expenses by category
  — see `routes/budgets.js` and the `/summary/monthly` route in
  `routes/expenses.js`.
- **Upsert**: instead of SQL's `INSERT ... ON DUPLICATE KEY UPDATE`,
  Mongoose uses `findOneAndUpdate(..., { upsert: true })` to update a
  budget if it exists or create it if it doesn't.

## Possible improvements (good talking points)
- Add pagination for large expense lists
- Add a spending chart (Chart.js) broken down by category
- Move JWT from localStorage to an httpOnly cookie
- Add schema-level validation messages (Mongoose supports custom error messages)
- Write automated tests for the API routes
