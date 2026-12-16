import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Sparkles, ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@workspaceai.com');
      setPassword('Admin@123');
    } else {
      setEmail('alex@workspaceai.com');
      setPassword('User@123');
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-indigo-50/40 to-purple-50/50">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center font-bold text-xl">
            W
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">WorkSpace AI</h1>
            <p className="text-xs text-indigo-100">Project, Client &amp; Content Management</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-medium">
            <Sparkles className="w-4 h-4" />
            AI-Powered Creative &amp; Project Workspace
          </div>
          <h2 className="text-4xl font-bold leading-tight">
            One unified hub for projects, clients, files, and AI content ideas.
          </h2>
          <p className="text-indigo-100 text-base leading-relaxed">
            Organize monthly project deliverables, onboard clients with structured requirement folders, share curated admin assets, and analyze videos with our Creative AI Assistant.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
              <p className="text-2xl font-bold">Auto</p>
              <p className="text-xs text-indigo-100 mt-1">Month-wise Folders</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
              <p className="text-2xl font-bold">Client</p>
              <p className="text-xs text-indigo-100 mt-1">CRM &amp; Onboarding</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
              <p className="text-2xl font-bold">Vision</p>
              <p className="text-xs text-indigo-100 mt-1">AI Video Analyzer</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200">
          WorkSpace AI Platform • Role-Based Workspace Security
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-soft border border-slate-200/80 p-8 sm:p-10">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white font-bold flex items-center justify-center">
              W
            </div>
            <span className="font-bold text-lg text-slate-900">WorkSpace AI</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Sign in to your workspace</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            Accounts are provisioned by your workspace administrator.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-semibold text-sm rounded-xl shadow-sm transition disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-7 pt-6 border-t border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Demo Accounts (Seed Data)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="px-3 py-2 text-left rounded-xl border border-indigo-100 bg-indigo-50/60 hover:bg-indigo-100/70 transition"
              >
                <p className="text-xs font-semibold text-indigo-700">Admin Demo</p>
                <p className="text-[11px] text-slate-500 truncate">admin@workspaceai.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('user')}
                className="px-3 py-2 text-left rounded-xl border border-purple-100 bg-purple-50/60 hover:bg-purple-100/70 transition"
              >
                <p className="text-xs font-semibold text-purple-700">User Demo</p>
                <p className="text-[11px] text-slate-500 truncate">alex@workspaceai.com</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
