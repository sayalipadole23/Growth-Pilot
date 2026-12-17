import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bot, Copy, ExternalLink, Send, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

function resolveModuleContext(pathname) {
  if (pathname.includes('repository')) return 'Project Repository';
  if (pathname.includes('clients')) return 'Client Onboarding';
  if (pathname.includes('monthly')) return 'Monthly Workspace';
  if (pathname.includes('security-audit')) return 'Security & Audit Center';
  if (pathname.includes('api-keys')) return 'API Key Manager';
  if (pathname.includes('uploads')) return 'Admin Uploads';
  if (pathname.includes('settings')) return 'Settings';
  return 'Dashboard';
}

export default function FloatingAiAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      _id: 'welcome',
      sender: 'assistant',
      content: 'Hi! Need help with GROWTHPILOT uploads, 401/403 errors, projects, or client workflows? Ask me here.',
    },
  ]);

  const location = useLocation();
  const navigate = useNavigate();
  const moduleContext = resolveModuleContext(location.pathname);

  if (location.pathname === '/ai-support') return null;

  const sendQuestion = async (preset) => {
    const question = (preset ?? input).trim();
    if (!question || sending) return;
    setSending(true);
    const tempUser = { _id: `u-${Date.now()}`, sender: 'user', content: question };
    setMessages((prev) => [...prev, tempUser]);
    if (!preset) setInput('');

    try {
      const { data } = await api.post('/ai/chat', {
        question,
        conversationId,
        moduleContext,
      });
      setConversationId(data.conversation._id);
      setMessages((prev) => [...prev, data.assistantMessage]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to contact AI Support.');
    } finally {
      setSending(false);
    }
  };

  const giveFeedback = async (msgId, feedback) => {
    if (!msgId || msgId === 'welcome') return;
    try {
      await api.patch(`/ai/messages/${msgId}/feedback`, { feedback });
      setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, feedback } : m)));
      toast.success('Feedback saved');
    } catch {
      // ignore
    }
  };

  return (
    <>
      <button
        type="button"
        className="gp-ai-fab"
        onClick={() => setOpen((o) => !o)}
        title="GROWTHPILOT AI Support Assistant"
      >
        {open ? <X size={24} /> : <Sparkles size={24} />}
      </button>

      {open && (
        <div className="gp-ai-drawer">
          <div
            className="p-3 text-white d-flex align-items-center justify-content-between"
            style={{ background: 'linear-gradient(135deg,#0B1437 0%,#2563EB 60%,#7C3AED 100%)' }}
          >
            <div className="d-flex align-items-center gap-2">
              <Bot size={20} />
              <div>
                <div className="fw-bold small">GROWTHPILOT AI Support</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>Context: {moduleContext}</div>
              </div>
            </div>
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm text-white p-1"
                title="Open full AI Support Center"
                onClick={() => {
                  setOpen(false);
                  navigate('/ai-support');
                }}
              >
                <ExternalLink size={15} />
              </button>
              <button type="button" className="btn btn-sm text-white p-1" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="px-3 py-2 border-bottom d-flex gap-1 overflow-auto">
            {['Why is my file not uploading?', 'Why 401 error?', 'Project access issue'].map((q) => (
              <button
                key={q}
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill text-nowrap"
                style={{ fontSize: '0.72rem' }}
                onClick={() => sendQuestion(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex-grow-1 p-3 overflow-auto d-flex flex-column gap-2">
            {messages.map((m) => (
              <div key={m._id} className={`d-flex flex-column ${m.sender === 'user' ? 'align-items-end' : 'align-items-start'}`}>
                <div
                  className={`p-2 px-3 rounded-3 small ${m.sender === 'user' ? 'bg-primary text-white' : 'bg-light text-dark border'}`}
                  style={{ maxWidth: '88%', whiteSpace: 'pre-wrap' }}
                >
                  {m.content}
                </div>
                {m.sender === 'assistant' && m._id !== 'welcome' && (
                  <div className="d-flex gap-2 mt-1">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-muted"
                      onClick={() => {
                        navigator.clipboard.writeText(m.content);
                        toast.success('Copied');
                      }}
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-link btn-sm p-0 ${m.feedback === 'helpful' ? 'text-success' : 'text-muted'}`}
                      onClick={() => giveFeedback(m._id, 'helpful')}
                    >
                      <ThumbsUp size={12} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-link btn-sm p-0 ${m.feedback === 'not_helpful' ? 'text-danger' : 'text-muted'}`}
                      onClick={() => giveFeedback(m._id, 'not_helpful')}
                    >
                      <ThumbsDown size={12} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="p-2 border-top d-flex gap-2">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Ask troubleshooting question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendQuestion()}
              disabled={sending}
            />
            <button type="button" className="btn btn-sm btn-gp-primary" onClick={() => sendQuestion()} disabled={sending}>
              <Send size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
