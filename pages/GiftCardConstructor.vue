<template>
  <main class="gift-card-constructor" :class="{ '-step2': step === 2 }">
    <gift-cards-hero class="_section" />

    <section class="_constructor">
      <header class="_heading">
        <ol class="_stepper">
          <li class="_step" :class="step === 1 ? '-active' : '-done'" :aria-current="step === 1 ? 'step' : undefined">
            <span class="_step-circle" aria-hidden="true">
              <svg v-if="step === 2" viewBox="0 0 16 16" width="16" height="16"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
              <template v-else>1</template>
            </span>
            <span class="_step-label">{{ $t('Build your gift') }}</span>
          </li>
          <li class="_step-line" aria-hidden="true" />
          <li class="_step" :class="{ '-active': step === 2 }" :aria-current="step === 2 ? 'step' : undefined">
            <span class="_step-circle" aria-hidden="true">2</span>
            <span class="_step-label">{{ $t('Personalize & send') }}</span>
          </li>
        </ol>

        <div class="_title-row">
          <button v-if="step === 2" type="button" class="_back" @click="step = 1">
            {{ $t('← Back to step 1') }}
          </button>
          <SfHeading
            class="_step-title sf-heading--no-underline"
            :level="1"
            :title="stepTitle"
          />
        </div>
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
          :state-options="stateOptions"
          :show-state="showUsState"
          :upgrades="upgradeOptions"
          :upgrades-amount="upgradesPrice"
          :shipping-label="shippingLabel"
          :shipping-amount="shippingAmount"
          :presets="amountPresets"
          :minimum="Number(cardProduct && cardProduct.am_open_amount_min)"
          :maximum="Number(cardProduct && cardProduct.am_open_amount_max)"
          :amount-error="amountError"
          @amount-blur="tracking.trackAmountBlur"
        />

        <div v-if="step === 2" ref="previewAnchor" class="_preview">
          <constructor-preview-panel
            :value="designId"
            :template="selectedDesign"
            :designs="designs"
            :show-designs="step === 2"
            :recipient="recipient"
            :sender="sender"
            :message="message"
            :balance="amount"
            @input="selectDesign"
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
          :delivery-time="deliveryTime"
          :recipient-copy="recipientCopy"
          :message-placeholder="messagePlaceholder"
          :ready="canContinue"
          :submitting="submitting"
          :is-card-format="isCardFormat"
          @submit="submit"
          @show-preview="showPreview"
        >
          <template #summary>
            <constructor-mini-summary
              v-if="(item || amountChoice) && step === 2"
              :recap="giftRecap"
              :amount="formattedAmount"
              :balance="recipientCopy.balance"
              @edit="step = 1"
            />
          </template>
        </constructor-fields>

        <div v-if="step === 1" ref="summaryAnchor" class="_summary">
          <constructor-summary
            v-if="item || amountChoice"
            :rows="summaryRows"
            :explanation="valueExplanation"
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
      </div>
      <section v-if="step === 1 && kitAvailable" class="_kit">
        <img v-if="kitImage" class="_kit-image" :src="kitImage" :alt="$t('Creativity Kit').toString()">
        <div class="_kit-copy">
          <h2 class="_kit-title">
            {{ $t('Want something to unwrap under the tree?') }}
          </h2>
          <p class="_kit-text">
            {{ $t('Our Creativity Kit gift box comes with crayons, a sketchpad, a storybook and a Budsie voucher — and still ships in time for Christmas (US).') }}
          </p>
          <router-link class="_kit-link" :to="localizedRoute('/gift-box/')">
            {{ $t('Shop the Creativity Kit →') }}
          </router-link>
        </div>
      </section>
      <div class="_mobile-bar">
        <div class="_bar-value">
          <span>{{ $t('Gift card value') }}</span>
          <strong>{{ formattedAmount || '—' }}</strong>
        </div>
        <SfButton v-if="step === 1" type="button" class="_bar-action" @click="next">
          {{ $t('Next') }}
        </SfButton>
        <SfButton v-else type="button" class="_bar-action" :disabled="submitting" @click="submitFromBar">
          {{ $t('Add to Cart') }}
        </SfButton>
      </div>
    </section>

    <gift-cards-how-it-works class="_section" />
    <gift-cards-reviews class="_section" />
    <gift-cards-faq class="_section" :production-weeks="productionWeeks" />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, onMounted, ref, watch } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import { htmlDecode } from '@vue-storefront/core/filters';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { emitPageRenderedEvent, ProductEvent } from 'src/modules/shared';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import { usesCardFormat } from 'src/modules/gift-card/helpers/card-text-fit';
import GiftCardsHero from 'theme/components/gift-card-constructor/GiftCardsHero.vue';
import GiftCardsHowItWorks from 'theme/components/gift-card-constructor/GiftCardsHowItWorks.vue';
import GiftCardsReviews from 'theme/components/gift-card-constructor/GiftCardsReviews.vue';
import GiftCardsFaq from 'theme/components/gift-card-constructor/GiftCardsFaq.vue';
import ConstructorPreviewPanel from 'theme/components/gift-card-constructor/ConstructorPreviewPanel.vue';
import ConstructorPreview from 'theme/components/gift-card-constructor/ConstructorPreview.vue';
import ConstructorSelection from 'theme/components/gift-card-constructor/ConstructorSelection.vue';
import ConstructorFields from 'theme/components/gift-card-constructor/ConstructorFields.vue';
import ConstructorSummary from 'theme/components/gift-card-constructor/ConstructorSummary.vue';
import ConstructorMiniSummary from 'theme/components/gift-card-constructor/ConstructorMiniSummary.vue';
import { useGiftCardBuilderTracking } from 'theme/components/gift-card-constructor/use-gift-card-builder-tracking';
import { useConstructorCopy } from 'theme/components/gift-card-constructor/use-constructor-copy';
import { loadConstructorProducts, useConstructor } from 'theme/components/gift-card-constructor/use-constructor';

const plushSkus = {
  budsie: { bundle: constructorBundleSkus.budsie, shipping: 'simpleBudsie' },
  selfie: { bundle: constructorBundleSkus.selfie, shipping: 'simpleSelfie' },
  commission: { bundle: constructorBundleSkus.commission, shipping: 'specialtyCommission' }
};

export default defineComponent({
  name: 'GiftCardConstructor',
  components: {
    SfHeading,
    SfButton,
    GiftCardsHero,
    GiftCardsHowItWorks,
    GiftCardsReviews,
    GiftCardsFaq,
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
    const fields = ref<{ onSubmit: () => Promise<void>; focusRecipient: () => void } | null>(null);
    const tracking = useGiftCardBuilderTracking();
    const showPreview = () => previewAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const submitFromBar = () => fields.value?.onSubmit();
    const selection = computed({
      get: () => ({
        plush: state.plush.value,
        quantity: state.quantity.value,
        country: state.country.value,
        usState: state.usState.value,
        upgradesEnabled: state.upgradesEnabled.value,
        amountChoice: state.amountChoice.value,
        customAmount: state.customAmount.value
      }),
      set: value => {
        tracking.trackSelectionChange(selection.value, value);
        state.plush.value = value.plush;
        state.quantity.value = value.quantity;
        state.country.value = value.country;
        state.usState.value = value.usState;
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
        tracking.trackPersonalizationChange(personalization.value, value);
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
    const next = () => {
      tracking.trackStart();
      if (state.canContinue.value) {
        tracking.trackPersonalize(selection.value);
        state.step.value = 2;
        nextTick(() => fields.value?.focusRecipient());
      } else if (state.amountChoice.value === 'other' && state.amountError.value) selectionControl.value?.scrollToAmount();
      else summaryAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    const selectDesign = (id: number) => {
      if (id === state.designId.value) return;
      tracking.trackDesignChange(state.designs.value.find(design => design.id === id)?.title, id);
      state.designId.value = id;
    };
    onMounted(() => {
      emitPageRenderedEvent();
      if (state.cardProduct.value) {
        EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, state.cardProduct.value);
        return;
      }
      const stop = watch(state.cardProduct, product => {
        if (!product) return;
        stop();
        EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, product);
      });
    });
    const isCardFormat = computed(() => usesCardFormat(state.selectedDesign.value?.cardFormat));
    return { ...state, ...useConstructorCopy(state), isCardFormat, localizedRoute, selection, personalization, tracking, selectDesign, previewAnchor, summaryAnchor, selectionControl, fields, next, showPreview, submitFromBar };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import '../components/gift-card-constructor/form';

$summary-width: 22.5rem;
$step-circle-size: 2.25rem;
$step-circle-mobile-size: 1.75rem;
$step-line-width: 3.75rem;
$step-todo-background: #e2e5ec;
$back-column-width: 7.5rem;
$kit-image-size: 8.25rem;
$kit-image-mobile-size: 5.25rem;
$kit-background: #fff6e4;
$kit-border: #f1dfbd;
$mobile-bar-height: 5rem;

.gift-card-constructor {
  --gift-card-green: #10743c;
  --gift-card-underline: #8f967f;

  @include constructor-form;

  ._mobile-bar {
    display: none;
  }

  ._constructor {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    box-sizing: content-box;
    max-width: $constructor-max-width;
    margin: auto;
    padding: 3rem var(--spacer-base) 5rem;
    color: $constructor-text;
  }

  ._heading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2rem;
  }

  ._stepper {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ._step {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    color: $constructor-muted;
    font-size: 0.9375rem;
    line-height: 1.35;

    &.-active,
    &.-done {
      color: $constructor-text;
      font-weight: var(--font-bold);
    }
  }

  ._step-circle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: $step-circle-size;
    height: $step-circle-size;
    border-radius: 50%;
    background: $step-todo-background;
    color: $constructor-muted;
    font-size: 1rem;
    font-weight: var(--font-bold);

  }

  ._step.-active ._step-circle,
  ._step.-done ._step-circle {
    background: var(--gift-card-green);
    color: var(--c-white);
  }

  ._step-line {
    width: $step-line-width;
    height: 2px;
    background: $constructor-border;
  }

  ._title-row {
    display: grid;
    grid-template-columns: $back-column-width minmax(0, 1fr) $back-column-width;
    align-items: center;
    width: 100%;
  }

  ._back {
    grid-column: 1;
    justify-self: start;
    padding: 0;
    border: 0;
    background: none;
    color: $constructor-navy;
    font: inherit;
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
    white-space: nowrap;
    cursor: pointer;
  }

  ._step-title {
    --heading-title-font-size: 2.625rem;
    --heading-title-font-weight: var(--font-bold);
    --heading-title-color: #{$constructor-text};
    --heading-title-margin: 0;

    grid-column: 2;
    line-height: 1.2;
    text-align: center;
  }

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, $summary-width);
    grid-template-areas: 'step1 summary';
    gap: 2.5rem;
    align-items: start;

    &.-step2 {
      grid-template-areas: 'preview fields';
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
    margin: 0;
    color: var(--c-danger);
    text-align: center;
  }

  ._kit {
    display: flex;
    align-items: center;
    gap: var(--spacer-lg);
    padding: 1.25rem var(--spacer-lg);
    border: 1px solid $kit-border;
    border-radius: 12px;
    background: $kit-background;
  }

  ._kit-image {
    flex: none;
    width: $kit-image-size;
    height: $kit-image-size;
    object-fit: contain;
    border-radius: $constructor-image-radius;
    background: var(--c-white);
  }

  ._kit-copy {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  ._kit-title {
    margin: 0;
    color: $constructor-text;
    font-size: 1.1875rem;
    font-weight: var(--font-bold);
  }

  ._kit-text {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.9375rem;
  }

  ._kit-link {
    color: var(--gift-card-green);
    font-weight: var(--font-bold);
  }

  @include for-mobile {
    // The fixed bar's clearance follows all page content, so sections keep their own spacing.
    padding-bottom: $mobile-bar-height;

    ._constructor {
      gap: var(--spacer-lg);
      padding: var(--spacer-lg) var(--spacer-base);
    }

    ._heading {
      align-items: stretch;
      gap: var(--spacer-lg);
    }

    ._stepper {
      justify-content: center;
      gap: 0.625rem;
    }

    ._step {
      gap: 0.625rem;
      font-size: 0.875rem;
    }

    ._step-label {
      max-width: 5.25rem;
    }

    ._step-circle {
      flex: none;
      width: $step-circle-mobile-size;
      height: $step-circle-mobile-size;
      font-size: 0.875rem;
    }

    ._step-line {
      width: 1.875rem;
    }

    ._title-row {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--spacer-xs);
    }

    ._back {
      font-size: 0.875rem;
    }

    ._step-title {
      --heading-title-font-size: 1.875rem;

      align-self: stretch;
    }

    &.-step2 ._step-title {
      text-align: left;
    }

    ._layout {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'step1' 'summary';
      gap: var(--spacer-lg);

      &.-step2 {
        grid-template-areas: 'preview' 'fields';
      }
    }

    ._kit {
      gap: 0.875rem;
      padding: 0.875rem;
    }

    ._kit-image {
      width: $kit-image-mobile-size;
      height: $kit-image-mobile-size;
    }

    ._kit-title {
      font-size: 1rem;
    }

    ._kit-text {
      font-size: 0.8125rem;
    }

    ._kit-link {
      font-size: 0.875rem;
    }

    ._mobile-bar {
      position: fixed;
      z-index: 20;
      bottom: 0;
      left: 0;
      right: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--spacer-base);
      padding: var(--spacer-sm) var(--spacer-base);
      border-top: 1px solid $constructor-border;
      background: var(--c-white);
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
    }

    ._bar-value {
      display: flex;
      flex-direction: column;
      color: $constructor-muted;
      font-size: 0.875rem;

      strong {
        color: var(--gift-card-green);
        font-size: 1.375rem;
        font-weight: var(--font-bold);
        line-height: 1.2;
      }
    }

    ._bar-action {
      @include constructor-action;

      min-width: 10.5rem;
    }
  }
}
</style>
