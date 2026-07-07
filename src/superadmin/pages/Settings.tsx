import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';

const STRONG_PASSWORD_RE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=[\]{};':"\\|,.<>/?]).{8,128}$/;

export default function Profile() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  function close() {
    setOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSaving(false);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      toast.error('Please fill in all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }
    if (!STRONG_PASSWORD_RE.test(newPassword)) {
      toast.error('Password must be 8+ chars with upper, lower, number, and symbol.');
      return;
    }
    setSaving(true);
    try {
      await authService.changePassword({
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      });
      close();
      toast.success('Password updated. Please sign in again with your new password.');
      // All sessions are revoked server-side, so force a fresh login.
      await logout();
      navigate('/admin/login', { replace: true });
    } catch (err) {
      const message = (err as { message?: string }).message || 'Failed to update password';
      toast.error(message);
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-text-dark dark:text-white">
            Profile
          </h2>
          <p className="text-sm text-text-light dark:text-slate-400 mt-1">
            View your admin account details.
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft p-6">
        <h3 className="font-display font-semibold text-text-dark dark:text-white mb-4">
          Profile information
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <Field label="Name" value={admin?.name} />
          <Field label="Email" value={admin?.email} />
          <Field label="Phone number" value={admin?.phone ?? '—'} />
        </dl>
      </section>

      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft p-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-display font-semibold text-text-dark dark:text-white">
              Reset password
            </h3>
            <p className="text-sm text-text-light dark:text-slate-400 mt-1">
              Change your password using your current password.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-5 py-2 rounded-lg bg-gradient-to-r from-primary-blue to-purple text-white font-semibold shadow-glow hover:shadow-glow-lg"
          >
            Reset Password
          </button>
        </div>
      </section>

      <Modal
        open={open}
        onClose={close}
        title="Reset password"
        description="Enter your current password and choose a new one."
        size="md"
      >
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label
              htmlFor="cur"
              className="block text-sm font-medium text-text-dark dark:text-white mb-1.5"
            >
              Current password
            </label>
            <input
              id="cur"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label
              htmlFor="new"
              className="block text-sm font-medium text-text-dark dark:text-white mb-1.5"
            >
              New password
            </label>
            <input
              id="new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label
              htmlFor="conf"
              className="block text-sm font-medium text-text-dark dark:text-white mb-1.5"
            >
              Confirm new password
            </label>
            <input
              id="conf"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
              autoComplete="new-password"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-primary-blue to-purple text-white text-sm font-semibold shadow-glow hover:shadow-glow-lg disabled:opacity-60"
            >
              {saving ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-text-light dark:text-slate-400">{label}</dt>
      <dd className="font-semibold text-text-dark dark:text-white mt-0.5">{value ?? '—'}</dd>
    </div>
  );
}
