import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Plus,
  MessageSquare,
  Trash2,
  Send,
  Video,
  Type,
  Copy,
  RefreshCw,
  BookmarkPlus,
  Check,
  Upload,
  Link as LinkIcon,
  X,
  FolderKanban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { aiAPI, projectsAPI, clientsAPI } from '../services/api';

function StructuredResultCard({ structured }) {
  if (!structured) return null;

  const sections = [
    { label: 'Topic / Theme / Niche', value: [structured.topic, structured.theme, structured.niche].filter(Boolean).join(' • ') },
    { label: 'Target Audience', value: structured.targetAudience },
    { label: 'Primary Keywords', list: structured.primaryKeywords },
    { label: 'Secondary Keywords', list: structured.secondaryKeywords },
    { label: 'Trending Keywords', list: structured.trendingKeywords },
    { label: 'SEO-Friendly Titles', list: structured.seoTitles },
    { label: 'Content Ideas', list: structured.contentIdeas },
    { label: 'Reels & Shorts Concepts', list: structured.reelAndVideoConcepts },
    { label: 'Captions', list: structured.captions },
    { label: 'Hashtags', list: structured.hashtags },
  ].filter((s) => s.value || (Array.isArray(s.list) && s.list.length > 0));

  if (!sections.length) return null;

  return (
    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
      {sections.map((sec) => (
        <div
          key={sec.label}
          className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
        >
          <p className="font-semibold text-indigo-700 uppercase tracking-wider text-[11px] mb-1.5">
            {sec.label}
          </p>
          {sec.value && <p className="text-slate-700 leading-relaxed">{sec.value}</p>}
          {sec.list && (
            <div className="flex flex-wrap gap-1.5">
              {sec.list.map((item, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function AIAssistantPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [mode, setMode] = useState('topic'); // 'topic' | 'video'

  // Inputs
  const [topicInput, setTopicInput] = useState('');
  const [platformInput, setPlatformInput] = useState('Instagram Reels & YouTube Shorts');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [videoPrompt, setVideoPrompt] = useState('');
  const [generating, setGenerating] = useState(false);

  // Save Idea Modal
  const [saveModalMsg, setSaveModalMsg] = useState(null);
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [saveForm, setSaveForm] = useState({ title: '', projectId: '', clientId: '' });
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);

  const loadConversations = async () => {
    try {
      const res = await aiAPI.listConversations();
      setConversations(res.data.conversations || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadConversations();
    projectsAPI.list({ scope: 'my' }).then((r) => setProjects(r.data.projects || [])).catch(() => {});
    clientsAPI.list().then((r) => setClients(r.data.clients || [])).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages?.length, generating]);

  const selectConversation = async (id) => {
    try {
      const res = await aiAPI.getConversation(id);
      setActiveConv(res.data.conversation);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to open chat');
    }
  };

  const handleNewChat = () => {
    setActiveConv(null);
    setTopicInput('');
    setVideoUrl('');
    setVideoFile(null);
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    try {
      await aiAPI.deleteConversation(id);
      if (activeConv?._id === id) setActiveConv(null);
      loadConversations();
      toast.success('Conversation deleted');
    } catch {
      toast.error('Failed to delete conversation');
    }
  };

  const handleTopicSubmit = async (e) => {
    e.preventDefault();
    if (!topicInput.trim()) return toast.error('Enter a topic, keyword, or prompt');
    setGenerating(true);
    try {
      const res = await aiAPI.generateTopic({
        conversationId: activeConv?._id || null,
        prompt: topicInput.trim(),
        platform: platformInput,
      });
      setActiveConv(res.data.conversation);
      setTopicInput('');
      loadConversations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleVideoSubmit = async (e) => {
    e.preventDefault();
    if (!videoFile && !videoUrl.trim()) {
      return toast.error('Upload a video file or paste a video URL.');
    }
    const fd = new FormData();
    if (videoFile) fd.append('video', videoFile);
    if (videoUrl.trim()) fd.append('videoUrl', videoUrl.trim());
    if (videoPrompt.trim()) fd.append('prompt', videoPrompt.trim());
    if (activeConv?._id) fd.append('conversationId', activeConv._id);

    setGenerating(true);
    try {
      const res = await aiAPI.analyzeVideo(fd);
      setActiveConv(res.data.conversation);
      setVideoFile(null);
      setVideoUrl('');
      setVideoPrompt('');
      loadConversations();
      toast.success('Video analyzed with AI Vision!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Video analysis failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeConv?._id) return;
    setGenerating(true);
    try {
      const res = await aiAPI.regenerate(activeConv._id, { platform: platformInput });
      setActiveConv(res.data.conversation);
      toast.success('Response regenerated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to regenerate');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const openSaveModal = (msg) => {
    setSaveModalMsg(msg);
    setSaveForm({
      title: msg.structured?.topic || activeConv?.title || 'AI Content Strategy',
      projectId: '',
      clientId: '',
    });
  };

  const handleSaveIdea = async (e) => {
    e.preventDefault();
    if (!saveModalMsg) return;
    try {
      await aiAPI.saveIdea({
        title: saveForm.title,
        content: saveModalMsg.content,
        structured: saveModalMsg.structured,
        projectId: saveForm.projectId || null,
        clientId: saveForm.clientId || null,
        conversationId: activeConv?._id || null,
      });
      toast.success('Saved AI idea to workspace!');
      setSaveModalMsg(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save idea');
    }
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col lg:flex-row gap-4 animate-fade-in">
      {/* Left: Chat History Sidebar */}
      <div className="lg:w-72 bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col shrink-0 max-h-64 lg:max-h-none">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-xs hover:opacity-95 transition"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-4 mb-2">
          Chat History
        </p>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No saved chats yet.</p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv._id}
                onClick={() => selectConversation(conv._id)}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition ${
                  activeConv?._id === conv._id
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="truncate">{conv.title}</span>
                </span>
                <button
                  onClick={(e) => handleDeleteChat(conv._id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: ChatGPT-style Main Workspace */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Creative AI Assistant</h1>
              <p className="text-xs text-slate-500">
                Real-time AI Content Ideas, Keywords &amp; Vision Video Analysis
              </p>
            </div>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setMode('topic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                mode === 'topic' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              Topic &amp; Keywords
            </button>
            <button
              onClick={() => setMode('video')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                mode === 'video' ? 'bg-white text-purple-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Video Analysis
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50">
          {!activeConv?.messages?.length ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                What would you like to create today?
              </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Enter any topic/keyword for SEO titles, captions, hashtags, and Reel scripts — or switch to{' '}
                <span className="font-semibold text-purple-700">Video Analysis</span> to extract frames and analyze videos with AI Vision.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-6 w-full">
                {[
                  'Sustainable skincare brand launch campaign',
                  'B2B SaaS productivity tool LinkedIn & Reels strategy',
                  'Fitness studio 30-day transformation challenge hooks',
                  'Minimalist home coffee bar YouTube Shorts ideas',
                ].map((sample) => (
                  <button
                    key={sample}
                    onClick={() => {
                      setMode('topic');
                      setTopicInput(sample);
                    }}
                    className="p-3 text-left text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-indigo-300 rounded-xl transition"
                  >
                    "{sample}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg._id || idx}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-2xl p-4 ${
                      isUser
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-800 shadow-2xs w-full'
                    }`}
                  >
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {msg.content}
                    </div>

                    {!isUser && <StructuredResultCard structured={msg.structured} />}

                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                        <button
                          onClick={() => handleCopy(msg.content, msg._id || idx)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                        >
                          {copiedId === (msg._id || idx) ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Copy
                        </button>
                        {idx === activeConv.messages.length - 1 && (
                          <button
                            onClick={handleRegenerate}
                            disabled={generating}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate
                          </button>
                        )}
                        <button
                          onClick={() => openSaveModal(msg)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg ml-auto"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          Save to Project / Client
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {generating && (
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 bg-indigo-50 px-4 py-2.5 rounded-xl w-fit">
              <Sparkles className="w-4 h-4 animate-spin" />
              {mode === 'video'
                ? 'Extracting video frames & analyzing with AI Vision...'
                : 'Generating creative ideas, keywords & captions...'}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Input Area */}
        <div className="p-4 border-t border-slate-100 bg-white">
          {mode === 'topic' ? (
            <form onSubmit={handleTopicSubmit} className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Target focus:</span>
                <select
                  value={platformInput}
                  onChange={(e) => setPlatformInput(e.target.value)}
                  className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 outline-none"
                >
                  <option>Instagram Reels &amp; YouTube Shorts</option>
                  <option>YouTube Long-form &amp; SEO</option>
                  <option>LinkedIn &amp; B2B Content</option>
                  <option>TikTok &amp; Viral Short Video</option>
                  <option>Full Omnichannel Campaign</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="Enter a topic, niche, or keyword (e.g. Organic matcha launch)..."
                  disabled={generating}
                  className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white outline-none"
                />
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Generate
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVideoSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 cursor-pointer text-xs">
                  <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="truncate text-slate-700 font-medium">
                    {videoFile ? videoFile.name : 'Upload video file (.mp4, .mov, .webm)'}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="Or paste video URL (direct MP4 or YouTube/social URL)"
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-400"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  placeholder="Optional context or goal (e.g. Repurpose into 3 viral Reels for Gen-Z audience)"
                  className="flex-1 px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
                >
                  <Video className="w-4 h-4" />
                  Analyze Video
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Save Idea Modal */}
      {saveModalMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Save AI Idea to Workspace</h3>
              </div>
              <button onClick={() => setSaveModalMsg(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveIdea} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Idea Title *
                </label>
                <input
                  required
                  value={saveForm.title}
                  onChange={(e) => setSaveForm({ ...saveForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link to Project Folder (also saves as a project note)
                </label>
                <select
                  value={saveForm.projectId}
                  onChange={(e) => setSaveForm({ ...saveForm, projectId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.month} {p.year})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link to Client (optional)
                </label>
                <select
                  value={saveForm.clientId}
                  onChange={(e) => setSaveForm({ ...saveForm, clientId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                >
                  <option value="">None</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaveModalMsg(null)}
                  className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl"
                >
                  Save Idea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
