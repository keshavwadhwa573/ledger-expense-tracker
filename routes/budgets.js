// routes/budgets.js
// Lets a user set a monthly spending limit per category, and checks
// whether they've gone over it based on this month's expenses.

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');

// GET /api/budgets -> list this user's budgets with current spend + over-budget flag
router.get('/', async (req, res) => {
  try {
    const budgets = await Budget.find({ user: req.userId });

    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const spending = await Expense.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId), expenseDate: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } }
    ]);

    const spendMap = {};
    spending.forEach(row => { spendMap[row._id] = row.spent; });

    const result = budgets.map(b => {
      const spent = spendMap[b.category] || 0;
      return {
        category: b.category,
        monthly_limit: b.monthlyLimit,
        spent,
        over_budget: spent > b.monthlyLimit
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Get budgets error:', err);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

// POST /api/budgets -> set or update a budget for a category
// "upsert" = update if it exists, insert if it doesn't -- avoids duplicates
// for the same (user, category) pair, similar to MySQL's
// "ON DUPLICATE KEY UPDATE" used in the original version.
router.post('/', async (req, res) => {
  try {
    const { category, monthly_limit } = req.body;

    if (!category || !monthly_limit || Number(monthly_limit) <= 0) {
      return res.status(400).json({ error: 'category and a positive monthly_limit are required' });
    }

    await Budget.findOneAndUpdate(
      { user: req.userId, category },
      { monthlyLimit: monthly_limit },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: 'Budget saved' });
  } catch (err) {
    console.error('Set budget error:', err);
    res.status(500).json({ error: 'Failed to save budget' });
  }
});

module.exports = router;
