<template>
  <div class="gift">
    <GiftStory>
      <section id="personalize" class="wrap" tabindex="-1">
        <SfHeading
          class="title sf-heading--no-underline"
          :level="2"
          :title="$t('Personalize your gift').toString()"
        />
        <p class="subtitle">
          {{
            form.delivery === 'christmas'
              ? $t('Add a little note for your artist to discover on Christmas morning!')
              : $t('Add a little note for your artist to discover!')
          }}
        </p>
        <ValidationObserver ref="observer" slim>
          <form ref="element" novalidate @submit.prevent="submit">
            <div class="fields">
              <div class="row">
                <strong>{{ $t('How many little artists?') }}</strong>
                <ACustomProductQuantity v-model="form.quantity" :max="5" />
              </div>
              <p>
                <strong>
                  {{ total }} {{ form.quantity === 1 ? $t('per Budsie') : $t('Gift total') }}
                </strong>
              </p>
              <p class="_help">
                {{ $t('Each gift includes the Budsies Character Creator and a handmade 16″ Budsie. You can surprise up to five kids in the same family!') }}
              </p>
              <div class="pair">
                <ValidationProvider
                  v-for="n in form.quantity"
                  :key="n"
                  v-slot="{ errors }"
                  slim
                  rules="required|giftLength:100"
                  :name="childLabels[n - 1]"
                >
                  <div>
                    <label :for="`gift-child-${n}`" class="_field-label">
                      {{ form.quantity === 1 ? $t('Child’s first name') : childLabels[n - 1] }} *
                    </label>
                    <SfInput
                      v-model="form.children[n - 1]"
                      :name="`gift-child-${n}`"
                      :required="true"
                      :valid="!errors.length"
                      :error-message="errors[0]"
                      autocomplete="off"
                    />
                  </div>
                </ValidationProvider>
                <div>
                  <label id="gift-country-label" class="_field-label">
                    {{ $t('Shipping country') }} *
                  </label>
                  <MMultiselect
                    v-model="form.destination"
                    class="select"
                    id-field="code"
                    label-field="name"
                    labelled-by="gift-country-label"
                    autocomplete=""
                    :options="countryOptions"
                    :preserve-order="true"
                  />
                </div>
              </div>
              <p class="_help">
                {{ $t('A parent or guardian will enter the shipping address later.') }}
                <strong v-if="form.destination !== 'us'">
                  {{ $t('For deliveries outside the US, import fees or VAT may apply.') }}
                </strong>
              </p>
              <SfHeading
                class="_question sf-heading--left sf-heading--no-underline"
                :level="3"
                :title="$t('Who should get the link?').toString()"
              />
              <p class="_help">
                {{ $t('We’ll email the link to a parent or guardian who can open the gift with the kids and approve each design.') }}
              </p>
              <div class="pair">
                <ValidationProvider
                  v-for="(label, field) in contacts"
                  :key="field"
                  v-slot="{ errors }"
                  slim
                  :name="label"
                  :rules="
                    field === 'email' ? 'required|email|giftLength:100' : 'required|giftLength:100'
                  "
                >
                  <div :class="{ wide: field === 'sender' }">
                    <label :for="`gift-${field}`" class="_field-label">{{ label }} *</label>
                    <SfInput
                      v-model="form[field]"
                      :name="`gift-${field}`"
                      :type="field === 'email' ? 'email' : 'text'"
                      :required="true"
                      :valid="!errors.length"
                      :error-message="errors[0]"
                    />
                  </div>
                </ValidationProvider>
              </div>
              <ValidationProvider
                v-slot="{ errors }"
                slim
                rules="giftLength:240"
                :name="$t('Personal message')"
              >
                <div class="message-field">
                  <label for="gift-message" class="_field-label">
                    {{ $t('Add a personal message (optional)') }}
                  </label>
                  <textarea
                    id="gift-message"
                    v-model="form.message"
                    rows="3"
                    :aria-invalid="!!errors.length"
                  />
                  <div class="message-status">
                    <span v-if="errors.length" role="alert">{{ errors[0] }}</span>
                    <span class="count">{{ messageLength }} / 240</span>
                  </div>
                </div>
              </ValidationProvider>
              <p class="_help">
                {{
                  names && form.sender
                    ? $t('We’ll add “{names},” at the top and “— {sender}” at the bottom.', {
                      names,
                      sender: form.sender
                    })
                    : $t('We’ll add the child’s name at the top and yours at the bottom.')
                }}
              </p>
              <SfHeading
                id="gift-delivery-label"
                class="_question sf-heading--left sf-heading--no-underline"
                :level="3"
                :title="$t('When should we email the link?').toString()"
              />
              <div class="options" role="radiogroup" aria-labelledby="gift-delivery-label">
                <SfRadio
                  v-if="christmas"
                  :selected="form.delivery"
                  class="radio"
                  name="delivery"
                  value="christmas"
                  :label="$t('Christmas morning (Dec 25)').toString()"
                  @input="form.delivery = $event"
                />
                <SfRadio
                  :selected="form.delivery"
                  class="radio"
                  name="delivery"
                  value="date"
                  :label="$t('Pick another date').toString()"
                  @input="form.delivery = $event"
                />
              </div>
              <div class="schedule">
                <ValidationProvider
                  v-if="form.delivery === 'date'"
                  v-slot="{ errors }"
                  slim
                  rules="required"
                  :name="$t('Email date')"
                >
                  <label>
                    <span class="_field-label">{{ $t('Email date') }} *</span>
                    <input
                      v-model="form.date"
                      type="date"
                      :min="minimumDate"
                      required
                      :aria-invalid="!!errors.length || dateError"
                    >
                    <span class="error-slot">
                      <span v-if="errors.length || dateError" role="alert">
                        {{
                          $t('Choose {date} or a later date.', {
                            date: formatGiftCardDay(minimumDate)
                          })
                        }}
                      </span>
                    </span>
                  </label>
                </ValidationProvider>
                <label id="gift-zone-label" class="_field-label">
                  {{
                    form.recipient
                      ? $t('{recipient}’s time zone', { recipient: form.recipient })
                      : $t('Recipient’s time zone')
                  }}
                </label>
                <!-- Free text keeps names the browser does not list, such as Asia/Kolkata, selectable. -->
                <MMultiselect
                  v-model="form.zone"
                  class="select"
                  labelled-by="gift-zone-label"
                  autocomplete=""
                  :options="zones"
                  :preserve-order="true"
                  :allow-free-text="true"
                  :placeholder="$t('Select a time zone').toString()"
                  :valid="!zoneError"
                  :error-message="$t('Select a time zone').toString()"
                  error-message-id="gift-zone-error"
                />
                <p class="_help">
                  {{
                    form.recipient
                      ? $t('Choose the time zone where {recipient} lives.', {
                        recipient: form.recipient
                      })
                      : $t('Choose the time zone where the family lives.')
                  }}
                </p>
              </div>
            </div>
            <aside>
              <GiftPreview :form="form" :names="names" />
              <div class="summary">
                <div class="item">
                  <BaseImage
                    class="thumbnail"
                    src="/assets/design-a-budsie-gift/thumbnail.png"
                    :aspect-ratio="1"
                    alt=""
                  />
                  <div>
                    <strong>
                      {{
                        form.quantity === 1
                          ? $t('1 Design-a-Budsie Gift')
                          : $t('{count} Design-a-Budsie Gifts', { count: form.quantity })
                      }}
                      {{ names ? $t('for {names}', { names }) : '' }}
                    </strong>
                    <p>
                      {{
                        form.quantity === 1
                          ? $t('Includes a handmade 16″ Budsie')
                          : $t('Each gift includes a handmade 16″ Budsie')
                      }}
                    </p>
                    <p>{{ $t('Ships to {country}', { country: countries[form.destination] }) }}</p>
                  </div>
                </div>
                <div class="row">
                  <strong>{{ $t('Gift total') }}</strong>
                  <b aria-live="polite">{{ total }}</b>
                </div>
                <p>
                  {{
                    form.destination === 'us'
                      ? $t('You’ve got it all covered! Shipping and applicable sales taxes are included.')
                      : $t('Shipping and applicable sales taxes included. Import fees or VAT may apply.')
                  }}
                </p>
                <p>
                  <strong>
                    {{
                      form.quantity === 1
                        ? $t('Your gift arrives by email. We’ll make and ship the plushie after a grown-up approves the design.')
                        : $t('Your gift arrives by email. We’ll make and ship the plushies after a grown-up approves the designs.')
                    }}
                  </strong>
                </p>
                <span v-if="stock.isLoaded && unavailable" role="alert">
                  {{ $t('Selected variant is out of stock') }}
                </span>
                <SfButton type="submit" class="submit sf-button--full-width" :disabled="disabled">
                  {{ $t('Add to Cart') }}
                </SfButton>
                <p class="instructions">
                  {{ instructions }}
                </p>
              </div>
            </aside>
            <div class="sticky">
              <div>
                {{ $t('Gift total') }}
                <b>{{ total }}</b>
              </div>
              <SfButton type="submit" class="submit" :disabled="disabled">
                {{ $t('Add to Cart') }}
              </SfButton>
            </div>
          </form>
        </ValidationObserver>
      </section>
    </GiftStory>
    <div class="wrap">
      <section class="reviews">
        <SfHeading
          class="sf-heading--left sf-heading--no-underline"
          :level="2"
          :title="$t('Families love their Budsies').toString()"
        />
        <a href="/reviews/">{{ $t('Read all reviews') }} →</a>
        <ProductReviews :item="reviews" />
      </section>
      <GiftQuestions />
      <a class="back-to-form" href="#personalize">{{ $t('Personalize your gift') }} ↑</a>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, PropType } from 'vue';
import { extend, ValidationObserver, ValidationProvider } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import { SfButton, SfHeading, SfInput, SfRadio } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { BaseImage } from 'src/modules/budsies';
import { formatGiftCardDay } from 'src/modules/gift-card/helpers/gift-card-details';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import MMultiselect from 'theme/components/molecules/m-multiselect.vue';
import ProductReviews from 'theme/components/storyblok/ProductReviews.vue';
import { ProductReviewsWidget } from 'theme/components/storyblok/interfaces/product-reviews-widget.enum';
import GiftStory from './design-a-budsie-gift/GiftStory.vue';
import GiftPreview from './design-a-budsie-gift/GiftPreview.vue';
import GiftQuestions from './design-a-budsie-gift/GiftQuestions.vue';
import { GiftStock, useGift } from './design-a-budsie-gift/use-gift';

export default defineComponent({
  name: 'DesignABudsieGift',
  components: {
    ACustomProductQuantity,
    BaseImage,
    GiftPreview,
    GiftQuestions,
    GiftStory,
    MMultiselect,
    ProductReviews,
    SfButton,
    SfHeading,
    SfInput,
    SfRadio,
    ValidationObserver,
    ValidationProvider
  },
  props: {
    product: { type: Object as PropType<Product>, required: true },
    stock: { type: Object as PropType<GiftStock>, required: true }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    extend('required', { ...required, message: i18n.t('This field is required').toString() });
    extend('email', { ...email, message: i18n.t('Please enter a valid email address').toString() });
    extend('giftLength', {
      params: ['limit'],
      validate: (value: string, { limit }: Record<string, string>) => Array.from(value).length <= Number(limit),
      message: (_, { limit }) => i18n.t('Please enter no more than {limit} characters.', { limit }).toString()
    });
    const gift = useGift(props);
    const { form } = gift;
    onMounted(() => emit('ready'));
    return {
      ...gift,
      formatGiftCardDay,
      reviews: { widget: ProductReviewsWidget.PRODUCT_REVIEWS, product_id: '11' },
      messageLength: computed(() => Array.from(form.message).length),
      instructions: computed(() => {
        const recipient = form.recipient || i18n.t('the parent or guardian').toString();
        if (form.delivery === 'christmas' && !form.recipient) {
          return i18n.t('We’ll email the gift link on December 25.');
        }
        const date = form.delivery === 'christmas'
          ? i18n.t('Dec 25')
          : gift.validDate.value && formatGiftCardDay(gift.validDate.value);
        return date ? i18n.t('{date}: We’ll email {recipient} the gift link.', { date, recipient }) : '';
      })
    };
  },
  computed: {
    childLabels () {
      return [this.$t('First child’s name'), this.$t('Second child’s name'), this.$t('Third child’s name'), this.$t('Fourth child’s name'), this.$t('Fifth child’s name')];
    },
    countries () {
      return { us: this.$t('United States'), gb: this.$t('United Kingdom'), au: this.$t('Australia'), other: this.$t('Other International') };
    },
    countryOptions () {
      return Object.entries(this.countries).map(([code, name]) => ({ code, name }));
    },
    contacts () {
      return { recipient: this.$t('Parent or guardian’s name'), email: this.$t('Parent or guardian’s email'), sender: this.$t('Your name') };
    }
  }
});
</script>

<style scoped lang="scss" src="./design-a-budsie-gift/gift.scss"></style>
