
/**
 * Finds an account by matching either its referral code OR its id.
 * Mirrors the original's dual-purpose `acct()` helper, which was used
 * inconsistently in a few places (sometimes passed a code, sometimes
 * an id) — kept as-is here so nothing that depended on that leniency
 * breaks, but prefer the more specific helpers below in new code.
 */
export function findAccount(accounts, idOrCode) {
    return (
      accounts.find(a => a.code === idOrCode) ||
      accounts.find(a => a.id === idOrCode)
    );
  }
  
  /**
   * Finds an account by its referral code. This is the one used
   * everywhere sales reference accounts — every sale stores a `code`,
   * never an `id`, so this is the lookup you'll reach for most.
   */
  export function findAccountByCode(accounts, code) {
    return accounts.find(a => a.code === code);
  }
  
  /**
   * The salesperson who gets credit for a sale: the account itself if
   * it's a primary (salesperson), or the account it was recruited by
   * if it's an influencer. Used to resolve "Credited Salesperson" in
   * the Sales table and to attribute override commission.
   */
  export function creditedSalesperson(accounts, account) {
    if (!account) return null;
    return account.type === 'primary'
      ? account
      : accounts.find(x => x.id === account.recruitedBy);
  }