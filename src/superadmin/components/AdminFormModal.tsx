import { FormEvent, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import adminService from '../services/adminService';
import { getApiErrorMessage } from '../utils/apiDebug';
import type { AdminAccount, AdminPermission, AdminRole } from '../types';

const ROLES: { value: AdminRole; label: string; helper: string }[] = [
  { value: 'super_admin', label: 'Super admin', helper: 'Full access, can manage other admins.' },
  { value: 'admin', label: 'Sub-admin', helper: 'Manages users and support tickets with configurable permissions.' },
  { value: 'moderator', label: 'Moderator', helper: 'Dashboard + support ticket access.' },
];

const PERMISSION_OPTIONS: { value: AdminPermission; label: string }[] = [
  { value: 'dashboard', label: 'Dashboard access' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'user_management', label: 'User management' },
  { value: 'support_tickets', label: 'Support tickets' },
  { value: 'settings', label: 'Settings (reserved)' },
  { value: 'admin_management', label: 'Admin management' },
];

const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: PERMISSION_OPTIONS.map((p) => p.value),
  admin: ['dashboard', 'analytics', 'user_management', 'support_tickets'],
  moderator: ['dashboard', 'support_tickets'],
};

const STRONG_PASSWORD_RE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=[\]{};':"\\|,.<>/?]).{8,128}$/;

interface Props {
  open: boolean;
  admin?: AdminAccount | null;
  onClose: () => void;
  onSaved: (a: AdminAccount) => void;
}

export default function AdminFormModal({ open, admin, onClose, onSaved }: Props) {
  const isEdit = !!admin;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<AdminRole>('admin');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState<AdminPermission[]>(ROLE_DEFAULT_PERMISSIONS.admin);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (admin) {
      setName(admin.name);
      setEmail(admin.email);
      setPhone(admin.phone || '');
      setRole(admin.role);
      setPermissions(admin.permissions?.length ? admin.permissions : ROLE_DEFAULT_PERMISSIONS[admin.role]);
      setPassword('');
    } else {
      setName('');
      setEmail('');
      setPhone('');
      setRole('admin');
      setPermissions(ROLE_DEFAULT_PERMISSIONS.admin);
      setPassword('');
    }
  }, [open, admin]);

  function togglePermission(perm: AdminPermission) {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  }

  function onRoleChange(next: AdminRole) {
    setRole(next);
    if (!isEdit) {
      setPermissions(ROLE_DEFAULT_PERMISSIONS[next]);
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isEdit && (!name.trim() || !email.trim() || !phone.trim())) {
      toast.error('Name, email, and phone are required');
      return;
    }
    if (!isEdit && !STRONG_PASSWORD_RE.test(password)) {
      toast.error('Password must be 8+ chars with upper, lower, number, and special character');
      return;
    }
    if (role !== 'super_admin' && permissions.length === 0) {
      toast.error('Select at least one permission');
      return;
    }

    setSending(true);
    try {
      if (isEdit && admin) {
        const updated = await adminService.update(admin.id, {
          name: name.trim(),
          phone: phone.trim(),
          role,
          permissions: role === 'super_admin' ? undefined : permissions,
          password: password.trim() || undefined,
        });
        toast.success(`${admin.name} updated`);
        onSaved(updated);
      } else {
        const created = await adminService.create({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          password,
          permissions: role === 'super_admin' ? undefined : permissions,
        });
        toast.success(`${created.name} added successfully`);
        onSaved(created);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${admin?.name}` : 'Add sub-admin'}
      description={
        isEdit
          ? 'Update sub-admin details, permissions, or password.'
          : 'Create a sub-admin account with role-based permissions.'
      }
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="admin-form"
            disabled={sending}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-primary-blue to-purple text-white text-sm font-semibold shadow-glow hover:shadow-glow-lg disabled:opacity-60"
          >
            {sending ? 'Saving…' : isEdit ? 'Save changes' : 'Create sub-admin'}
          </button>
        </>
      }
    >
      <form id="admin-form" onSubmit={submit} className="space-y-4">
        <div className="max-h-[70vh] overflow-y-auto pr-1 -mr-1 space-y-4">
        <div>
          <label htmlFor="adm-name" className="block text-sm font-medium text-text-dark dark:text-white mb-1.5">
            Full name
          </label>
          <input
            id="adm-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
          />
        </div>

        {!isEdit && (
          <div>
            <label htmlFor="adm-email" className="block text-sm font-medium text-text-dark dark:text-white mb-1.5">
              Email address
            </label>
            <input
              id="adm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              required
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
            />
          </div>
        )}

        <div>
          <label htmlFor="adm-phone" className="block text-sm font-medium text-text-dark dark:text-white mb-1.5">
            Phone number
          </label>
          <input
            id="adm-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            required={!isEdit}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-text-dark dark:text-white mb-2">Role</span>
          <div className="grid grid-cols-1 gap-2">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => onRoleChange(r.value)}
                className={`text-left p-3 rounded-xl border transition ${
                  role === r.value
                    ? 'border-primary-blue bg-blue-50 dark:bg-blue-500/10 ring-2 ring-primary-blue/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <p className="font-semibold text-text-dark dark:text-white text-sm">{r.label}</p>
                <p className="text-xs text-text-light dark:text-slate-400 mt-0.5">{r.helper}</p>
              </button>
            ))}
          </div>
        </div>

        {role !== 'super_admin' && (
          <div>
            <span className="block text-sm font-medium text-text-dark dark:text-white mb-2">
              Permissions
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERMISSION_OPTIONS.map((p) => (
                <label
                  key={p.value}
                  className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(p.value)}
                    onChange={() => togglePermission(p.value)}
                    className="rounded border-slate-300 text-primary-blue focus:ring-primary-blue/30"
                  />
                  <span className="text-sm text-text-dark dark:text-slate-200">{p.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="adm-password" className="block text-sm font-medium text-text-dark dark:text-white mb-1.5">
            {isEdit ? 'New password' : 'Password'}{' '}
            {isEdit && <span className="text-text-light dark:text-slate-400 font-normal">(optional)</span>}
          </label>
          <input
            id="adm-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isEdit ? 'Leave blank to keep current password' : 'Min 8 chars, mixed case + number + symbol'}
            required={!isEdit}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-text-dark dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-blue/30 focus:border-primary-blue"
          />
        </div>
        </div>
      </form>
    </Modal>
  );
}
