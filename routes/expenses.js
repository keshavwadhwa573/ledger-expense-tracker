// routes/expenses.js
// Full CRUD for expenses using MongoDB via the Expense model.
// Every route is protected (see server.js), so req.userId is always
// available -- every query filters by it, so a user can only ever
// see/edit/delete their OWN expenses.

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Expense = require('../models/Expense');

// GET /api/expenses -> list expenses for the logged-in user
// Optional query params: ?category=Food&month=2026-07
router.get('/', async (req, res) => {
  try {
    const { category, month } = req.query;
    const filter = { user: req.userId };

    if (category) filter.category = category;

    if (month) {
      // month looks like "2026-07" -- build a date range for that whole month
      const [year, monthNum] = month.split('-').map(Number);
      const start = new Date(year, monthNum - 1, 1);
      const end = new Date(year, monthNum, 1);
      filter.expenseDate = { $gte: start, $lt: end };
    }

    const expenses = await Expense.find(filter).sort({ expenseDate: -1 });
    res.json(expenses.map(formatExpense));
  } catch (err) {
    console.error('Get expenses error:', err);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// POST /api/expenses -> add a new expense
router.post('/', async (req, res) => {
  try {
    const { amount, category, note, expense_date } = req.body;

    if (!amount || !category || !expense_date) {
      return res.status(400).json({ error: 'amount, category, and expense_date are required' });
    }
    if (isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ error: 'amount must be a positive number' });
    }

    const expense = await Expense.create({
      user: req.userId,
      amount,
      category,
      note: note || '',
      expenseDate: new Date(expense_date)
    });

    res.status(201).json({ message: 'Expense added', expenseId: expense._id });
  } catch (err) {
    console.error('Add expense error:', err);
    res.status(500).json({ error: 'Failed to add expense' });
  }
});

// PUT /api/expenses/:id -> update an existing expense
router.put('/:id', async (req, res) => {
  try {
    const { amount, category, note, expense_date } = req.body;

    const expense = await Expense.findOne({ _id: req.params.id, user: req.userId });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    expense.amount = amount;
    expense.category = category;
    expense.note = note || '';
    expense.expenseDate = new Date(expense_date);
    await expense.save();

    res.json({ message: 'Expense updated' });
  } catch (err) {
    console.error('Update expense error:', err);
    res.status(500).json({ error: 'Failed to update expense' });
  }
});

// DELETE /api/expenses/:id -> delete an expense
router.delete('/:id', async (req, res) => {
  try {
    const result = await Expense.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!result) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    console.error('Delete expense error:', err);
    res.status(500).json({ error: 'Failed to delete expense' });
  }
});

// GET /api/expenses/summary/monthly -> total spent per category this month
router.get('/summary/monthly', async (req, res) => {
  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const results = await Expense.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId), expenseDate: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total_spent: { $sum: '$amount' } } }
    ]);

    res.json(results.map(r => ({ category: r._id, total_spent: r.total_spent })));
  } catch (err) {
    console.error('Summary error:', err);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

// Reshapes a Mongoose expense document into the flat format the frontend expects
function formatExpense(exp) {
  return {
    id: exp._id,
    amount: exp.amount,
    category: exp.category,
    note: exp.note,
    expense_date: exp.expenseDate.toISOString().split('T')[0]
  };
}

module.exports = router;
