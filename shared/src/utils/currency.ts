/**
 * Format integer paise into Indian Rupee display string, e.g. 23048 -> "₹230.48".
 */
export function formatPaiseToRupees(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${rem.toString().padStart(2, '0')}`;
}

/**
 * Format integer paise into plain decimal rupees string for UPI links, e.g. 23048 -> "230.48".
 */
export function formatPaisePlain(paise: number): string {
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${rupees}.${rem.toString().padStart(2, '0')}`;
}

/**
 * Convert decimal rupees to integer paise safely.
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Validate standard Indian UPI ID format (e.g. name@okaxis, 9876543210@ybl).
 */
export function isValidUpiId(upiId: string): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(upiId.trim());
}

/**
 * Generate a UPI deep-link for P2P reimbursement.
 */
export function generateUpiLink(params: {
  upiId: string | null | undefined;
  payeeName: string;
  amountPaise: number;
  roomCode: string;
}): string | null {
  if (!params.upiId || !isValidUpiId(params.upiId) || params.amountPaise <= 0) {
    return null;
  }
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim().slice(0, 50),
    am: formatPaisePlain(params.amountPaise),
    cu: 'INR',
    tn: `SplitBite-${params.roomCode}`,
  });
  return `upi://pay?${query.toString()}`;
}
