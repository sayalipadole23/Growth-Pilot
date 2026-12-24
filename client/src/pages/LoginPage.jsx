import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Calendar,
  Eye,
  EyeOff,
  FolderOpen,
  Lock,
  Mail,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import api from '../services/api';

const HERO_FEATURES = [
  { icon: FolderOpen, title: 'Project Drive', desc: 'Structured folders & instant previews' },
  { icon: Briefcase, title: 'Client Specs', desc: 'Track onboarding & fulfillment' },
  { icon: Calendar, title: 'Monthly Calendar', desc: 'Auto-filed 12-month timeline' },
  { icon: Bot, title: 'Audit & AI Support', desc: 'Immutable logs & guided fixes' },
];

export default function LoginPage() {
  const { login, register, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [selectedRole, setSelectedRole] = useState('USER'); // 'USER' | 'ADMIN'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Forgot / Reset Password Modal
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login({ email, password, rememberMe, expectedRole: selectedRole });
        toast.success(`Welcome back, ${user.name}`);
        navigate(user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard');
      } else {
        await register({ name, email, password, department, role: selectedRole });
        toast.success(`${selectedRole} account registered! Please sign in.`);
        setMode('login');
      }
    } catch (err) {
      const serverMsg = err.response?.data?.message;
      if (serverMsg) {
        toast.error(serverMsg);
      } else if (!err.response || err.response.status >= 500) {
        toast.error('Cannot reach GROWTHPILOT backend server. Please verify the API server is running.');
      } else {
        toast.error('Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      toast.success(data.message);
      if (data.devResetToken) {
        setResetToken(data.devResetToken);
      }
      setResetStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not request reset.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', { token: resetToken, newPassword });
      toast.success(data.message);
      setShowForgot(false);
      setResetStep(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    }
  };

  return (
    <div className="gp-auth-shell">
      <div className="gp-auth-container">
        <div className="row g-0">
          {/* Left Hero Showcase */}
          <div className="col-lg-6 p-4 p-md-5 text-white d-flex flex-column justify-content-between gp-auth-hero">
            <div className="position-relative" style={{ zIndex: 1 }}>
              <BrandLogo size={44} lightText showTagline />
              <div className="mt-4 pt-2">
                <span className="badge rounded-pill px-3 py-2 mb-3" style={{ background: 'rgba(255,255,255,0.12)', fontSize: '0.72rem', letterSpacing: '0.06em' }}>
                  ENTERPRISE WORKSPACE PLATFORM
                </span>
                <h2 className="fw-bold mb-3 lh-sm" style={{ fontSize: '1.85rem' }}>
                  One unified workspace for projects, clients &amp; security.
                </h2>
                <p className="opacity-75 small mb-4" style={{ maxWidth: 420 }}>
                  Streamline deliverables, capture client requirements, track monthly milestones, and audit workspace activity in real time.
                </p>
              </div>

              <div className="row g-2 mt-1">
                {HERO_FEATURES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="col-6">
                      <div className="gp-auth-glass-tile h-100">
                        <div className="d-inline-flex align-items-center justify-content-center rounded-3 mb-2" style={{ width: 32, height: 32, background: 'rgba(191, 219, 254, 0.16)', border: '1px solid rgba(226, 232, 240, 0.2)' }}>
                          <Icon size={16} style={{ color: '#93C5FD' }} />
                        </div>
                        <div className="fw-semibold small">{item.title}</div>
                        <div className="opacity-75" style={{ fontSize: '0.73rem' }}>{item.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="position-relative mt-4 pt-3 border-top border-white border-opacity-10 d-flex align-items-center gap-2 small opacity-75" style={{ zIndex: 1 }}>
              <ShieldCheck size={16} style={{ color: '#93C5FD' }} className="flex-shrink-0" />
              <span>Protected with JWT HTTP-only cookies &amp; Role-Based Access Control</span>
            </div>
          </div>

          {/* Right Authentication Card */}
          <div className="col-lg-6 p-4 p-md-5 d-flex flex-column justify-content-center">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="gp-segmented">
                <button
                  type="button"
                  className={`gp-segmented-btn ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => setMode('login')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`gp-segmented-btn ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => setMode('register')}
                >
                  Create Account
                </button>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36 }}
                onClick={() => toggleTheme()}
                title="Toggle Dark / Light Theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>

            <div className="mb-3">
              <h3 className="fw-bold mb-1" style={{ letterSpacing: '-0.02em' }}>
                {mode === 'login'
                  ? `Sign in as ${selectedRole === 'ADMIN' ? 'Admin' : 'User'}`
                  : `Register as ${selectedRole === 'ADMIN' ? 'Admin' : 'User'}`}
              </h3>
              <p className="text-muted small mb-0">
                {selectedRole === 'ADMIN'
                  ? 'Full control over projects, uploads, client fulfillment, audit logs & sessions.'
                  : 'Access assigned projects, downloads, monthly tasks, client requirements & AI support.'}
              </p>
            </div>

            {/* Tactile Role Selector Cards */}
            <div className="row g-2 mb-3">
              <div className="col-6">
                <button
                  type="button"
                  className={`gp-role-card ${selectedRole === 'USER' ? 'active' : ''}`}
                  onClick={() => setSelectedRole('USER')}
                >
                  <span className="gp-role-icon">
                    <User size={17} />
                  </span>
                  <div className="lh-sm">
                    <div className="small fw-bold">User</div>
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>Member workspace</div>
                  </div>
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  className={`gp-role-card ${selectedRole === 'ADMIN' ? 'active' : ''}`}
                  onClick={() => setSelectedRole('ADMIN')}
                >
                  <span className="gp-role-icon">
                    <Shield size={17} />
                  </span>
                  <div className="lh-sm">
                    <div className="small fw-bold">Admin</div>
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>Full control</div>
                  </div>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
              {mode === 'register' && (
                <div className="row g-2">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold mb-1">Full Name</label>
                    <div className="gp-auth-input-wrap">
                      <input
                        type="text"
                        placeholder="Rahul Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold mb-1">Department</label>
                    <div className="gp-auth-input-wrap">
                      <input
                        type="text"
                        placeholder="Engineering"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="form-label small fw-semibold mb-1">Email Address</label>
                <div className="gp-auth-input-wrap">
                  <Mail size={16} className="text-muted flex-shrink-0" />
                  <input
                    type="email"
                    placeholder="name@growthpilot.io"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-semibold mb-0">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      style={{ fontSize: '0.78rem' }}
                      onClick={() => setShowForgot(true)}
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="gp-auth-input-wrap">
                  <Lock size={16} className="text-muted flex-shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-muted"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {mode === 'login' && (
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="rememberMeCheck"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <label className="form-check-label small text-muted" htmlFor="rememberMeCheck">
                    Keep me signed in on this device
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-gp-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2 mt-1"
                style={{ borderRadius: 12, fontSize: '0.94rem' }}
                disabled={submitting}
              >
                <span>
                  {submitting
                    ? 'Authenticating...'
                    : mode === 'login'
                      ? 'Login to GROWTHPILOT'
                      : 'Create Account'}
                </span>
                {!submitting && <ArrowRight size={16} />}
              </button>
            </form>
          </div>
        </div>
      </div>

      {showForgot && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,20,55,0.6)', zIndex: 1090 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg p-2">
              <div className="modal-header border-0">
                <h6 className="modal-title fw-bold">Password Recovery</h6>
                <button type="button" className="btn-close" onClick={() => setShowForgot(false)} />
              </div>
              {resetStep === 1 ? (
                <form onSubmit={handleRequestReset}>
                  <div className="modal-body">
                    <p className="small text-muted">Enter your registered email to issue a password reset token.</p>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="name@growthpilot.io"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="modal-footer border-0">
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowForgot(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-gp-primary">
                      Request Reset Token
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleResetPassword}>
                  <div className="modal-body d-flex flex-column gap-3">
                    <div>
                      <label className="form-label small fw-semibold">Reset Token</label>
                      <input
                        type="text"
                        className="form-control font-mono form-control-sm"
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold">New Password (min 8 chars)</label>
                      <input
                        type="password"
                        className="form-control"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                    </div>
                  </div>
                  <div className="modal-footer border-0">
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setResetStep(1)}>
                      Back
                    </button>
                    <button type="submit" className="btn btn-sm btn-gp-primary">
                      Reset Password
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
