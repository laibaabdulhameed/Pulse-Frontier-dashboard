'use client';

import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import styles from './AddSaleModal.module.css';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  date: '', order: '', customer: '', product: '', amount: '', code: '', status: 'Approved',
};

export default function AddSaleModal({ open, onClose }) {
  const { accounts, findAccountByCode, creditedSalesperson, saveManualSale } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // reset + default the date and code whenever the modal opens
  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY_FORM, date: todayISO(), code: accounts[0]?.code || '' });
      setError('');
      setSaving(false);
    }
  }, [open, accounts]);

  if (!open) return null;

  const person = findAccountByCode(form.code);
  const credited = person ? creditedSalesperson(person) : null;

  function handleField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.date || !form.order.trim() || !form.customer.trim() || !form.product.trim() || !form.amount) {
      setError('All fields are required.');
      return;
    }
    const amount = Number(form.amount);
    if (isNaN(amount) || amount <= 0) {
      setError('Commissionable Sale must be a positive number.');
      return;
    }
    if (!person) {
      setError('Select a valid referral code.');
      return;
    }

    const order = form.order.trim().startsWith('#') ? form.order.trim() : '#' + form.order.trim();

    const saleData = {
      date: form.date,
      order,
      customer: form.customer.trim(),
      product: form.product.trim(),
      amount,
      code: form.code,
      status: form.status,
      personalRate: person.rate,                                       // snapshotted at entry
      overrideRate: person.type === 'recruited' ? (credited?.overrideRate || 0) : 0,
      personalBatchId: null,
      overrideBatchId: null,
      soldByName: person.name,                                         // used only for the toast message
    };

    setError('');
    setSaving(true);
    try {
      await saveManualSale(saleData);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save sale. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick}>
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.modalHead}>
          <h2>Add Manual Sale</h2>
          <button className={styles.close} type="button" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form className={styles.modalBody} onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>Sale Date</label>
              <input type="date" value={form.date} onChange={e => handleField('date', e.target.value)} required />
            </div>
            <div className={styles.field}>
              <label>Order Number</label>
              <input value={form.order} onChange={e => handleField('order', e.target.value)} placeholder="PF-1843" required />
            </div>
            <div className={styles.fieldFull}>
              <label>Customer</label>
              <input value={form.customer} onChange={e => handleField('customer', e.target.value)} placeholder="Customer name" required />
            </div>
            <div className={styles.field}>
              <label>Product</label>
              <input value={form.product} onChange={e => handleField('product', e.target.value)} placeholder="ShotPulse" required />
            </div>
            <div className={styles.field}>
              <label>Commissionable Sale</label>
              <input type="number" min="0.01" step="0.01" value={form.amount} onChange={e => handleField('amount', e.target.value)} placeholder="99.00" required />
            </div>
            <div className={styles.fieldFull}>
              <label>Referral Code / Sold By</label>
              <select value={form.code} onChange={e => handleField('code', e.target.value)} required>
                {accounts.map(a => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.name} ({a.type === 'primary' ? 'Salesperson' : 'Influencer'})
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label>Sold By</label>
              <input readOnly value={person ? `${person.name} · ${person.type === 'primary' ? 'Salesperson' : 'Influencer'}` : ''} />
            </div>
            <div className={styles.field}>
              <label>Credited Salesperson</label>
              <input readOnly value={credited?.name || ''} />
            </div>
            <div className={styles.fieldFull}>
              <label>Customer Discount (informational)</label>
              <input readOnly value={person?.discountRate ? `${person.discountRate}% off — configured in Add Account for this code` : 'No discount configured for this code'} />
            </div>
            <div className={styles.fieldFull}>
              <label>Status</label>
              <select value={form.status} onChange={e => handleField('status', e.target.value)}>
                <option>Approved</option>
                <option>Return Window</option>
                <option>On Hold</option>
              </select>
              <span className={styles.hint}>New sales can&apos;t be entered as already-refunded — request the refund after entry instead.</span>
            </div>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <div className={styles.actions}>
            <button className="btn btnSecondary" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Sale'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}