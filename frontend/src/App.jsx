import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PlusCircle, Trash2, Edit3, LogIn, TrendingUp, TrendingDown, Wallet, Download, PieChart, LogOut, Menu, X } from 'lucide-react';
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = `${import.meta.env.VITE_API_URL}/api/transactions`;

const App = () => {
  const [transactions, setTransactions] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    type: 'received',
    date: new Date().toISOString().split('T')[0],
    description: ''
  });

  useEffect(() => { fetchTransactions(); }, []);

  const fetchTransactions = async () => {
    try {
      const res = await axios.get(API_URL);
      setTransactions(res.data);
    } catch (err) { console.error("Fetch failed", err); }
  };

  const getHeaders = () => ({
    headers: { username: "kd", password: "kiss miss pandu" }
  });

  const handleLogin = () => {
    if (isAdmin) {
      setIsAdmin(false);
      return;
    }
    const user = prompt("Admin Username:");
    const pass = prompt("Admin Password:");
    if (user === "kd" && pass === "kiss miss pandu") setIsAdmin(true);
    else alert("Access Denied");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData, amount: Number(formData.amount) };
    try {
      if (editingId) {
        await axios.put(`${API_URL}/${editingId}`, payload, getHeaders());
        setEditingId(null);
      } else {
        await axios.post(API_URL, payload, getHeaders());
      }
      setFormData({ amount: '', type: 'received', date: new Date().toISOString().split('T')[0], description: '' });
      fetchTransactions();
    } catch (err) { alert("Action failed"); }
  };

  const deleteRecord = async (id) => {
    if (window.confirm("Delete this entry?")) {
      await axios.delete(`${API_URL}/${id}`, getHeaders());
      fetchTransactions();
    }
  };

  const startEdit = (t) => {
    setEditingId(t._id);
    setFormData({ amount: t.amount, type: t.type, date: t.date.split('T')[0], description: t.description });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalReceived = transactions.filter(t => t.type === 'received').reduce((a, b) => a + b.amount, 0);
  const totalSpent = transactions.filter(t => t.type === 'spent').reduce((a, b) => a + b.amount, 0);
  const balance = totalReceived - totalSpent;

  // --- NEW PDF GENERATION LOGIC ---
  const generatePDF = () => {
    const doc = new jsPDF();
    
    // Add Title
    doc.setFontSize(20);
    doc.setTextColor(40);
    doc.text("WealthTrack Financial Report", 14, 22);
    
    // Add Summary Information
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
    
    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.text(`Total Income: Rs ${totalReceived.toLocaleString()}`, 14, 40);
    doc.text(`Total Expense: Rs ${totalSpent.toLocaleString()}`, 14, 46);
    doc.text(`Current Balance: Rs ${balance.toLocaleString()}`, 14, 52);

    // Prepare Table Data
    const tableColumn = ["Date", "Description", "Type", "Amount (Rs)"];
    const tableRows = [];

    transactions.forEach(transaction => {
      const transactionData = [
        new Date(transaction.date).toLocaleDateString(),
        transaction.description || 'General Transaction',
        transaction.type.toUpperCase(),
        transaction.amount.toLocaleString(),
      ];
      tableRows.push(transactionData);
    });

    // Generate Table using autoTable
    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 60,
      theme: 'striped',
      headStyles: { fillColor: [99, 102, 241] }, // Matches your Indigo-500 theme
      styles: { fontSize: 10, cellPadding: 3 },
      alternateRowStyles: { fillColor: [241, 245, 249] } // Slate-100
    });

    // Save the PDF
    doc.save(`WealthTrack_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans pb-10">
      
      {/* BACKGROUND DECORATION */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 blur-[120px] rounded-full" />
      </div>

      {/* RESPONSIVE NAVBAR */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-[100]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <Wallet className="text-white" size={20} />
            </div>
            <h1 className="text-lg font-black tracking-tight text-white uppercase hidden xs:block">
              Wealth<span className="text-indigo-400">Track</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* UPDATED BUTTON HERE */}
            <button 
              onClick={generatePDF} 
              className="p-2 sm:px-4 sm:py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-bold flex items-center gap-2 transition-all border border-slate-700"
            >
              <Download size={18} />
              <span className="hidden sm:inline">Report</span>
            </button>
            <button 
              onClick={handleLogin}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${isAdmin ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'}`}
            >
              {isAdmin ? <LogOut size={18} /> : <LogIn size={18} />}
              <span className="hidden xs:inline">{isAdmin ? 'Logout' : 'Admin'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        
        {/* SUMMARY SECTION - Responsive Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <SummaryCard label="Income" value={totalReceived} type="received" icon={<TrendingUp />} />
          <SummaryCard label="Expense" value={totalSpent} type="spent" icon={<TrendingDown />} />
          <SummaryCard label="Balance" value={balance} type="balance" icon={<PieChart />} className="sm:col-span-2 lg:col-span-1" />
        </section>

        {/* ADMIN FORM - Mobile Optimized */}
        <AnimatePresence>
          {isAdmin && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-2xl">
                <h2 className="text-white font-bold mb-4 flex items-center gap-2">
                  <PlusCircle size={20} className="text-indigo-400" />
                  {editingId ? 'Update Transaction' : 'New Transaction'}
                </h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">Amount (₹)</label>
                    <input className="custom-input w-full" type="number" placeholder="0.00" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">Type</label>
                    <select className="custom-input w-full" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                      <option value="received">Received (+)</option>
                      <option value="spent">Spent (-)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">Date</label>
                    <input className="custom-input w-full" type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                  </div>
                  <div className="md:col-span-4 flex flex-col md:flex-row gap-4 pt-2">
                    <input className="custom-input flex-1" type="text" placeholder="Description (e.g. Project Payment)" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                    <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-black transition-all shadow-lg shadow-indigo-600/30">
                      {editingId ? 'Update Entry' : 'Add Record'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TRANSACTIONS LIST */}
        <div className="space-y-4">
          <div className="flex justify-between items-end px-2">
            <div>
              <h3 className="text-white font-bold text-xl">History</h3>
              <p className="text-slate-500 text-xs">Your financial timeline</p>
            </div>
          </div>
          
          <div className="grid gap-3">
            {transactions.map(t => (
              <motion.div
                layout
                key={t._id}
                className="bg-slate-900/50 border border-slate-800 hover:border-slate-600 p-4 rounded-2xl flex flex-wrap sm:flex-nowrap justify-between items-center gap-4 transition-all group"
              >
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <div className={`p-3 rounded-xl flex-shrink-0 ${t.type === 'received' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {t.type === 'received' ? <TrendingUp size={20}/> : <TrendingDown size={20}/>}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-lg font-black text-white leading-tight">₹{t.amount.toLocaleString()}</p>
                    <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider truncate">
                      {t.description || 'General Transaction'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between w-full sm:w-auto gap-4 border-t border-slate-800/50 sm:border-0 pt-3 sm:pt-0">
                  <div className="flex flex-col items-start sm:items-end">
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase mb-1 ${t.type === 'received' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                      {t.type}
                    </span>
                    <p className="text-[10px] text-slate-500 font-medium">{new Date(t.date).toLocaleDateString()}</p>
                  </div>

                  {isAdmin && (
                    <div className="flex gap-1">
                      <button onClick={() => startEdit(t)} className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"><Edit3 size={16} /></button>
                      <button onClick={() => deleteRecord(t._id)} className="p-2.5 hover:bg-rose-500/10 rounded-xl text-slate-400 hover:text-rose-400 transition-colors"><Trash2 size={16} /></button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      <style jsx>{`
        .custom-input {
          background: #1e293b;
          border: 2px solid #334155;
          color: white;
          padding: 12px 16px;
          border-radius: 12px;
          outline: none;
          font-weight: 600;
          transition: all 0.2s;
        }
        .custom-input:focus {
          border-color: #6366f1;
          background: #0f172a;
        }
        @media (max-width: 400px) {
          .xs\\:hidden { display: none; }
          .xs\\:block { display: block; }
        }
      `}</style>
    </div>
  );
};

const SummaryCard = ({ label, value, type, icon, className = "" }) => {
  const configs = {
    received: "from-emerald-500/20 to-emerald-600/5 border-emerald-500/20 text-emerald-400",
    spent: "from-rose-500/20 to-rose-600/5 border-rose-500/20 text-rose-400",
    balance: "from-indigo-500/20 to-indigo-600/5 border-indigo-500/20 text-indigo-400"
  };

  return (
    <div className={`relative overflow-hidden p-6 rounded-3xl border bg-gradient-to-br backdrop-blur-sm ${configs[type]} ${className}`}>
      <div className="absolute right-[-10%] bottom-[-10%] opacity-10 scale-[2.5] rotate-12">
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">{label}</p>
      <h2 className="text-3xl font-black tracking-tight">₹{value.toLocaleString()}</h2>
    </div>
  );
};

export default App;