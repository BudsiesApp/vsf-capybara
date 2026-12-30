import i18n from '@vue-storefront/i18n';
import CartAddResult from '@vue-storefront/core/modules/cart/types/CartAddResult';
import ServerError from 'src/modules/shared/types/server-error';

// The storefront's own price and stock checks reject a product with error notifications instead of throwing
export function assertProductAdded ({ clientNotifications, savedItem }: CartAddResult): void {
  if (savedItem) {
    return;
  }

  const reasons = clientNotifications
    .filter(({ type }) => type === 'error')
    .map(({ message }) => message);

  throw new ServerError(reasons.join(' ') || i18n.t('Something went wrong. Please try again.').toString());
}
