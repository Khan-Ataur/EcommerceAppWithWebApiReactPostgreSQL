import { useEffect, useState } from 'react';
import { User, Mail, Phone, MapPin, Save, History, Calendar, AlertCircle, CheckCircle, Edit3 } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import type { ProfileDto, AddressLogDto } from '../types/api';

export default function Profile() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [history, setHistory] = useState<AddressLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingInfo, setEditingInfo] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [infoForm, setInfoForm] = useState({ name: '', phone: '' });
  const [addrForm, setAddrForm] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<ProfileDto>('/profile');
      setProfile(data);
      setInfoForm({ name: data.name, phone: data.phone || '' });
      setAddrForm(data.address || '');
    } finally { setLoading(false); }
  };

  const loadHistory = async () => {
    const { data } = await api.get<AddressLogDto[]>('/profile/address-history');
    setHistory(data);
  };

  useEffect(() => { load(); }, []);

  const saveInfo = async () => {
    setSavingInfo(true);
    try {
      const { data } = await api.put<ProfileDto>('/profile', {
        name: infoForm.name,
        phone: infoForm.phone || null,
      });
      setProfile(data);
      setEditingInfo(false);
      showToast('Profile updated', 'success');
      if (showHistory) loadHistory();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save', 'error');
    } finally { setSavingInfo(false); }
  };

  const saveAddress = async () => {
    if (!addrForm.trim()) { showToast('Address cannot be empty', 'error'); return; }
    setSavingAddr(true);
    try {
      const { data } = await api.put<ProfileDto>('/profile/address', { address: addrForm.trim() });
      setProfile(data);
      setEditingAddress(false);
      showToast('Address updated — change recorded for audit', 'success');
      if (showHistory) loadHistory();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save', 'error');
    } finally { setSavingAddr(false); }
  };

  const toggleHistory = () => {
    if (!showHistory && history.length === 0) loadHistory();
    setShowHistory(!showHistory);
  };

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading profile…</span></div>;
  if (!profile) return null;

  const initials = profile.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="profile-page">
      <h1 className="page-title">My Profile</h1>

      {/* ── Identity card ─────────────────────────────────────────────── */}
      <div className="profile-hero">
        <div className="profile-avatar">{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="profile-name">{profile.name}</h2>
          <p className="profile-role">
            <Mail size={13} /> {profile.email}
            <span className="profile-role-tag">{profile.role}</span>
          </p>
          <p className="profile-since">
            Member since {new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>

      <div className="profile-grid">
        {/* ── Account info ────────────────────────────────────────────── */}
        <section className="profile-card">
          <div className="profile-card-header">
            <h3 className="profile-card-title"><User size={16} /> Account Information</h3>
            {!editingInfo && (
              <button className="profile-edit-btn" onClick={() => setEditingInfo(true)}>
                <Edit3 size={13} /> Edit
              </button>
            )}
          </div>

          {!editingInfo ? (
            <div className="profile-fields">
              <div className="profile-field">
                <span className="profile-field-label"><User size={12} /> Name</span>
                <span className="profile-field-value">{profile.name}</span>
              </div>
              <div className="profile-field">
                <span className="profile-field-label"><Mail size={12} /> Email</span>
                <span className="profile-field-value">{profile.email}</span>
              </div>
              <div className="profile-field">
                <span className="profile-field-label"><Phone size={12} /> Phone</span>
                <span className="profile-field-value">
                  {profile.phone || <em style={{ color: 'var(--text-4)' }}>Not set</em>}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" value={infoForm.name}
                  onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span style={{ color: 'var(--text-4)', fontWeight: 500 }}>(cannot be changed)</span></label>
                <input className="form-input" value={profile.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" type="tel" placeholder="+1 555 123 4567"
                  value={infoForm.phone}
                  onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-primary" onClick={saveInfo} disabled={savingInfo}>
                  <Save size={14} /> {savingInfo ? 'Saving…' : 'Save Changes'}
                </button>
                <button className="btn-outline" onClick={() => {
                  setEditingInfo(false);
                  setInfoForm({ name: profile.name, phone: profile.phone || '' });
                }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ── Address ─────────────────────────────────────────────────── */}
        <section className="profile-card">
          <div className="profile-card-header">
            <h3 className="profile-card-title"><MapPin size={16} /> Default Shipping Address</h3>
            {!editingAddress && (
              <button className="profile-edit-btn" onClick={() => setEditingAddress(true)}>
                <Edit3 size={13} /> {profile.address ? 'Update' : 'Add'}
              </button>
            )}
          </div>

          {!editingAddress ? (
            <div>
              {profile.address ? (
                <div className="profile-address-display">
                  <MapPin size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--primary)' }} />
                  <span>{profile.address}</span>
                </div>
              ) : (
                <p className="profile-empty">No shipping address saved yet. Add one to speed up checkout.</p>
              )}
              <div className="profile-audit-note">
                <AlertCircle size={11} />
                Address changes are recorded with timestamp and IP for security audit.
              </div>
            </div>
          ) : (
            <div>
              <div className="form-group">
                <label className="form-label">Shipping Address *</label>
                <textarea className="form-input" rows={3}
                  placeholder="Street, City, State, ZIP, Country"
                  value={addrForm}
                  onChange={(e) => setAddrForm(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-primary" onClick={saveAddress} disabled={savingAddr}>
                  <Save size={14} /> {savingAddr ? 'Saving…' : 'Save Address'}
                </button>
                <button className="btn-outline" onClick={() => {
                  setEditingAddress(false);
                  setAddrForm(profile.address || '');
                }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ── Audit log ─────────────────────────────────────────────────── */}
      <section className="profile-card" style={{ marginTop: 18 }}>
        <div className="profile-card-header">
          <h3 className="profile-card-title"><History size={16} /> Change History</h3>
          <button className="profile-edit-btn" onClick={toggleHistory}>
            {showHistory ? 'Hide' : 'Show'}
          </button>
        </div>

        {showHistory && (
          <>
            {history.length === 0 ? (
              <p className="profile-empty">No changes recorded yet.</p>
            ) : (
              <ul className="audit-log">
                {history.map((log) => (
                  <li key={log.id} className="audit-entry">
                    <div className="audit-icon">
                      {log.changeType === 'AddressUpdate' ? <MapPin size={14} /> : <Phone size={14} />}
                    </div>
                    <div className="audit-body">
                      <div className="audit-headline">
                        <strong>
                          {log.changeType === 'AddressUpdate' ? 'Address changed' : 'Phone changed'}
                        </strong>
                        <span className="audit-time">
                          <Calendar size={11} /> {new Date(log.changedAt).toLocaleString()}
                        </span>
                      </div>
                      {log.changeType === 'AddressUpdate' && (
                        <div className="audit-diff">
                          <span className="audit-old">{log.oldAddress || <em>(empty)</em>}</span>
                          <span className="audit-arrow">→</span>
                          <span className="audit-new">{log.newAddress || <em>(empty)</em>}</span>
                        </div>
                      )}
                      {log.changeType === 'PhoneUpdate' && (
                        <div className="audit-diff">
                          <span className="audit-old">{log.oldPhone || <em>(none)</em>}</span>
                          <span className="audit-arrow">→</span>
                          <span className="audit-new">{log.newPhone || <em>(none)</em>}</span>
                        </div>
                      )}
                      {log.changedByIp && (
                        <div className="audit-ip">From IP: {log.changedByIp}</div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
