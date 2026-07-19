
export function money(n) {
    return n < 0 ? '-$' + Math.abs(n).toFixed(2) : '$' + n.toFixed(2);
  }
export function initials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

export function statusPillClass(status) {
  if (status === 'Approved' || status === 'Active' || status === 'Paid' || status === 'Scheduled') {
    return status === 'Paid' || status === 'Scheduled' ? 'paidPill' : 'activePill';
  }
  if (status === 'Refunded' || status === 'On Hold' || status === 'Hold' || status === 'Account Hold' || status === 'Inactive') {
    return 'holdPill';
  }
  return 'pendingPill'; 
}


export function fmtDate(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function fmtLongDate(d) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}