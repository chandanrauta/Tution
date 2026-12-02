import { useEffect, useState } from 'react';
import { getEnquiries, addEnquiry, convertEnquiry, deleteEnquiry } from '../api';

const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  '1st', '2nd', '3rd', '4th', '5th', '6th',
  '7th', '8th', '9th', '10th', '11th', '12th',
];

const EMPTY_FORM = {
  name: '',
  batchChoice: '10th',
  customBatch: '',
  parent_phone: '',
  expected_fee: '',
  follow_up_date: '',
  notes: '',
};

export default function Enquiries() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  async function load() {
    const data = await getEnquiries();
    setList(Array.isArray(data) ? data : []);
  }

  useEffect(() => { load(); }, []);

  function handlePhoneChange(val) {
    let digits = val.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    setForm({ ...form, parent_phone: digits.slice(0, 10) });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Student name is required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.parent_phone)) {
      setError('Enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }

    const finalBatch = form.batchChoice === 'OTHER' ? form.customBatch.trim() : form.batchChoice;
    const res = await addEnquiry({ ...form, batch: finalBatch });
    if (res.error) {
      setError(res.error);
      return;
    }

    setForm(EMPTY_FORM);
    load();
  }

  async function handleAdmit(item) {
    if (!window.confirm(`Admit ${item.name} into Students list?`)) return;
    await convertEnquiry(item.id);
    load();
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this enquiry?')) return;
    await deleteEnquiry(id);
    load();
  }

  return (
    <div>
      <h2>Enquiries ({list.length})</h2>

      <form onSubmit={handleSubmit} className="card form-grid">
        <input
          placeholder="Student Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <select
          value={form.batchChoice}
          onChange={(e) => setForm({ ...form, batchChoice: e.target.value })}
          style={{ width: '100%', padding: '11px 12px', border: '1px solid #cbd5e1', borderRadius: '10px', fontSize: '15px', background: '#f8fafc' }}
        >
          {STANDARD_CLASSES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
          <option value="OTHER">Other (Custom Batch)</option>
        </select>

        {form.batchChoice === 'OTHER' && (
          <input
            placeholder="Custom Batch"
            value={form.customBatch}
            onChange={(e) => setForm({ ...form, customBatch: e.target.value })}
            required
          />
        )}

        <input
          type="tel"
          placeholder="Parent Phone (10-digit) *"
          value={form.parent_phone}
          onChange={(e) => handlePhoneChange(e.target.value)}
          maxLength={10}
          required
        />
        <input
          type="number"
          placeholder="Agreed Monthly Fee (₹)"
          value={form.expected_fee}
          onChange={(e) => setForm({ ...form, expected_fee: e.target.value })}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="sub" style={{ margin: 0, whiteSpace: 'nowrap' }}>Follow-up:</span>
          <input
            type="date"
            value={form.follow_up_date}
            onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
            style={{ flex: 1 }}
          />
        </div>
        <input
          placeholder="Notes (e.g. Demo on Monday)"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />

        {error && <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>{error}</div>}

        <button type="submit" className="btn-primary">Save Enquiry</button>
      </form>

      <div className="list">
        {list.map((item) => (
          <div key={item.id} className="card row">
            <div>
              <strong>{item.name}</strong> {item.batch && <span className="tag">{item.batch}</span>}
              <div className="sub">
                ₹{item.expected_fee}/mo · {item.parent_phone}
                {item.follow_up_date ? ` · Follow-up: ${item.follow_up_date}` : ''}
              </div>
              {item.notes && <div className="sub" style={{ color: '#334155' }}>Note: {item.notes}</div>}
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <a
                href={`tel:+91${item.parent_phone}`}
                className="btn-outline"
                style={{ color: '#1d4ed8', borderColor: '#bfdbfe' }}
              >
                Call
              </a>
              <button onClick={() => handleAdmit(item)} className="btn-present">
                Admit ✓
              </button>
              <button onClick={() => handleDelete(item.id)} className="btn-absent">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}