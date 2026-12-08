<template>
  <main class="gift-a-budsie">
    <m-block-story
      story-slug="gift_a_budsie_page_top"
      @story-rendered="onStoryRendered"
    />

    <section class="_constructor">
      <header class="_heading">
        <SfHeading
          class="_step-title sf-heading--no-underline"
          :level="2"
          :title="$t('Step {number}', { number: step })"
        />

        <SfHeading
          class="_step-subtitle sf-heading--no-underline"
          :level="1"
          :title="stepTitle"
        />
      </header>

      <p
        v-if="!ready"
        class="_error"
        role="alert"
      >
        {{ $t('Gift options could not be loaded. Please try again later.') }}
      </p>

      <div
        class="_layout"
        :class="{ '-step2': step === 2 }"
      >
        <constructor-selection
          v-show="step === 1"
          v-model="selection"
          class="_step1"
          :plush-options="plushOptions"
          :country-options="countryOptions"
          :upgrades="upgradeOptions"
          :upgrades-amount="upgradesPrice"
          :upgrades-regular-amount="upgradesRegularAmount"
          :shipping-label="shippingLabel"
          :shipping-amount="shippingAmount"
        />

        <constructor-preview-panel
          v-show="step === 2"
          v-model="designId"
          class="_preview"
          :template="selectedDesign"
          :designs="designs"
          :label="previewLabel"
          :recipient="recipient"
          :sender="sender"
          :message="message"
          :coverage="coverage"
          :balance="amount"
        />

        <constructor-fields
          v-show="step === 2"
          v-model="personalization"
          class="_fields"
          :timezone-options="constructorTimezoneOptions"
          :delivery-label="deliveryLabel"
          :message-placeholder="messagePlaceholder"
          :ready="canContinue"
          :submitting="submitting"
          :amount="formattedAmount"
          @submit="submit"
        />

        <constructor-summary
          v-if="item && step === 1"
          class="_summary"
          :rows="summaryRows"
          :title="giftTitle"
          :image="selectedPlush.image"
          :note="balanceNote"
          :plush="notePlush"
          :quantity="quantity"
          :step="step"
          :ready="canContinue"
          :rates-status="ratesStatus"
          :country="countryName"
          :amount="formattedAmount"
          @next="step = 2"
        />
        <constructor-mini-summary
          v-if="item && step === 2"
          class="_summary"
          :title="giftTitle"
          :image="selectedPlush.image"
          :upgrades="upgradeDescription"
          :country="countryName"
          :amount="formattedAmount"
          @edit="step = 1"
        />
      </div>
    </section>

    <m-block-story
      story-slug="gift_a_budsie_page_bottom"
      @story-rendered="onStoryRendered"
    />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import { htmlDecode } from '@vue-storefront/core/filters';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import { emitPageRenderedEvent } from 'src/modules/shared';
import MBlockStory from 'theme/components/molecules/m-block-story.vue';
import ConstructorPreviewPanel from 'theme/components/gift-card-constructor/ConstructorPreviewPanel.vue';
import ConstructorSelection from 'theme/components/gift-card-constructor/ConstructorSelection.vue';
import ConstructorFields from 'theme/components/gift-card-constructor/ConstructorFields.vue';
import ConstructorSummary from 'theme/components/gift-card-constructor/ConstructorSummary.vue';
import ConstructorMiniSummary from 'theme/components/gift-card-constructor/ConstructorMiniSummary.vue';
import { useConstructorCopy } from 'theme/components/gift-card-constructor/use-constructor-copy';
import { loadConstructorProducts, useConstructor } from 'theme/components/gift-card-constructor/use-constructor';

const plushSkus = {
  budsie: { bundle: 'CustomBudsie1_bundle', shipping: 'simpleBudsie' },
  selfie: { bundle: 'CustomSelfie_bundle', shipping: 'simpleSelfie' }
};

export default defineComponent({
  name: 'GiftABudsie',
  components: {
    SfHeading,
    MBlockStory,
    ConstructorPreviewPanel,
    ConstructorSelection,
    ConstructorFields,
    ConstructorSummary,
    ConstructorMiniSummary
  },
  metaInfo () {
    const product = this.cardProduct;
    return {
      title: htmlDecode(product?.meta_title || product?.name),
      meta: product?.meta_description
        ? [
          {
            vmid: 'description',
            name: 'description',
            content: htmlDecode(product.meta_description)
          }
        ]
        : []
    };
  },
  async asyncData ({ store }) {
    try {
      await loadConstructorProducts(store, plushSkus);
    } catch (_) {
      // Client displays loading failures.
    }
  },
  setup () {
    const state = useConstructor(plushSkus);
    const selection = computed({
      get: () => ({
        plush: state.plush.value,
        quantity: state.quantity.value,
        country: state.country.value,
        upgradesEnabled: state.upgradesEnabled.value
      }),
      set: value => {
        state.plush.value = value.plush;
        state.quantity.value = value.quantity;
        state.country.value = value.country;
        state.upgradesEnabled.value = value.upgradesEnabled;
      }
    });
    const personalization = computed({
      get: () => ({
        recipient: state.recipient.value,
        email: state.email.value,
        sender: state.sender.value,
        message: state.message.value,
        scheduled: state.scheduled.value,
        timezone: state.timezone.value
      }),
      set: value => {
        state.recipient.value = value.recipient;
        state.email.value = value.email;
        state.sender.value = value.sender;
        state.message.value = value.message;
        state.scheduled.value = value.scheduled;
        state.timezone.value = value.timezone;
      }
    });
    const key = computed(() => 'gift-a-budsie');
    const dependencies = computed(() => ['blocks/gift_a_budsie_page_top', 'blocks/gift_a_budsie_page_bottom']);
    const { onStoryRendered } = useStoryblokReadinessTracker(key, dependencies, emitPageRenderedEvent);
    return { ...state, ...useConstructorCopy(state), selection, personalization, onStoryRendered };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import '~@storefront-ui/shared/styles/helpers/layout';

$constructor-max-width: 75rem;
$step1-main-track: 1.35fr;
$step2-main-track: 1.12fr;

.gift-a-budsie {
  ._constructor {
    max-width: $constructor-max-width;
    margin: auto;
    padding: var(--spacer-lg) var(--spacer-base) var(--spacer-2xl);
    color: var(--c-text);
  }

  ._heading {
    margin-bottom: var(--spacer-lg);
    text-align: center;
  }

  ._step-title {
    @include border(--step-border, 0 0 4px 0, solid, var(--vertical-steps-form-step-title-color, var(--c-warning)));
    --heading-title-color: var(--vertical-steps-form-step-title-color, var(--c-warning));
    --heading-title-margin: 0;
    --heading-title-font-size: var(--font-xl);

    display: inline-block;
    text-transform: uppercase;
  }

  ._step-subtitle {
    --heading-title-font-weight: var(--font-medium);
    --heading-title-font-size: var(--font-xl);
    --heading-title-margin: var(--spacer-sm) 0 0;
  }

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, $step1-main-track) minmax(0, 1fr);
    grid-template-areas: 'step1 summary';
    gap: var(--spacer-xl);
    align-items: start;

    &.-step2 {
      grid-template-columns: minmax(0, $step2-main-track) minmax(0, 1fr);
      grid-template-areas: 'preview summary' 'preview fields';
      gap: var(--spacer-base) var(--spacer-xl);
    }
  }

  ._step1 {
    grid-area: step1;
  }

  ._preview {
    grid-area: preview;
  }

  ._summary {
    grid-area: summary;
  }

  ._fields {
    grid-area: fields;
  }

  ._step1,
  ._preview,
  ._summary,
  ._fields {
    min-width: 0;
  }

  ._error {
    color: var(--c-danger);
  }

  @include for-mobile {
    ._constructor {
      padding: var(--spacer-lg) var(--spacer-base);
    }

    ._layout {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'step1' 'summary';
      gap: var(--spacer-base);

      &.-step2 {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: 'preview' 'summary' 'fields';
      }
    }
  }
}
</style>
