import i18n from '@vue-storefront/core/i18n';

export function getCartItemOptionErrorMessage (error: unknown): string {
  const fallbackMessage = i18n.t('Something went wrong').toString();

  return (error as Error)?.message || fallbackMessage;
}
