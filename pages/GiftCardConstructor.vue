<template>
  <main class="gift-card-constructor">
    <m-block-story
      story-slug="gift_cards_page_top"
      @story-rendered="onStoryRendered"
    />

    <section class="_constructor">
      <header class="_heading">
        <button v-if="step === 2" type="button" @click="step = 1">
          {{ $t('Back') }}
        </button>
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
          ref="selectionControl"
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
          :presets="amountPresets"
          :minimum="Number(cardProduct && cardProduct.am_open_amount_min)"
          :maximum="Number(cardProduct && cardProduct.am_open_amount_max)"
          :amount-error="amountError"
        />

        <div v-if="step === 2" ref="previewAnchor" class="_preview">
          <constructor-preview-panel
            v-model="designId"
            :template="selectedDesign"
            :designs="designs"
            :show-designs="step === 2"
            :label="previewLabel"
            :recipient="recipient"
            :sender="sender"
            :message="message"
            :balance="amount"
          />
        </div>

        <constructor-fields
          ref="fields"
          v-show="step === 2"
          v-model="personalization"
          class="_fields"
          :timezone-options="constructorTimezoneOptions"
          :christmas-available="christmasAvailable"
          :christmas-error="christmasError"
          :delivery-label="deliveryLabel"
          :message-placeholder="messagePlaceholder"
          :ready="canContinue"
          :submitting="submitting"
          :amount="formattedAmount"
          @submit="submit"
        />

        <div v-if="step === 1" ref="summaryAnchor" class="_summary">
          <constructor-summary
            v-if="item || amountChoice"
            :rows="summaryRows"
            :title="giftTitle"
            :step="step"
            :ready="canContinue"
            :rates-status="amountChoice ? 'amount' : ratesStatus"
            :country="countryName"
            :amount="formattedAmount"
            @next="next"
          >
            <template #preview>
              <constructor-preview
                v-if="selectedDesign"
                :template="selectedDesign"
                :recipient="recipient"
                :sender="sender"
                :message="message"
                :balance="amount"
              />
            </template>
          </constructor-summary>
        </div>
        <constructor-mini-summary
          v-if="(item || amountChoice) && step === 2"
          class="_summary"
          :title="giftTitle"
          :image="amountChoice ? '' : selectedPlush.image"
          :upgrades="amountChoice ? '' : upgradeDescription"
          :country="amountChoice ? '' : countryName"
          :amount="formattedAmount"
          @edit="step = 1"
        />
      </div>
      <section v-if="step === 1" class="_kit">
        <h2>{{ $t('Creativity Kit') }}</h2>
        <router-link :to="localizedRoute('/gift-box/')">
          {{ $t('Explore the Creativity Kit') }}
        </router-link>
      </section>
      <button v-if="step === 2" type="button" class="_preview-link" @click="showPreview">
        {{ $t('See your card preview') }}
      </button>
      <div class="_mobile-bar">
        <span>{{ formattedAmount }}</span>
        <SfButton v-if="step === 1" type="button" class="color-primary" @click="next">
          {{ $t('Next: Personalize') }}
        </SfButton>
        <SfButton v-else type="button" class="color-primary" :disabled="submitting" @click="submitFromBar">
          {{ $t('Add to Cart') }}
        </SfButton>
      </div>
    </section>

    <m-block-story
      story-slug="gift_cards_page_bottom"
      @story-rendered="onStoryRendered"
    />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import { htmlDecode } from '@vue-storefront/core/filters';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import { emitPageRenderedEvent } from 'src/modules/shared';
import MBlockStory from 'theme/components/molecules/m-block-story.vue';
import ConstructorPreviewPanel from 'theme/components/gift-card-constructor/ConstructorPreviewPanel.vue';
import ConstructorPreview from 'theme/components/gift-card-constructor/ConstructorPreview.vue';
import ConstructorSelection from 'theme/components/gift-card-constructor/ConstructorSelection.vue';
import ConstructorFields from 'theme/components/gift-card-constructor/ConstructorFields.vue';
import ConstructorSummary from 'theme/components/gift-card-constructor/ConstructorSummary.vue';
import ConstructorMiniSummary from 'theme/components/gift-card-constructor/ConstructorMiniSummary.vue';
import { useConstructorCopy } from 'theme/components/gift-card-constructor/use-constructor-copy';
import { loadConstructorProducts, useConstructor } from 'theme/components/gift-card-constructor/use-constructor';

const plushSkus = {
  budsie: { bundle: 'CustomBudsie1_bundle', shipping: 'simpleBudsie' },
  selfie: { bundle: 'CustomSelfie_bundle', shipping: 'simpleSelfie' },
  commission: { bundle: 'specialtyCommission_bundle', shipping: 'specialtyCommission' }
};

export default defineComponent({
  name: 'GiftCardConstructor',
  components: {
    SfHeading,
    SfButton,
    MBlockStory,
    ConstructorPreviewPanel,
    ConstructorPreview,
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
    const previewAnchor = ref<HTMLElement | null>(null);
    const summaryAnchor = ref<HTMLElement | null>(null);
    const selectionControl = ref<{ scrollToAmount: () => void } | null>(null);
    const fields = ref<{ onSubmit: () => Promise<void> } | null>(null);
    const next = () => {
      if (state.canContinue.value) state.step.value = 2;
      else if (state.amountChoice.value === 'other' && state.amountError.value) selectionControl.value?.scrollToAmount();
      else summaryAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    const showPreview = () => previewAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const submitFromBar = () => fields.value?.onSubmit();
    const selection = computed({
      get: () => ({
        plush: state.plush.value,
        quantity: state.quantity.value,
        country: state.country.value,
        upgradesEnabled: state.upgradesEnabled.value,
        amountChoice: state.amountChoice.value,
        customAmount: state.customAmount.value
      }),
      set: value => {
        state.plush.value = value.plush;
        state.quantity.value = value.quantity;
        state.country.value = value.country;
        state.upgradesEnabled.value = value.upgradesEnabled;
        state.amountChoice.value = value.amountChoice;
        state.customAmount.value = value.customAmount;
      }
    });
    const personalization = computed({
      get: () => ({
        recipient: state.recipient.value,
        email: state.email.value,
        emailToMe: state.emailToMe.value,
        buyerEmail: state.buyerEmail.value,
        sender: state.sender.value,
        message: state.message.value,
        delivery: state.delivery.value,
        deliveryDate: state.deliveryDate.value,
        timezone: state.timezone.value
      }),
      set: value => {
        state.recipient.value = value.recipient;
        state.email.value = value.email;
        state.emailToMe.value = value.emailToMe;
        state.buyerEmail.value = value.buyerEmail;
        state.sender.value = value.sender;
        state.message.value = value.message;
        state.delivery.value = value.delivery;
        state.deliveryDate.value = value.deliveryDate;
        state.timezone.value = value.timezone;
      }
    });
    const key = computed(() => 'gift-card-constructor');
    const dependencies = computed(() => ['blocks/gift_cards_page_top', 'blocks/gift_cards_page_bottom']);
    const { onStoryRendered } = useStoryblokReadinessTracker(key, dependencies, emitPageRenderedEvent);
    return { ...state, ...useConstructorCopy(state), localizedRoute, selection, personalization, onStoryRendered, previewAnchor, summaryAnchor, selectionControl, fields, next, showPreview, submitFromBar };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import '~@storefront-ui/shared/styles/helpers/layout';

$constructor-max-width: 75rem;
$step1-main-track: 1.35fr;
$step2-main-track: 1.12fr;

.gift-card-constructor {
  ._mobile-bar, ._preview-link { display: none; }
  ._kit { margin-top: var(--spacer-xl); }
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
      padding: var(--spacer-lg) var(--spacer-base) 6rem;
    }

    ._preview-link { display: block; }
    ._mobile-bar {
      position: fixed;
      z-index: 20;
      bottom: 0;
      left: 0;
      right: 0;
      display: flex;
      justify-content: space-between;
      padding: var(--spacer-sm) var(--spacer-base);
      background: var(--c-light);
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
