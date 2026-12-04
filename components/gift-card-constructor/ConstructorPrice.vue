<template>
  <SfPrice
    class="_price"
    :class="{ '-large': large }"
    :regular="regular || price"
    :special="regular ? price : ''"
  />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfPrice } from '@storefront-ui/vue';

export default defineComponent({
  name: 'ConstructorPrice',
  components: { SfPrice },
  props: {
    regular: {
      type: String,
      default: ''
    },
    price: {
      type: String,
      default: ''
    },
    large: {
      type: Boolean,
      default: false
    }
  }
});
</script>

<style lang="scss" scoped>
._price {
  --price-regular-color: var(--c-accent);
  --price-regular-font-weight: var(--font-bold);
  --price-regular-font-size: var(--font-base);
  --price-special-font-weight: var(--font-bold);
  --price-special-font-size: var(--font-base);
  --price-old-font-size: var(--font-base);

  display: inline-flex;
  color: var(--c-accent);
  font-size: var(--font-base);
  white-space: nowrap;

  &.-large {
    --price-regular-font-size: var(--font-2xl);
    --price-special-font-size: var(--font-2xl);

    font-size: var(--font-2xl);
  }
}
</style>
