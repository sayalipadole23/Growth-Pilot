import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, Moon, Shield, Sun, User, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import api from '../services/api';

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
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3 p-md-4" style={{ background: 'var(--gp-bg)' }}>
      <div className="gp-card overflow-hidden w-100" style={{ maxWidth: 1020 }}>
        <div className="row g-0">
          <div
            className="col-lg-6 p-4 p-md-5 text-white d-flex flex-column justify-content-between"
            style={{ background: 'linear-gradient(145deg, #0B1437 0%, #1E3A8A 55%, #7C3AED 100%)' }}
          >
            <div>
              <BrandLogo size={46} lightText showTagline />
              <h2 className="fw-bold mt-4 mb-3">Smart Project Management, Client Collaboration &amp; Secure Workspace</h2>
              <p className="opacity-75 small">
                Centralize project repositories, client onboarding, monthly activity organization,
                security audit logs, and Gemini-powered technical support in one enterprise workspace.
              </p>
            </div>

            <div className="d-flex flex-column gap-2 small mt-4">
              <div><CheckCircle2 size={15} className="me-2 text-info" />Role-Isolated Admin &amp; User Dashboards</div>
              <div><CheckCircle2 size={15} className="me-2 text-info" />Google Drive-Style Project Repository</div>
              <div><CheckCircle2 size={15} className="me-2 text-info" />Immutable Security &amp; Audit Center</div>
              <div><CheckCircle2 size={15} className="me-2 text-info" />Encrypted API Key Manager with Auto-Failover</div>
            </div>
          </div>

          <div className="col-lg-6 p-4 p-md-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setMode('login')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setMode('register')}
                >
                  <UserPlus size={14} className="me-1" /> Register
                </button>
              </div>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => toggleTheme()}>
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            </div>

            <h4 className="fw-bold mb-1">
              {mode === 'login' ? `Sign in as ${selectedRole === 'ADMIN' ? 'Admin' : 'User'}` : `Create ${selectedRole === 'ADMIN' ? 'Admin' : 'User'} Account`}
            </h4>
            <p className="text-muted small mb-3">
              {selectedRole === 'ADMIN'
                ? 'Full workspace control: projects, document uploads, client onboarding, audit logs, session management & API keys.'
                : 'Member workspace: assigned projects, document previews & downloads, monthly tasks, and AI support.'}
            </p>

            {/* Role Selection Option for Login & Signup */}
            <div className="mb-3">
              <label className="form-label small fw-semibold d-block">Select Account Role</label>
              <div className="row g-2">
                <div className="col-6">
                  <button
                    type="button"
                    className={`btn btn-sm w-100 py-2 d-flex align-items-center justify-content-center gap-2 ${
                      selectedRole === 'USER' ? 'btn-primary' : 'btn-outline-secondary'
                    }`}
                    onClick={() => setSelectedRole('USER')}
                  >
                    <User size={15} /> User
                  </button>
                </div>
                <div className="col-6">
                  <button
                    type="button"
                    className={`btn btn-sm w-100 py-2 d-flex align-items-center justify-content-center gap-2 ${
                      selectedRole === 'ADMIN' ? 'btn-primary' : 'btn-outline-secondary'
                    }`}
                    onClick={() => setSelectedRole('ADMIN')}
                  >
                    <Shield size={15} /> Admin
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Rahul Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Department</label>
                    <input
                      type="text"
                      className="form-control"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="mb-3">
                <label className="form-label small fw-semibold">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text"><Mail size={15} /></span>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@growthpilot.io"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Password</label>
                <div className="input-group">
                  <span className="input-group-text"><Lock size={15} /></span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((s) => !s)}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {mode === 'login' && (
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="rememberMeCheck"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <label className="form-check-label small" htmlFor="rememberMeCheck">
                      Remember Me
                    </label>
                  </div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => setShowForgot(true)}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button type="submit" className="btn btn-gp-primary w-100 py-2" disabled={submitting}>
                {submitting ? 'Authenticating...' : mode === 'login' ? 'Login to GROWTHPILOT' : 'Create Account'}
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
