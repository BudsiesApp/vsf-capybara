<template>
  <section class="constructor-upgrades">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="title"
    />

    <p class="_help">
      {{ $t('Our two most popular upgrades. Add them now and the card covers them too.') }}
    </p>

    <div
      class="_box _widget"
      :class="{ '-on': value }"
    >
      <SfCheckbox
        :selected="value"
        name="constructor-upgrades"
        class="_switch"
        @change="$emit('input', $event)"
      >
        <template #label>
          <div class="_switch-label sf-checkbox__label">
            <span>
              {{ $t('Add both upgrades') }}
            </span>

            <constructor-price
              :regular="regularAmountLabel"
              :price="upgradePrice(amount)"
            />
          </div>
        </template>
      </SfCheckbox>

      <article
        v-for="upgrade in upgrades"
        :key="upgrade.sku"
        class="_upgrade"
      >
        <img
          v-if="upgrade.image"
          :src="upgrade.image"
          :alt="upgrade.name"
        >

        <div>
          <div class="_upgrade-title">
            <strong>
              {{ upgrade.name }}
            </strong>

            <constructor-price
              :regular="regularPrice(upgrade.regular)"
              :price="upgradePrice(upgrade.price)"
            />
          </div>

          <p class="_upgrade-description">
            {{ upgrade.description }}
          </p>
        </div>
      </article>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { SfCheckbox, SfHeading } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import ConstructorPrice from './ConstructorPrice.vue';
import type { UpgradeOption } from './ConstructorSelection.vue';

export default defineComponent({
  name: 'ConstructorUpgrades',
  components: { SfCheckbox, SfHeading, ConstructorPrice },
  props: {
    value: {
      type: Boolean,
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    upgrades: {
      type: Array as PropType<UpgradeOption[]>,
      required: true
    },
    amount: {
      type: String,
      required: true
    },
    regularAmount: {
      type: String,
      default: ''
    }
  },
  setup (props) {
    const i18n = useI18n();
    const title = computed(() => i18n.t('Upgrade Their Plush (optional)').toString());
    const upgradePrice = (price: string) => i18n.t(
      props.quantity > 1 ? '+ {price} each' : '+ {price}', { price }
    ).toString();
    const regularPrice = (price?: string) => price ? upgradePrice(price) : '';
    const regularAmountLabel = computed(() => regularPrice(props.regularAmount));
    return {
      title,
      upgradePrice,
      regularPrice,
      regularAmountLabel
    };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$upgrade-thumbnail-size: 4.5rem;
$upgrade-off-opacity: 0.55;

.constructor-upgrades {
  @include constructor-form;

  ._box {
    @include constructor-card;

    padding: var(--spacer-sm) var(--spacer-base);
    transition: background-color 0.15s, border-color 0.15s;

    &.-on {
      border-color: var(--c-primary);
      background: var(--c-light);
    }
  }

  ._switch {
    --checkbox-font-size: var(--font-base);
    --checkbox-font-weight: var(--font-semibold);
    --checkbox-label-margin: 0 0 0 var(--spacer-sm);

    ::v-deep .sf-checkbox__container {
      align-items: center;
    }

    ::v-deep .sf-checkbox__label {
      flex: 1;
    }
  }

  ._switch-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacer-sm);
    width: 100%;
  }

  ._upgrade {
    display: flex;
    align-items: flex-start;
    gap: var(--spacer-sm);
    margin-top: var(--spacer-sm);
    opacity: $upgrade-off-opacity;
    transition: opacity 0.2s;

    img {
      flex: none;
      width: $upgrade-thumbnail-size;
      height: $upgrade-thumbnail-size;
      object-fit: cover;
      border-radius: $constructor-card-radius;
    }
  }

  ._box.-on ._upgrade {
    opacity: 1;
  }

  ._upgrade-title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--spacer-xs);
  }

  ._upgrade-description {
    margin: var(--spacer-2xs) 0 0;
    font-size: var(--font-sm);
  }
}
</style>
