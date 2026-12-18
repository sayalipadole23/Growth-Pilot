import React, { useCallback, useEffect, useState } from 'react';
import { Activity, KeyRound, Plus, RefreshCw, ShieldCheck, Trash2, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

export default function ApiKeyManagerPage() {
  const [keys, setKeys] = useState([]);
  const [usageLogs, setUsageLogs] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [testingId, setTestingId] = useState(null);

  const [form, setForm] = useState({
    provider: 'gemini',
    label: '',
    modelName: 'gemini-2.0-flash',
    customEndpoint: '',
    apiKey: '',
    priority: 1,
    isActive: true,
  });

  const loadData = useCallback(async () => {
    try {
      const [keysRes, logsRes] = await Promise.all([
        api.get('/api-keys'),
        api.get('/api-keys/usage-logs'),
      ]);
      setKeys(keysRes.data.keys || []);
      setUsageLogs(logsRes.data.logs || []);
    } catch {
      toast.error('Failed to load API Key Manager');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddKey = async (e) => {
    e.preventDefault();
    setSavingKey(true);
    try {
      await api.post('/api-keys', form);
      toast.success('Authorized API key encrypted & saved');
      setShowAdd(false);
      setForm({ provider: 'gemini', label: '', modelName: 'gemini-2.0-flash', customEndpoint: '', apiKey: '', priority: keys.length + 1, isActive: true });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save API key');
    } finally {
      setSavingKey(false);
    }
  };

  const handleTest = async (id) => {
    setTestingId(id);
    try {
      const { data } = await api.post(`/api-keys/${id}/test`);
      if (data.result?.ok) {
        toast.success(`Connection healthy (${data.result.latencyMs}ms)`);
      } else {
        toast.error(`Test failed: ${data.result?.error}`);
      }
      loadData();
    } catch {
      toast.error('Connection test failed');
    } finally {
      setTestingId(null);
    }
  };

  const toggleActive = async (key) => {
    try {
      await api.patch(`/api-keys/${key._id}`, { isActive: !key.isActive });
      toast.success(key.isActive ? 'Key deactivated' : 'Key activated');
      loadData();
    } catch {
      toast.error('Could not update key status');
    }
  };

  const updatePriority = async (key, rawPriority) => {
    const num = Number(rawPriority);
    if (!Number.isInteger(num) || num < 1 || num > 99 || num === key.priority) return;
    try {
      await api.patch(`/api-keys/${key._id}`, { priority: num });
      toast.success(`Priority updated to #${num}`);
      loadData();
    } catch {
      toast.error('Could not update priority');
    }
  };

  const resetCooldown = async (id) => {
    try {
      await api.post(`/api-keys/${id}/reset-cooldown`);
      toast.success('Cooldown cleared');
      loadData();
    } catch {
      toast.error('Failed to reset cooldown');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api-keys/${deleteTarget._id}`);
      toast.success('API key removed');
      setDeleteTarget(null);
      loadData();
    } catch {
      toast.error('Failed to delete API key');
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="gp-card p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <KeyRound size={20} className="text-primary" />
            <h4 className="fw-bold mb-0">API Key Manager &amp; Automatic Failover</h4>
          </div>
          <p className="small text-muted mb-0 mt-1">
            Add your own authorized Gemini or LLM keys. Keys are AES-256-GCM encrypted at rest, never returned raw, and fail over automatically on quota limits.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={loadData} title="Refresh keys & logs">
            <RefreshCw size={15} />
          </button>
          <button type="button" className="btn btn-sm btn-gp-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} className="me-1" /> Add New API Key
          </button>
        </div>
      </div>

      <div className="gp-card p-3 p-md-4">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Provider</th>
                <th>Key Label</th>
                <th>Masked Key</th>
                <th>Status</th>
                <th>Connection</th>
                <th>Last Used</th>
                <th>Last Error</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k._id}>
                  <td style={{ width: 85 }}>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      className="form-control form-control-sm"
                      defaultValue={k.priority}
                      key={`${k._id}-${k.priority}`}
                      onBlur={(e) => updatePriority(k, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          e.currentTarget.blur();
                        }
                      }}
                    />
                  </td>
                  <td className="small text-uppercase fw-semibold">{k.provider}</td>
                  <td>
                    <div className="small fw-bold">{k.label}</div>
                    <div className="text-muted font-mono" style={{ fontSize: '0.72rem' }}>{k.modelName}</div>
                  </td>
                  <td className="font-mono small">{k.maskedKey}</td>
                  <td><StatusBadge status={k.status} /></td>
                  <td><StatusBadge status={k.connectionStatus} /></td>
                  <td className="small text-muted">{k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}</td>
                  <td className="small text-danger" style={{ maxWidth: 200 }}>{k.lastError || '—'}</td>
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button type="button" className="btn btn-outline-primary" onClick={() => handleTest(k._id)} disabled={testingId === k._id}>
                        <Zap size={13} className="me-1" /> {testingId === k._id ? 'Testing...' : 'Test'}
                      </button>
                      <button type="button" className="btn btn-outline-secondary" onClick={() => toggleActive(k)}>
                        {k.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      {(k.status === 'RateLimited' || k.status === 'Exhausted') && (
                        <button type="button" className="btn btn-outline-warning" onClick={() => resetCooldown(k._id)} title="Reset Cooldown">
                          <RefreshCw size={13} />
                        </button>
                      )}
                      <button type="button" className="btn btn-outline-danger" onClick={() => setDeleteTarget(k)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!keys.length && (
                <tr>
                  <td colSpan={9} className="text-center small text-muted py-4">
                    No authorized API keys configured yet. Click "Add New API Key" to add your Gemini or LLM key.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="gp-card p-3 p-md-4">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Activity size={18} className="text-primary" />
          <h6 className="fw-bold mb-0">API Usage &amp; Failover Activity History</h6>
        </div>
        <div className="table-responsive" style={{ maxHeight: 280 }}>
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr><th>Time</th><th>Event</th><th>Provider / Key</th><th>HTTP</th><th>Message</th></tr>
            </thead>
            <tbody>
              {usageLogs.map((u) => (
                <tr key={u._id}>
                  <td className="small text-muted text-nowrap">{new Date(u.createdAt).toLocaleString()}</td>
                  <td><span className="badge bg-primary-subtle text-primary">{u.eventType}</span></td>
                  <td className="small font-mono">{u.provider} {u.maskedKey ? `(${u.maskedKey})` : ''}</td>
                  <td className="small font-mono">{u.statusCode}</td>
                  <td className="small">{u.message}</td>
                </tr>
              ))}
              {!usageLogs.length && (
                <tr><td colSpan={5} className="text-center small text-muted py-3">No API failover or usage events recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="modal d-block" style={{ background: 'rgba(11,20,55,0.6)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 p-2" onSubmit={handleAddKey}>
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold"><ShieldCheck size={17} className="me-2 text-primary" />Add Authorized API Key</h6>
                <button type="button" className="btn-close" onClick={() => setShowAdd(false)} />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">API Provider</label>
                  <select
                    className="form-select form-select-sm"
                    value={form.provider}
                    onChange={(e) => {
                      const p = e.target.value;
                      const defaultModel = p === 'gemini' ? 'gemini-2.0-flash' : p === 'openai' ? 'gpt-4o-mini' : 'claude-3-5-haiku-latest';
                      setForm({ ...form, provider: p, modelName: defaultModel });
                    }}
                  >
                    <option value="gemini">Google Gemini API</option>
                    <option value="openai">OpenAI Compatible API</option>
                    <option value="anthropic">Anthropic Claude API</option>
                    <option value="custom">Custom LLM Endpoint</option>
                  </select>
                </div>
                <div className="row g-2">
                  <div className="col-7">
                    <label className="form-label small fw-semibold">Key Label</label>
                    <input className="form-control form-control-sm" placeholder="e.g. Primary Gemini Key" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
                  </div>
                  <div className="col-5">
                    <label className="form-label small fw-semibold">Priority (#1 first)</label>
                    <input type="number" min={1} className="form-control form-control-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} required />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold">Model Name</label>
                  <input className="form-control form-control-sm font-mono" value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} required />
                </div>
                {form.provider === 'custom' && (
                  <div>
                    <label className="form-label small fw-semibold">Custom Endpoint URL</label>
                    <input className="form-control form-control-sm" placeholder="https://..." value={form.customEndpoint} onChange={(e) => setForm({ ...form, customEndpoint: e.target.value })} required />
                  </div>
                )}
                <div>
                  <label className="form-label small fw-semibold">API Key (Encrypted Immediately)</label>
                  <input type="password" className="form-control form-control-sm font-mono" placeholder="Paste authorized provider key" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-gp-primary" disabled={savingKey}>
                  {savingKey ? 'Saving...' : 'Encrypt & Save Key'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Remove API Key"
        message={`Remove "${deleteTarget?.label}" (${deleteTarget?.maskedKey}) from API Key Manager?`}
        confirmText="Remove Key"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
