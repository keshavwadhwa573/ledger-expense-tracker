// models/Budget.js
// Stores one monthly spending limit per (user, category) pair.

const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  monthlyLimit: {
    type: Number,
    required: true,
    min: 0.01
  }
}, { timestamps: true });

// Ensures a user can only have ONE budget per category
// (setting the same category again updates it instead of duplicating)
budgetSchema.index({ user: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
