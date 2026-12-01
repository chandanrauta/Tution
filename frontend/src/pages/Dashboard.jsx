import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStudents, getAttendance, getFees, groupByBatch } from '../api';

function getInstituteName() {
  try {
    const inst = JSON.parse(localStorage.getItem('tuition_institute') || '{}');
    return inst.institute_name || 'Triad Study Circle';
  } catch {
    return 'Triad Study Circle';
  }
}

function buildWaLink(phone, message) {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = '91' + digits.slice(1);
  else if (digits.length === 10) digits = '91' + digits;
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export default function Dashboard() {
  const [summary, setSummary] = useState({ students: 0, present: 0, absent: 0, pendingFees: 0 });
  const [studentList, setStudentList] = useState([]);
  const [noticeBatch, setNoticeBatch] = useState('ALL');
  const [noticeText, setNoticeText] = useState('');
  const [sentIds, setSentIds] = useState({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const month = today.slice(0, 7);

    Promise.all([getStudents(), getAttendance(today), getFees(month)]).then(
      ([students, att, fees]) => {
        const list = Array.isArray(students) ? students : [];
        const attRecords = att?.records || [];
        const feeRecords = fees?.records || [];

        const present = attRecords.filter((r) => r.status === 'PRESENT').length;
        const absent = attRecords.filter((r) => r.status === 'ABSENT').length;
        const pendingFees = feeRecords.reduce(
          (sum, r) => sum + Math.max(0, r.amount - (r.paid_amount || 0)),
          0
        );

        setStudentList(list);
        setSummary({ students: list.length, present, absent, pendingFees });
      }
    );
  }, []);

  const instName = getInstituteName();
  const grouped = groupByBatch(studentList);
  const batchNames = grouped.map(([b]) => b);
  const targetStudents =
    noticeBatch === 'ALL'
      ? studentList
      : studentList.filter((s) => ((s.batch || '').trim() || 'Other / No Batch') === noticeBatch);

  const fullMessage = noticeText.trim()
    ? `ନମସ୍କାର! ${noticeText.trim()} - ${instName}`
    : '';

  const sentCount = targetStudents.filter((s) => sentIds[s.id]).length;

  function markSent(id) {
    setSentIds((prev) => ({ ...prev, [id]: true }));
  }

  function handleCopy() {
    if (!fullMessage) return;
    navigator.clipboard.writeText(fullMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <h2>Dashboard</h2>
      <div className="stats-row">
        <div className="card">Active Students<div className="big">{summary.students}</div></div>
        <div className="card">Today Present / Absent<div className="big">{summary.present} / {summary.absent}</div></div>
        <div className="card">Pending Fees (This Month)<div className="big">₹{summary.pendingFees}</div></div>
      </div>

      <div className="tabs">
        <Link to="/students" className="btn-primary">+ Register Student</Link>
        <Link to="/attendance" className="btn-outline">Take Attendance</Link>
        <Link to="/fees" className="btn-outline">Collect Fees</Link>
      </div>

      <div className="card" style={{ marginTop: '20px' }}>
        <div className="header-row" style={{ marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '17px' }}>Send Notice to Parents</h3>
          {Object.keys(sentIds).length > 0 && (
            <button onClick={() => setSentIds({})} className="btn-outline" style={{ minHeight: '32px', padding: '4px 10px', fontSize: '12px' }}>
              Reset Ticks
            </button>
          )}
        </div>

        <div className="tabs" style={{ marginTop: 0, marginBottom: '10px' }}>
          <button
            type="button"
            onClick={() => setNoticeText('ଆସନ୍ତାକାଲି ଟ୍ୟୁସନ୍ କ୍ଲାସ୍ ବନ୍ଦ ରହିବ।')}
            className="btn-outline"
            style={{ fontSize: '12px', minHeight: '32px', padding: '4px 10px' }}
          >
            Holiday
          </button>
          <button
            type="button"
            onClick={() => setNoticeText('ଆସନ୍ତାକାଲି ସକାଳ ୮ଟାରେ ଏକ୍ସଟ୍ରା କ୍ଲାସ୍ ହେବ।')}
            className="btn-outline"
            style={{ fontSize: '12px', minHeight: '32px', padding: '4px 10px' }}
          >
            Extra Class
          </button>
          <button
            type="button"
            onClick={() => setNoticeText('ଏହି ସପ୍ତାହରେ ମକ୍ ଟେଷ୍ଟ ହେବ, ସମସ୍ତେ ପ୍ରସ୍ତୁତ ହୋଇ ଆସିବେ।')}
            className="btn-outline"
            style={{ fontSize: '12px', minHeight: '32px', padding: '4px 10px' }}
          >
            Test Notice
          </button>
        </div>

        <textarea
          rows={3}
          placeholder="Type any notice here (Odia or English)..."
          value={noticeText}
          onChange={(e) => { setNoticeText(e.target.value); setSentIds({}); }}
          style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '10px', fontSize: '14px', background: '#f8fafc', fontFamily: 'inherit' }}
        />

        <div className="row" style={{ marginTop: '10px', flexWrap: 'wrap' }}>
          <select
            value={noticeBatch}
            onChange={(e) => setNoticeBatch(e.target.value)}
            style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#f8fafc' }}
          >
            <option value="ALL">All Classes ({studentList.length})</option>
            {batchNames.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!fullMessage}
            className="btn-outline"
            style={{ fontSize: '13px' }}
          >
            {copied ? 'Copied ✓' : 'Copy Notice'}
          </button>
        </div>

        {fullMessage && (
          <div style={{ marginTop: '14px' }}>
            <div className="sub" style={{ marginBottom: '8px', fontWeight: 600 }}>
              Queue: {sentCount} / {targetStudents.length} Sent
            </div>
            <div className="list" style={{ marginTop: 0, maxHeight: '300px', overflowY: 'auto' }}>
              {targetStudents.map((s) => {
                const waUrl = buildWaLink(s.parent_phone, fullMessage);
                const isSent = Boolean(sentIds[s.id]);
                return (
                  <div key={s.id} className="card row" style={{ padding: '10px 12px' }}>
                    <div>
                      <strong>{s.name}</strong> {s.batch && <span className="tag">{s.batch}</span>}
                      <div className="sub">{s.parent_phone || 'No phone'}</div>
                    </div>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => markSent(s.id)}
                        className={isSent ? 'btn-present' : 'btn-primary'}
                        style={{ minHeight: '36px', padding: '6px 12px', fontSize: '13px', borderRadius: '8px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                      >
                        {isSent ? '✓ Sent' : 'Send →'}
                      </a>
                    ) : (
                      <span className="sub">No valid number</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}