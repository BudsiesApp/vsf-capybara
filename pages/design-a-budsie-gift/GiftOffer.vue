<template>
  <div class="offer">
    <div v-if="prices" class="price">
      <div class="amount">
        <strong>{{ prices.total }}</strong> <span>{{ $t('total for US delivery') }}</span>
      </div>
      <p class="base-price">
        {{ $t('Handmade Budsie') }}: {{ prices.budsies }}
      </p>
      <p>{{ $t('Your gift covers shipping and applicable sales tax on the finished Budsie, so the recipient pays nothing.') }}</p>
      <p>{{ $t('The digital invitation and Budsies Character Creator are included at no extra cost.') }}</p>
      <p>{{ $t('See international totals during personalization.') }}</p>
    </div>
    <router-link class="action" :to="localizedRoute({ name: 'virtual-product', params: { parentSku: VOUCHER_SKU } })">
      {{ $t('Personalize Your Gift') }}
    </router-link>
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { VOUCHER_SKU } from 'theme/helpers/gift-voucher';
import type { GiftBreakdown } from './use-gift-price';

export default defineComponent({
  name: 'GiftOffer',
  props: { prices: { type: Object as PropType<GiftBreakdown>, default: null } },
  setup: () => ({ localizedRoute, VOUCHER_SKU })
});
</script>

<style lang="scss" scoped>
@import '../../components/gift-card-constructor/form';
.offer { display: flex; flex-direction: column; gap: 20px; text-align: center; }
.amount span { white-space: nowrap; }
.amount strong { font-size: 2rem; font-weight: 700; color: var(--gift-card-green); }
.price p { margin: 4px 0 0; font-size: 14px; }
.base-price { font-weight: bold; }
.action { @include constructor-action; display: block; padding: 16px 24px; color: white; font-weight: 700; text-align: center; text-decoration: none; }
@media (max-width: 767px) { .offer { gap: 16px; } }
</style>
