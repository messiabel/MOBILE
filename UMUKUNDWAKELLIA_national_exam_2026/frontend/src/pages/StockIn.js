import React, { useEffect, useState } from 'react';
import API from '../api';

const CONSTRUCTION_ITEMS = [
  'Iron Sheets', 'Cement', 'Steel Bars', 'Timber', 'Bricks', 'Sand', 'Gravel',
  'PVC Pipes', 'Electric Cables', 'Paint', 'Nails', 'Roofing Tiles', 'Glass Panes',
  'Plywood', 'Concrete Blocks', 'Other',
];

const emptyForm = {
  itemName: '', description: '', quantityIn: '', totalQuantityIn: '', supplierName: '', stockInDate: '',
};

export default function StockIn() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState('');
  const [customItem, setCustomItem] = useState('');

  const fetchRecords = async () => {
    const res = await API.get('/stockin');
    setRecords(res.data);
  };

  useEffect(() => { fetchRecords(); }, []);

  const handleItemSelect = (value) => {
    setSelectedItem(value);
    setCustomItem('');
    setForm(f => ({ ...f, itemName: value !== 'Other' ? value : '' }));
  };

  const validate = () => {
    const { itemName, quantityIn, totalQuantityIn, stockInDate } = form;
    if (!itemName.trim()) return 'Item name is required.';
    const qIn = Number(quantityIn);
    const tqIn = Number(totalQuantityIn);
    if (!quantityIn || qIn <= 0) return 'Quantity In must be a positive number.';
    if (!totalQuantityIn || tqIn <= 0) return 'Total Quantity In must be a positive number.';
    if (tqIn < qIn) return 'Total Quantity In must be greater than or equal to Quantity In.';
    if (!stockInDate) return 'Date is required.';
    if (new Date(stockInDate) > new Date()) return 'Date cannot be in the future.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    try {
      if (editId) {
        await API.put(`/stockin/${editId}`, form);
        setSuccess('Record updated successfully');
      } else {
        await API.post('/stockin', form);
        setSuccess('Stock in recorded successfully');
      }
      setForm(emptyForm);
      setEditId(null);
      setShowForm(false);
      setSelectedItem('');
      setCustomItem('');
      fetchRecords();
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving record');
    }
  };

  const today = new Date().toLocaleDateString('en-CA');

  const handleEdit = (rec) => {
    const isPreset = CONSTRUCTION_ITEMS.slice(0, -1).includes(rec.itemName);
    setSelectedItem(isPreset ? rec.itemName : 'Other');
    setCustomItem(isPreset ? '' : rec.itemName);
    setForm({
      itemName: rec.itemName,
      description: rec.description || '',
      quantityIn: rec.quantityIn,
      totalQuantityIn: rec.totalQuantityIn,
      supplierName: rec.supplierName || '',
      stockInDate: rec.stockInDate ? new Date(rec.stockInDate).toLocaleDateString('en-CA') : '',
    });
    setEditId(rec.stockIn_id);
    setShowForm(true);
    setError(''); setSuccess('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    await API.delete(`/stockin/${id}`);
    fetchRecords();
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-black">Stock In Records</h2>
        <button
          onClick={() => { setShowForm(!showForm); setForm(emptyForm); setEditId(null); setError(''); setSuccess(''); setSelectedItem(''); setCustomItem(''); }}
          className="text-white px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: '#1D4ED8' }}
        >
          {showForm ? 'Cancel' : '+ Add Stock In'}
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
      {success && <div className="bg-green-100 text-green-700 px-4 py-2 rounded mb-4 text-sm">{success}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-4" style={{ border: '1px solid #c7d2fe' }}>
          <div>
            <label className="block text-sm font-semibold text-black mb-1">Item Name</label>
            <select
              required
              className="w-full rounded-lg px-3 py-2 focus:outline-none text-black text-sm"
              style={{ border: '2px solid #1D4ED8' }}
              value={selectedItem}
              onChange={(e) => handleItemSelect(e.target.value)}
            >
              <option value="">-- Select Item --</option>
              {CONSTRUCTION_ITEMS.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          {selectedItem === 'Other' && (
            <div>
              <label className="block text-sm font-semibold text-black mb-1">Specify Item</label>
              <input
                type="text"
                required
                className="w-full rounded-lg px-3 py-2 focus:outline-none text-black text-sm"
                style={{ border: '2px solid #1D4ED8' }}
                value={customItem}
                onChange={(e) => { setCustomItem(e.target.value); setForm(f => ({ ...f, itemName: e.target.value })); }}
              />
            </div>
          )}
          {[
            { label: 'Description', key: 'description', type: 'text' },
            { label: 'Quantity In', key: 'quantityIn', type: 'number', required: true },
            { label: 'Total Quantity In', key: 'totalQuantityIn', type: 'number', required: true },
            { label: 'Supplier Name', key: 'supplierName', type: 'text' },
            { label: 'Date', key: 'stockInDate', type: 'date', required: true, max: today },
          ].map(({ label, key, type, required, max }) => (
            <div key={key}>
              <label className="block text-sm font-semibold text-black mb-1">{label}</label>
              <input
                type={type}
                required={required}
                max={max}
                className="w-full rounded-lg px-3 py-2 focus:outline-none text-black text-sm"
                style={{ border: '2px solid #1D4ED8' }}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <button type="submit" className="text-white px-6 py-2 rounded-lg text-sm font-semibold" style={{ background: '#312E81' }}>
              {editId ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl shadow">
        <table className="min-w-full bg-white">
          <thead className="text-white text-sm" style={{ background: '#312E81' }}>
            <tr>
              {['#', 'Item Name', 'Description', 'Qty In', 'Total Qty In', 'Supplier', 'Date', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr key={r.stockIn_id} style={{ background: i % 2 === 0 ? '#EEF2FF' : '#ffffff' }}>
                <td className="px-4 py-3 text-sm text-black">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-semibold text-black">{r.itemName}</td>
                <td className="px-4 py-3 text-sm text-black">{r.description || '-'}</td>
                <td className="px-4 py-3 text-sm text-black">{r.quantityIn}</td>
                <td className="px-4 py-3 text-sm text-black">{r.totalQuantityIn}</td>
                <td className="px-4 py-3 text-sm text-black">{r.supplierName || '-'}</td>
                <td className="px-4 py-3 text-sm text-black">{r.stockInDate ? new Date(r.stockInDate).toLocaleDateString('en-CA') : '-'}</td>
                <td className="px-4 py-3 text-sm flex gap-2">
                  <button onClick={() => handleEdit(r)} className="text-white px-3 py-1 rounded text-xs font-medium" style={{ background: '#1D4ED8' }}>Edit</button>
                  <button onClick={() => handleDelete(r.stockIn_id)} className="text-white px-3 py-1 rounded text-xs font-medium" style={{ background: '#312E81' }}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr><td colSpan={8} className="text-center py-6 text-gray-400">No records found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
