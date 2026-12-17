<template>
  <div class="offer">
    <div v-if="price" class="price">
      <div class="amount">
        <span>{{ $t('From') }}</span> <strong>{{ price }}</strong>
      </div>
      <p>{{ $t('Price varies by destination.') }}<br>{{ $t('Shipping and applicable sales taxes included.') }}</p>
    </div>
    <router-link class="action" :to="localizedRoute({ name: 'virtual-product', params: { parentSku: VOUCHER_SKU } })">
      {{ $t('Personalize Your Gift') }}
    </router-link>
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { VOUCHER_SKU } from 'theme/helpers/gift-voucher';

export default defineComponent({
  name: 'GiftOffer',
  props: { price: { type: String, default: '' } },
  setup: () => ({ localizedRoute, VOUCHER_SKU })
});
</script>

<style lang="scss" scoped>
@import '../../components/gift-card-constructor/form';
.offer { display: flex; flex-direction: column; gap: 20px; text-align: center; }
.amount { white-space: nowrap; }
.amount strong { font-size: 2rem; font-weight: 700; color: var(--gift-card-green); }
.price p { margin: 4px 0 0; font-size: 14px; }
.action { @include constructor-action; display: block; padding: 16px 24px; color: white; font-weight: 700; text-align: center; text-decoration: none; }
@media (max-width: 767px) { .offer { gap: 16px; } }
</style>
