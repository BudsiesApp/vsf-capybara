import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import {
  GiftCardBuilderChoicePayload,
  GiftCardBuilderEvents,
  GiftCardBuilderPersonalizePayload
} from 'src/modules/gift-card/types/GiftCardBuilderEvents';
import type { CardPersonalization, GiftSelection } from './types';
import { unknownUsState } from './use-constructor';

const deliveryValues = { now: 'immediate', christmas: 'christmas', date: 'scheduled' } as const;

/** Reports the buyer's builder interactions; one instance lives as long as the page. */
export function useGiftCardBuilderTracking () {
  let started = false;

  function trackStart (): void {
    if (started) return;
    started = true;
    EventBus.$emit(GiftCardBuilderEvents.START);
  }

  function choose (choice: GiftCardBuilderChoicePayload): void {
    trackStart();
    EventBus.$emit(GiftCardBuilderEvents.CHOICE, choice);
  }

  function trackSelectionChange (previous: GiftSelection, next: GiftSelection): void {
    const selectionChanged = previous.amountChoice !== next.amountChoice
      || (!next.amountChoice && previous.plush !== next.plush);

    if (selectionChanged && next.amountChoice === 'other') trackStart();
    else if (selectionChanged && next.amountChoice) choose({ field: 'amount', value: 'preset' });
    else if (selectionChanged) choose({ field: 'product', value: next.plush });

    if (previous.quantity !== next.quantity) choose({ field: 'quantity', value: next.quantity });
    if (previous.upgradesEnabled !== next.upgradesEnabled) choose({ field: 'upgrades', value: next.upgradesEnabled });
    if (previous.country !== next.country) choose({ field: 'country', value: next.country });
    if (previous.usState !== next.usState) {
      choose({ field: 'state', value: next.usState === unknownUsState ? 'unknown' : 'selected' });
    }
  }

  function trackPersonalizationChange (previous: CardPersonalization, next: CardPersonalization): void {
    if (previous.emailToMe !== next.emailToMe) choose({ field: 'email_to', value: next.emailToMe ? 'buyer' : 'recipient' });
    if (previous.delivery !== next.delivery) choose({ field: 'delivery', value: deliveryValues[next.delivery] });
  }

  function trackDesignChange (title: string | undefined, id: number): void {
    choose({ field: 'design', value: title || String(id) });
  }

  function trackAmountBlur (): void {
    choose({ field: 'amount', value: 'custom' });
  }

  function trackPersonalize ({ plush, amountChoice, upgradesEnabled }: GiftSelection): void {
    const payload: GiftCardBuilderPersonalizePayload = amountChoice
      ? { type: amountChoice === 'other' ? 'amount_custom' : 'amount_preset', upgrades: undefined }
      : { type: plush, upgrades: plush === 'commission' ? false : upgradesEnabled };

    EventBus.$emit(GiftCardBuilderEvents.PERSONALIZE, payload);
  }

  return { trackSelectionChange, trackPersonalizationChange, trackDesignChange, trackAmountBlur, trackStart, trackPersonalize };
}
