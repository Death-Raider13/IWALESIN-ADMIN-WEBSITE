/**
 * Generate a card number for a new member
 * Format: YEAR-IWALESIN-XXX
 * Example: 2026-IWALESIN-001
 */
export const generateCardNumber = (memberCount: number): string => {
  const year = new Date().getFullYear();
  const paddedNumber = String(memberCount + 1).padStart(3, '0');
  return `${year}-IWALESIN-${paddedNumber}`;
};

/**
 * Validate card number format
 */
export const isValidCardNumber = (cardNumber: string): boolean => {
  const pattern = /^\d{4}-IWALESIN-\d{3}$/;
  return pattern.test(cardNumber);
};

/**
 * Extract member number from card number
 */
export const extractMemberNumber = (cardNumber: string): number | null => {
  const match = cardNumber.match(/^\d{4}-IWALESIN-(\d{3})$/);
  return match ? parseInt(match[1], 10) : null;
};
