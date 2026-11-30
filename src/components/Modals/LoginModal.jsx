import { useState } from 'react';
import {
  X, Shield, User, Building, Landmark, Briefcase, AlertTriangle, LogIn, UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MUNICIPALITIES, ROLES } from '../../data/constants';

const ROLE_OPTIONS = [
  { id: 'resident', Icon: User, hint: 'Report incidents and follow local updates' },
  { id: 'barangay', Icon: Building, hint: 'Verify reports for your barangay' },
  { id: 'lgu', Icon: Landmark, hint: 'Municipal / MDRRMO operations' },
  { id: 'agency', Icon: Briefcase, hint: 'PAGASA, PHIVOLCS, DSWD and partners' },
];

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'resident',
  municipality: 'Sorsogon City',
  barangay: '',
  officialCode: '',
};

export default function LoginModal({ onClose }) {
  const { actions } = useApp();
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setError('');
  };

  const needsCode = form.role !== 'resident';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await actions.login({ email: form.email.trim(), password: form.password });
      } else {
        await actions.register({
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          barangay: form.barangay.trim() || null,
        });
      }
      onClose();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop bg-slate-900/60">
      <div className="bg-white rounded-lg shadow-panel w-full max-w-md 3xl:max-w-lg max-h-[92dvh] overflow-hidden flex flex-col slide-up">

        {/* Header */}
        <div className="relative bg-gov-900 px-5 py-5 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 bg-white/10 rounded">
                <Shield className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gov-200">
                  Verified access
                </p>
                <h2 className="mt-0.5 text-[15px] font-semibold leading-tight">
                  {mode === 'signin' ? 'Sign in to DisasterLink' : 'Create your account'}
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close sign in"
              className="p-1.5 text-gov-200 hover:text-white hover:bg-white/10 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-gold-400" />
        </div>

        {/* Mode switch */}
        <div className="px-5 pt-4">
          <div className="dl-segment grid grid-cols-2 gap-0.5">
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(''); }}
              className={`dl-segment-item ${mode === 'signin' ? 'dl-segment-item-active' : ''}`}
            >
              <LogIn className="w-3.5 h-3.5" /> Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`dl-segment-item ${mode === 'register' ? 'dl-segment-item-active' : ''}`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Create account
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="dl-label" htmlFor="login-name">Full name</label>
              <input
                id="login-name"
                className="dl-input"
                value={form.name}
                onChange={update('name')}
                autoComplete="name"
                placeholder="Juan Dela Cruz"
                required
              />
            </div>
          )}

          <div>
            <label className="dl-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              className="dl-input"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
              placeholder="you@example.ph"
              required
            />
          </div>

          <div>
            <label className="dl-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="dl-input"
              value={form.password}
              onChange={update('password')}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              minLength={mode === 'register' ? 8 : undefined}
              required
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="dl-label" htmlFor="login-municipality">Municipality</label>
                <select
                  id="login-municipality"
                  className="dl-input"
                  value={form.municipality}
                  onChange={update('municipality')}
                >
                  {MUNICIPALITIES.map((municipality) => (
                    <option key={municipality} value={municipality}>{municipality}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="dl-label" htmlFor="login-barangay">
                  Barangay <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="login-barangay"
                  className="dl-input"
                  value={form.barangay}
                  onChange={update('barangay')}
                  placeholder="e.g. Bitan-o"
                />
              </div>

              <div>
                <p className="dl-label mb-1.5">Account type</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROLE_OPTIONS.map(({ id, Icon, hint }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, role: id }))}
                      className={`flex items-start gap-2 rounded border p-2 text-left transition-colors ${
                        form.role === id
                          ? 'border-gov-600 bg-gov-50/60 ring-1 ring-gov-600/15'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${form.role === id ? 'text-gov-700' : 'text-slate-400'}`} />
                      <span className="min-w-0">
                        <span className="block text-[11.5px] font-semibold text-gov-950">{ROLES[id].label}</span>
                        <span className="block text-[10px] leading-snug text-slate-500">{hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {needsCode && (
                <div>
                  <label className="dl-label" htmlFor="login-code">Office access code</label>
                  <input
                    id="login-code"
                    className="dl-input"
                    value={form.officialCode}
                    onChange={update('officialCode')}
                    placeholder="Issued by the PDRRMO"
                    required
                  />
                  <p className="dl-hint">
                    Official accounts can verify reports and publish province-wide bulletins.
                  </p>
                </div>
              )}
            </>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] leading-relaxed text-red-800">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={busy} className="dl-btn-primary w-full justify-center py-2.5">
            {busy ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : mode === 'signin' ? (
              <LogIn className="w-4 h-4" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>

          <p className="pb-1 text-center text-[10.5px] leading-relaxed text-slate-400">
            Accounts are stored in the Provincial DRRM database. Never share your password or
            office access code.
          </p>
        </form>
      </div>
    </div>
  );
}
