import React, { useCallback, useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Download, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function MonthlyWorkspacePage() {
  const { isAdmin } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [view, setView] = useState('summary'); // 'summary' | 'calendar'
  const [data, setData] = useState(null);

  const [recordTitle, setRecordTitle] = useState('');
  const [recordType, setRecordType] = useState('NOTE');
  const [recordSummary, setRecordSummary] = useState('');
  const [workDate, setWorkDate] = useState(now.toISOString().slice(0, 10));

  const loadMonth = useCallback(async () => {
    try {
      const res = await api.get('/monthly', { params: { year, month } });
      setData(res.data);
    } catch {
      toast.error('Failed to load monthly workspace');
    }
  }, [year, month]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  const handleAddRecord = async (e) => {
    e.preventDefault();
    try {
      await api.post('/monthly/records', {
        title: recordTitle,
        recordType,
        summary: recordSummary,
        workDate,
      });
      const picked = new Date(workDate);
      setYear(picked.getFullYear());
      setMonth(picked.getMonth() + 1);
      setRecordTitle('');
      setRecordSummary('');
      toast.success(`Organized into ${MONTHS[picked.getMonth()]} ${picked.getFullYear()}`);
      loadMonth();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record');
    }
  };

  const toggleTaskStatus = async (task) => {
    const next = task.status === 'Completed' ? 'Pending' : 'Completed';
    await api.patch(`/monthly/tasks/${task._id}`, { status: next });
    loadMonth();
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.text(`GROWTHPILOT Monthly Report — ${MONTHS[month - 1]} ${year}`, 14, 16);
    autoTable(doc, {
      startY: 24,
      head: [['Category', 'Title', 'Date']],
      body: [
        ...(data?.projectsCreated || []).map((p) => ['Project Created', p.name, new Date(p.workDate).toLocaleDateString()]),
        ...(data?.monthlyRecords || []).map((r) => [r.recordType, r.title, new Date(r.workDate).toLocaleDateString()]),
        ...(data?.uploadedFiles || []).map((f) => ['Uploaded File', f.originalName, new Date(f.workDate).toLocaleDateString()]),
      ],
    });
    doc.save(`growthpilot-${MONTHS[month - 1].toLowerCase()}-${year}.pdf`);
  };

  const exportExcel = () => {
    const rows = [
      ...(data?.projectsCreated || []).map((p) => ({ Type: 'Project', Title: p.name, Status: p.status, Date: p.workDate })),
      ...(data?.monthlyRecords || []).map((r) => ({ Type: r.recordType, Title: r.title, Status: r.summary, Date: r.workDate })),
      ...(data?.uploadedFiles || []).map((f) => ({ Type: 'File', Title: f.originalName, Status: f.section, Date: f.workDate })),
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${MONTHS[month - 1]} ${year}`);
    XLSX.writeFile(wb, `growthpilot-${MONTHS[month - 1].toLowerCase()}-${year}.xlsx`);
  };

  const summary = data?.summary || {};
  const daysInMonth = new Date(year, month, 0).getDate();

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="fw-bold mb-1">Monthly Workspace — {MONTHS[month - 1]} {year}</h4>
          <p className="small text-muted mb-0">Records, projects, client activities, notes, and files auto-organized across all 12 months.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <select className="form-select form-select-sm w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <div className="btn-group btn-group-sm">
            <button type="button" className={`btn ${view === 'summary' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setView('summary')}>
              Summary &amp; Charts
            </button>
            <button type="button" className={`btn ${view === 'calendar' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setView('calendar')}>
              <CalendarIcon size={14} className="me-1" /> Calendar View
            </button>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={exportPdf}>
            <Download size={14} className="me-1" /> PDF
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={exportExcel}>
            <Download size={14} className="me-1" /> Excel
          </button>
        </div>
      </div>

      {/* 12-Month Strip */}
      <div className="d-flex flex-wrap gap-2">
        {MONTHS.map((mName, idx) => (
          <button
            key={mName}
            type="button"
            className={`gp-month-pill ${month === idx + 1 ? 'active' : ''}`}
            onClick={() => setMonth(idx + 1)}
          >
            {mName}
          </button>
        ))}
      </div>

      <div className="row g-3">
        {[
          { label: 'Projects Created', val: summary.projectsCreatedCount ?? 0 },
          { label: 'Projects Completed', val: summary.projectsCompletedCount ?? 0 },
          { label: 'Client Activities', val: summary.clientActivitiesCount ?? 0 },
          { label: 'Uploaded Files', val: summary.uploadedFilesCount ?? 0 },
          { label: 'Meeting Notes', val: summary.meetingNotesCount ?? 0 },
          { label: 'Tasks & Deadlines', val: summary.tasksCount ?? 0 },
        ].map((k) => (
          <div key={k.label} className="col-6 col-md-4 col-xl-2">
            <div className="gp-card p-3">
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>{k.label}</div>
              <div className="fs-4 fw-bold mt-1">{k.val}</div>
            </div>
          </div>
        ))}
      </div>

      {view === 'calendar' ? (
        <div className="gp-card p-3 p-md-4">
          <div className="gp-calendar-grid">
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const events = (data?.calendarEvents || []).filter((ev) => new Date(ev.date).getDate() === day);
              return (
                <div key={day} className="gp-calendar-cell">
                  <div className="fw-bold mb-1">{day}</div>
                  {events.map((ev, idx) => (
                    <div key={idx} className="badge bg-primary-subtle text-primary text-truncate d-block mb-1" title={ev.title}>
                      {ev.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="row g-3">
          <div className={isAdmin ? 'col-lg-7' : 'col-12'}>
            <div className="gp-card p-3 p-md-4 h-100">
              <h6 className="fw-bold mb-3">Annual Monthly Progress ({year})</h6>
              <div style={{ height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.annualChart || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="created" name="Created" fill="#EA580C" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#18181B" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="files" name="Files" fill="#FB923C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="col-lg-5">
              <form className="gp-card p-3 p-md-4 h-100 d-flex flex-column gap-2" onSubmit={handleAddRecord}>
                <h6 className="fw-bold mb-1"><Plus size={16} className="me-1" /> Add Monthly Work Record</h6>
                <p className="small text-muted mb-1">Select any custom Work Date; GROWTHPILOT files it into that month automatically.</p>
                <div className="row g-2">
                  <div className="col-6">
                    <input type="date" className="form-control form-control-sm" value={workDate} onChange={(e) => setWorkDate(e.target.value)} required />
                  </div>
                  <div className="col-6">
                    <select className="form-select form-select-sm" value={recordType} onChange={(e) => setRecordType(e.target.value)}>
                      <option value="NOTE">Meeting Note</option>
                      <option value="REPORT">Monthly Report</option>
                      <option value="MILESTONE">Milestone</option>
                      <option value="CLIENT_ACTIVITY">Client Activity</option>
                    </select>
                  </div>
                </div>
                <input className="form-control form-control-sm" placeholder="Record title" value={recordTitle} onChange={(e) => setRecordTitle(e.target.value)} required />
                <textarea className="form-control form-control-sm" rows={3} placeholder="Summary / notes..." value={recordSummary} onChange={(e) => setRecordSummary(e.target.value)} />
                <button type="submit" className="btn btn-sm btn-gp-primary mt-auto">Save Monthly Record</button>
              </form>
            </div>
          )}
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="gp-card p-3 h-100">
            <h6 className="fw-bold mb-3">Monthly Activity History</h6>
            <div className="d-flex flex-column gap-2">
              {(data?.monthlyRecords || []).map((r) => (
                <div key={r._id} className="p-2 px-3 rounded border">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="small fw-bold">{r.title}</span>
                    <span className="badge bg-primary-subtle text-primary">{r.recordType}</span>
                  </div>
                  <div className="small text-muted">{r.summary}</div>
                </div>
              ))}
              {!data?.monthlyRecords?.length && <div className="small text-muted">No records in {MONTHS[month - 1]} {year}.</div>}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="gp-card p-3 h-100">
            <h6 className="fw-bold mb-3">Tasks &amp; Deadlines</h6>
            <div className="d-flex flex-column gap-2">
              {(data?.tasks || []).map((t) => (
                <div key={t._id} className="p-2 px-3 rounded border d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small fw-bold">{t.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>Due {new Date(t.dueDate || t.workDate).toLocaleDateString()}</div>
                  </div>
                  <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" onClick={() => toggleTaskStatus(t)}>
                    <StatusBadge status={t.status} />
                  </button>
                </div>
              ))}
              {!data?.tasks?.length && <div className="small text-muted">No tasks scheduled for {MONTHS[month - 1]}.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
