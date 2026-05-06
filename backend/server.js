const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ Connected to MongoDB Atlas'))
    .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// --- DATABASE SCHEMA & MODEL ---
const transactionSchema = new mongoose.Schema({
    date: { type: Date, required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['received', 'spent'], required: true },
    description: { type: String, default: "Family Transaction" }
}, { timestamps: true }); // Tracks when records were created/updated

const Transaction = mongoose.model('Transaction', transactionSchema);

// --- AUTH HELPER ---
// Small function to reuse for all Admin-only routes
const isAdmin = (req) => {
    const { username, password } = req.headers;
    return username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD;
};

// --- API ROUTES (CRUD) ---

/** 
 * [READ ALL] - GET /api/transactions
 * For the main dashboard father sees
 */
app.get('/api/transactions', async (req, res) => {
    try {
        const records = await Transaction.find().sort({ date: -1 });
        res.status(200).json(records);
    } catch (error) {
        res.status(500).json({ message: "Error fetching data", error });
    }
});

/** 
 * [CREATE] - POST /api/transactions
 * Add new entry from Admin Panel
 */
app.post('/api/transactions', async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });

    try {
        const newTransaction = new Transaction(req.body);
        await newTransaction.save();
        res.status(201).json(newTransaction);
    } catch (error) {
        res.status(400).json({ message: "Error saving data", error });
    }
});

/** 
 * [UPDATE] - PUT /api/transactions/:id
 * Edit existing entry (Fixing mistakes)
 */
app.put('/api/transactions/:id', async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });

    try {
        const updatedTransaction = await Transaction.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true } // Returns the modified document rather than the original
        );
        if (!updatedTransaction) return res.status(404).json({ message: "Record not found" });
        res.status(200).json(updatedTransaction);
    } catch (error) {
        res.status(400).json({ message: "Error updating data", error });
    }
});

/** 
 * [DELETE] - DELETE /api/transactions/:id
 * Remove an entry permanently
 */
app.delete('/api/transactions/:id', async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });

    try {
        const deletedRecord = await Transaction.findByIdAndDelete(req.params.id);
        if (!deletedRecord) return res.status(404).json({ message: "Record not found" });
        res.status(200).json({ message: "Record deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Error deleting data", error });
    }
});

// --- SERVER INITIALIZATION ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server active on port ${PORT}`);
});