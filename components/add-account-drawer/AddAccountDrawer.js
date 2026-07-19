
'use client';

import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_INFLUENCER_RATE, DEFAULT_SALESPERSON_OVERRIDE_RATE } from '../../lib/constants';
import styles from './AddAccountDrawer.module.css';

const EMPTY_FORM = {
  name: '', email: '', type: 'primary', rate: '', overrideRate: '',
  discountRate: '', code: '', status: 'Pending Setup', recruiterId: '',
};

export default function AddAccountDrawer({ open, onClose }) {
  const { accounts, saveAccount } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const primaries = accounts.filter(a => a.type === 'primary');

  function handleClose() {
    setForm(EMPTY_FORM);
    setError('');
    onClose();
  }

  function handleTypeChange(type) {
    // Default commission split: influencers get the bigger personal cut, the
    // recruiting salesperson gets a smaller override. Only fills in if the
    // field is still blank, so it won't clobber a value already typed.
    setForm(prev => {
      const next = { ...prev, type };
      if (type === 'recruited' && !prev.rate) next.rate = String(DEFAULT_INFLUENCER_RATE);
      if (type === 'primary' && !prev.overrideRate) next.overrideRate = String(DEFAULT_SALESPERSON_OVERRIDE_RATE);
      return next;
    });
  }

  function handleField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    const name = form.name.trim();
    const email = form.email.trim();
    const rate = parseFloat(form.rate);
    const overrideRate = form.type === 'primary' ? (parseFloat(form.overrideRate) || 0) : 0;
    const discountRate = parseFloat(form.discountRate) || 0;
    const code = form.code.trim().toUpperCase();
    const recruitedBy = form.type === 'recruited' ? form.recruiterId : null;
  
    if (!name || !email || !code || isNaN(rate)) {
      setError('Name, email, referral code, and commission rate are required.');
      return;
    }
    if (accounts.some(a => a.code === code)) {
      setError(`Referral code "${code}" is already in use — pick a unique one.`);
      return;
    }
    if (form.type === 'recruited' && !recruitedBy) {
      setError('An influencer needs a recruiting salesperson. Add a salesperson first.');
      return;
    }
  
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).slice(2, 5);
  
    try {
      await saveAccount({ id, name, email, type: form.type, code, rate, overrideRate, discountRate, recruitedBy, status: form.status });
      handleClose();
    } catch (err) {
      setError(err.message || 'Failed to save account — please try again.');
      // form stays open, values are preserved, so the user doesn't retype everything
    }
  }



  return (
    <aside className={`${styles.drawer} ${open ? styles.open : ''}`}>
      <div className={styles.drawerHead}>
        <h2>Add Account</h2>
        <button className={styles.close} onClick={handleClose}>×</button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.formGrid}>
        <div className={styles.fieldFull}>
          <label>Full Name</label>
          <input value={form.name} onChange={e => handleField('name', e.target.value)} placeholder="e.g. Jordan Mills" />
        </div>
        <div className={styles.fieldFull}>
          <label>Email</label>
          <input type="email" value={form.email} onChange={e => handleField('email', e.target.value)} placeholder="jordan@example.com" />
        </div>
        <div className={styles.fieldFull}>
          <label>Account Type</label>
          <select value={form.type} onChange={e => handleTypeChange(e.target.value)}>
            <option value="primary">Salesperson</option>
            <option value="recruited">Influencer</option>
          </select>
        </div>

        {form.type === 'recruited' && (
          <div className={styles.fieldFull}>
            <label>Recruiting Salesperson</label>
            <select value={form.recruiterId} onChange={e => handleField('recruiterId', e.target.value)}>
              <option value="">Select a salesperson</option>
              {primaries.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <span className={styles.hint}>The recruiting salesperson receives credit for this influencer&apos;s sales and may also receive an override commission.</span>
          </div>
        )}

        <div className={styles.field}>
          <label>Commission Rate</label>
          <input value={form.rate} onChange={e => handleField('rate', e.target.value)} placeholder="e.g. 10" />
          <span className={styles.hint}>Whole percent, e.g. 10 for 10%.</span>
        </div>

        {form.type === 'primary' && (
          <div className={styles.field}>
            <label>Influencer Override Rate</label>
            <input value={form.overrideRate} onChange={e => handleField('overrideRate', e.target.value)} placeholder="e.g. 3" />
            <span className={styles.hint}>Paid to the salesperson on sales generated by recruited influencers.</span>
          </div>
        )}

        <div className={styles.field}>
          <label>Customer Discount</label>
          <input value={form.discountRate} onChange={e => handleField('discountRate', e.target.value)} placeholder="e.g. 10" />
          <span className={styles.hint}>% off shown to the customer at checkout when they use this code.</span>
        </div>

        <div className={styles.fieldFull}>
          <label>Referral Code</label>
          <input value={form.code} onChange={e => handleField('code', e.target.value.toUpperCase())} placeholder="JORDAN10" style={{ textTransform: 'uppercase' }} />
        </div>

        <div className={styles.fieldFull}>
          <label>Status</label>
          <select value={form.status} onChange={e => handleField('status', e.target.value)}>
            <option>Active</option>
            <option>Pending Setup</option>
            <option>Hold</option>
            <option>Inactive</option>
          </select>
        </div>
      </div>

      <div className={styles.actions}>
        <button className="btn btnSecondary" onClick={handleClose}>Cancel</button>
        <button className="btn" onClick={handleSave}>Save Account</button>
      </div>
    </aside>
  );
}