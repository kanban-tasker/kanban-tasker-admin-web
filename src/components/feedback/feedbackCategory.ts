export function feedbackCategoryLabel(category: string, billingEnabled: boolean) {
  if (!billingEnabled && category === 'billing_account') return 'Account';
  return category.charAt(0).toUpperCase() + category.slice(1).replaceAll('_', ' ');
}
