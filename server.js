// server.js
// Entry point of the application. Connects to MongoDB, sets up Express,
// wires up all routes, and serves the frontend from "public".

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./db');
const authRoutes = require('./routes/auth');
const expenseRoutes = require('./routes/expenses');
const budgetRoutes = require('./routes/budgets');
const authenticateToken = require('./middleware/auth');

const app = express();

connectDB(); // connect to MongoDB before accepting requests

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Public routes (no login required)
app.use('/api/auth', authRoutes);

// Protected routes (require a valid JWT token)
app.use('/api/expenses', authenticateToken, expenseRoutes);
app.use('/api/budgets', authenticateToken, budgetRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
