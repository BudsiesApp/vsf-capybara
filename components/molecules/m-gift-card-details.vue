<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div class="m-gift-card-details">
    <dl class="_list">
      <template v-if="isCart">
        <div v-if="details.recipientName" class="_row">
          <dt class="_label">{{ $t('For') }}</dt>
          <dd class="_value">
            {{ details.recipientName }}
          </dd>
        </div>

        <div v-if="details.recipientEmail" class="_row">
          <dt class="_label">{{ $t('Email to') }}</dt>
          <dd class="_value">
            <span class="_email">{{ details.recipientEmail }}</span>
          </dd>
        </div>
      </template>

      <div v-else-if="details.recipientName || details.recipientEmail" class="_row">
        <dt class="_label">{{ $t('To') }}</dt>
        <dd class="_value">
          {{ details.recipientName }}
          <span v-if="details.recipientEmail" class="_email">{{ details.recipientEmail }}</span>
        </dd>
      </div>

      <div v-if="isCart && details.senderName" class="_row">
        <dt class="_label">{{ $t('From') }}</dt>
        <dd class="_value">
          {{ details.senderName }}
        </dd>
      </div>

      <div v-if="details.delivery.kind !== 'physical'" class="_row">
        <dt class="_label">{{ $t('Delivery') }}</dt>
        <dd class="_value">
          {{ deliveryText }} <span v-if="zoneName" class="_zone">· {{ zoneName }}</span>
        </dd>
      </div>

      <div v-if="coverageText" class="_row">
        <dt class="_label">{{ $t('Covers') }}</dt>
        <dd class="_value">
          {{ coverageText }}
          <ul v-if="isCart && upgrades.length" class="_upgrades">
            <li v-for="upgrade in upgrades" :key="upgrade">
              <svg class="_check" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M1 5.2 3.8 8 9 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>{{ upgrade }}</span>
            </li>
          </ul>
        </dd>
      </div>

      <div v-if="isCart && details.message" class="_row">
        <dt class="_label">{{ $t('Message') }}</dt>
        <dd class="_value _message" :class="{ '-expanded': isExpanded }">
          <span class="_message-text">{{ messageText }}</span>
          <button
            v-if="messagePreview"
            type="button"
            class="_toggle"
            :aria-expanded="isExpanded ? 'true' : 'false'"
            @click="isExpanded = !isExpanded"
          >
            {{ isExpanded ? $t('Show less') : $t('Show more') }}
          </button>
        </dd>
      </div>
    </dl>
  </div>
</template>

<script lang="ts">
import { useI18n } from '@vue-storefront/core/application-services';
import { computed, defineComponent, PropType, ref } from 'vue';

import { constructorCountryPhrase, constructorQuantityPhrase } from 'src/modules/gift-card/helpers/constructor-labels';
import {
  formatGiftCardDay,
  formatGiftCardZone,
  getGiftCardMessagePreview,
  GiftCardDetails
} from 'src/modules/gift-card/helpers/gift-card-details';

export default defineComponent({
  name: 'MGiftCardDetails',
  props: {
    details: {
      type: Object as PropType<GiftCardDetails>,
      required: true
    },
    mode: {
      type: String as PropType<'cart' | 'checkout'>,
      default: 'cart'
    }
  },
  setup (props) {
    const i18n = useI18n();
    const translate = (key: string, values: Record<string, string | number> = {}): string => i18n.t(key, values).toString();

    const isCart = computed<boolean>(() => props.mode === 'cart');
    const isExpanded = ref(false);

    const deliveryText = computed<string>(() => {
      const { kind, date } = props.details.delivery;

      if (!date || kind === 'immediate') {
        return translate('Right after checkout');
      }

      return translate(
        kind === 'christmas' ? 'Christmas morning ({date})' : 'Scheduled for {date}',
        { date: formatGiftCardDay(date) }
      );
    });

    const zoneName = computed<string | undefined>(() => {
      const { date, timezone } = props.details.delivery;

      return date && timezone ? formatGiftCardZone(date, timezone) : undefined;
    });

    const coverageText = computed<string>(() => {
      const coverage = props.details.coverage;

      if (!coverage) {
        return '';
      }

      const { key, values } = constructorQuantityPhrase(coverage.product, coverage.quantity);
      const quantityPhrase = translate(key, {
        ...values,
        ...(typeof values.plush === 'string' ? { plush: translate(values.plush) } : {})
      });
      if (coverage.includeShippingAndTax === false) {
        return quantityPhrase;
      }

      const country = translate('shipping to {country}', {
        country: translate(constructorCountryPhrase(coverage.countryCode))
      });

      return `${quantityPhrase} · ${country}`;
    });

    const upgrades = computed<string[]>(() =>
      (props.details.coverage?.upgrades || []).map(upgrade => translate(upgrade))
    );

    const messagePreview = computed<string | undefined>(() =>
      props.details.message ? getGiftCardMessagePreview(props.details.message) : undefined
    );

    const messageText = computed<string>(() =>
      messagePreview.value && !isExpanded.value ? messagePreview.value : props.details.message || ''
    );

    return {
      coverageText,
      deliveryText,
      isCart,
      isExpanded,
      messagePreview,
      messageText,
      upgrades,
      zoneName
    };
  }
});
</script>

<style lang="scss" scoped>
// Layout follows the available width of the component, not the viewport: the unscoped container
// rules below set these custom properties. Defaults are the narrow, inline-label layout.
.m-gift-card-details {
  container: gift-card-details / inline-size;
  font-size: var(--font-xs);
  line-height: 1.4;
  color: var(--c-text);

  ._list {
    margin: 0;
    padding: 0;
  }

  ._row {
    display: var(--gift-card-details-row-display, block);
    grid-template-columns: var(--gift-card-details-label-column, auto) minmax(0, 1fr);
    column-gap: var(--spacer-xs);

    & + ._row {
      margin-top: var(--spacer-xs);
    }
  }

  ._label {
    display: inline;
    margin: 0 0.25em 0 0;
    font-weight: var(--font-bold);

    &::after {
      content: var(--gift-card-details-label-suffix, ":");
    }
  }

  ._value {
    display: var(--gift-card-details-value-display, inline);
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }

  ._email {
    display: block;
  }

  ._zone {
    display: var(--gift-card-details-zone-display, none);
    color: var(--c-text-muted);
    white-space: nowrap;
  }

  ._message-text {
    white-space: pre-line;
  }

  ._toggle {
    display: inline;
    margin: 0 0 0 0.25em;
    padding: var(--spacer-2xs) 0;
    border: 0;
    background: none;
    color: var(--c-text);
    font: inherit;
    font-weight: var(--font-medium);
    text-decoration: underline;
    white-space: nowrap;
    cursor: pointer;
  }

  ._message.-expanded ._toggle {
    display: block;
    margin: 2px 0 0;
  }

  ._upgrades {
    margin: var(--spacer-2xs) 0 0;
    padding: 0;
    list-style: none;

    li {
      display: flex;
      align-items: baseline;
      gap: 6px;

      & + li {
        margin-top: 2px;
      }
    }
  }

  ._check {
    flex: none;
    width: 9px;
    height: 9px;
    color: var(--c-primary);
  }
}
</style>

<!-- The scoped style plugin does not rewrite @container rules, so these only set custom properties. -->
<style lang="scss">
// Room for a label column.
@container gift-card-details (min-width: 20rem) {
  .m-gift-card-details > * {
    --gift-card-details-row-display: grid;
    --gift-card-details-label-column: 4.5rem;
    --gift-card-details-label-suffix: "";
    --gift-card-details-value-display: block;
  }
}

// Room for the saved time zone after the longest date on the same line.
@container gift-card-details (min-width: 32rem) {
  .m-gift-card-details > * {
    --gift-card-details-zone-display: inline;
  }
}
</style>
