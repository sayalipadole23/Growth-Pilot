import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Bot, Copy, Plus, Send, ShieldCheck, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const SUGGESTED_QUESTIONS = [
  'Why is my project file not uploading?',
  'I cannot access my assigned project.',
  'Why am I getting a 401 error?',
  'How does Client Onboarding organize folders?',
  'How does API Key Failover work?',
];

export default function AISupportPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConvoId, setActiveConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [moduleContext, setModuleContext] = useState('Dashboard');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/ai/conversations');
      setConversations(data.conversations || []);
    } catch {
      toast.error('Failed to load support history');
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const openConversation = async (id) => {
    setActiveConvoId(id);
    try {
      const { data } = await api.get(`/ai/conversations/${id}/messages`);
      setMessages(data.messages || []);
      if (data.conversation?.moduleContext) setModuleContext(data.conversation.moduleContext);
    } catch {
      toast.error('Could not load messages');
    }
  };

  const sendMessage = async (preset) => {
    const question = (preset ?? input).trim();
    if (!question || sending) return;
    setSending(true);
    if (!preset) setInput('');
    try {
      const { data } = await api.post('/ai/chat', {
        question,
        conversationId: activeConvoId,
        moduleContext,
      });
      setActiveConvoId(data.conversation._id);
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      if (data.failoverOccurred) {
        toast('Primary API key hit quota; automatically switched to backup key.', { icon: '🔄' });
      }
      loadConversations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI Support request failed');
    } finally {
      setSending(false);
    }
  };

  const clearConversation = async () => {
    if (!activeConvoId) {
      setMessages([]);
      return;
    }
    try {
      await api.delete(`/ai/conversations/${activeConvoId}`);
      setActiveConvoId(null);
      setMessages([]);
      loadConversations();
      toast.success('Conversation cleared');
    } catch {
      toast.error('Could not clear conversation');
    }
  };

  const giveFeedback = async (msgId, feedback) => {
    try {
      await api.patch(`/ai/messages/${msgId}/feedback`, { feedback });
      setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, feedback } : m)));
      toast.success('Thank you for your feedback');
    } catch {
      // ignore
    }
  };

  const reportUnresolved = async (msgId) => {
    try {
      await api.post(`/ai/messages/${msgId}/report`, {
        note: 'User reported unresolved troubleshooting issue from AI Support Center.',
      });
      setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, reportedUnresolved: true } : m)));
      toast.success('Unresolved issue escalated to Admin Support');
    } catch {
      toast.error('Escalation failed');
    }
  };

  return (
    <div className="row g-3">
      <div className="col-lg-3">
        <div className="gp-card p-3 h-100 d-flex flex-column gap-2">
          <button
            type="button"
            className="btn btn-sm btn-gp-primary w-100"
            onClick={() => {
              setActiveConvoId(null);
              setMessages([]);
            }}
          >
            <Plus size={15} className="me-1" /> New Support Session
          </button>
          <div className="small fw-bold text-muted text-uppercase mt-2">Conversation History</div>
          <div className="d-flex flex-column gap-1 overflow-auto" style={{ maxHeight: 460 }}>
            {conversations.map((c) => (
              <button
                key={c._id}
                type="button"
                className={`gp-tree-btn ${activeConvoId === c._id ? 'active' : ''}`}
                onClick={() => openConversation(c._id)}
              >
                <Bot size={14} className="flex-shrink-0" />
                <span className="text-truncate">{c.title}</span>
              </button>
            ))}
            {!conversations.length && <div className="small text-muted p-2">No previous conversations.</div>}
          </div>
        </div>
      </div>

      <div className="col-lg-9">
        <div className="gp-card p-3 p-md-4 d-flex flex-column" style={{ minHeight: 560 }}>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 border-bottom">
            <div>
              <div className="d-flex align-items-center gap-2">
                <Bot size={20} className="text-primary" />
                <h5 className="fw-bold mb-0">GROWTHPILOT AI Support Assistant</h5>
              </div>
              <div className="small text-muted d-flex align-items-center gap-1 mt-1">
                <ShieldCheck size={14} className="text-success" />
                Dedicated GROWTHPILOT troubleshooting assistant (security-scoped; no private data or admin actions exposed).
              </div>
            </div>
            <div className="d-flex gap-2">
              <select className="form-select form-select-sm w-auto" value={moduleContext} onChange={(e) => setModuleContext(e.target.value)}>
                {['Dashboard', 'Project Repository', 'Client Onboarding', 'Monthly Workspace', 'Admin Uploads', 'Security & Audit Center', 'API Key Manager', 'Settings'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={clearConversation}>
                <Trash2 size={14} className="me-1" /> Clear
              </button>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 py-3">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button key={q} type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => sendMessage(q)}>
                {q}
              </button>
            ))}
          </div>

          <div className="flex-grow-1 border rounded-3 p-3 mb-3 overflow-auto d-flex flex-column gap-3" style={{ maxHeight: 360, background: 'var(--gp-surface-alt)' }}>
            {messages.length === 0 && (
              <div className="text-center text-muted small my-auto py-4">
                Ask any question about GROWTHPILOT modules, error codes (401/403/413), file uploads, client workflows, or audit settings.
              </div>
            )}
            {messages.map((m) => (
              <div key={m._id} className={`d-flex flex-column ${m.sender === 'user' ? 'align-items-end' : 'align-items-start'}`}>
                <div
                  className={`p-3 rounded-3 small ${m.sender === 'user' ? 'bg-primary text-white' : 'gp-card'}`}
                  style={{ maxWidth: '82%', whiteSpace: 'pre-wrap' }}
                >
                  {m.content}
                </div>
                {m.sender === 'assistant' && (
                  <div className="d-flex align-items-center gap-3 mt-1 small">
                    <span className="text-muted" style={{ fontSize: '0.7rem' }}>Source: {m.providerUsed}</span>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-muted text-decoration-none"
                      onClick={() => {
                        navigator.clipboard.writeText(m.content);
                        toast.success('Copied response');
                      }}
                    >
                      <Copy size={13} className="me-1" /> Copy
                    </button>
                    <button
                      type="button"
                      className={`btn btn-link btn-sm p-0 text-decoration-none ${m.feedback === 'helpful' ? 'text-success fw-bold' : 'text-muted'}`}
                      onClick={() => giveFeedback(m._id, 'helpful')}
                    >
                      <ThumbsUp size={13} className="me-1" /> Helpful
                    </button>
                    <button
                      type="button"
                      className={`btn btn-link btn-sm p-0 text-decoration-none ${m.feedback === 'not_helpful' ? 'text-danger fw-bold' : 'text-muted'}`}
                      onClick={() => giveFeedback(m._id, 'not_helpful')}
                    >
                      <ThumbsDown size={13} className="me-1" /> Not Helpful
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-warning text-decoration-none"
                      disabled={m.reportedUnresolved}
                      onClick={() => reportUnresolved(m._id)}
                    >
                      <AlertCircle size={13} className="me-1" /> {m.reportedUnresolved ? 'Escalated' : 'Report Unresolved Issue'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="input-group">
            <input
              type="text"
              className="form-control"
              placeholder={`Ask GROWTHPILOT AI Support (${moduleContext})...`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              disabled={sending}
            />
            <button type="button" className="btn btn-gp-primary" onClick={() => sendMessage()} disabled={sending}>
              <Send size={16} className="me-1" /> {sending ? 'Thinking...' : 'Ask Support'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
