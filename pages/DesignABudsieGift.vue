<template>
  <div class="gift">
    <header class="gift-header">
      <div class="wrap">
        <SfHeading
          class="title sf-heading--no-underline"
          :level="1"
          :title="$t('Personalize Your Design-a-Budsie Gift').toString()"
        />
        <p class="intro">
          {{ $t('Tell us who it’s for, add a personal note, and choose when the surprise arrives.') }}
        </p>
        <p class="subtitle">
          {{
            form.delivery === 'christmas'
              ? $t('Add a little note for your artist to discover on Christmas morning!')
              : $t('Add a little note for your artist to discover!')
          }}
        </p>
        <p class="story-link">
          <a :href="localizedRoute('/design-a-budsie-gift/#how-it-works')" target="_blank" rel="noopener" :aria-label="$t('See how it works (opens in a new tab)').toString()">{{ $t('See how it works') }} <span aria-hidden="true">↗</span></a>
        </p>
      </div>
    </header>
    <section id="personalize" class="wrap">
      <ValidationObserver ref="observer" slim>
        <form ref="element" novalidate @submit.prevent="submit">
          <div class="fields">
            <div class="row">
              <strong>{{ $t('How many little artists?') }}</strong>
              <ACustomProductQuantity v-model="form.quantity" :max="5" />
            </div>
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
                    ? $t('Choose the time zone where {recipient} lives. We’ll email the invitation at 7:00 AM there.', {
                      recipient: form.recipient
                    })
                    : $t('Choose the time zone where the family lives. We’ll email the invitation at 7:00 AM there.')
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
              <div class="row unit-price">
                <span v-if="form.quantity === 1">{{ $t('Handmade Budsie') }}</span>
                <span v-else>{{ $t('Handmade Budsies') }} ({{ form.quantity }} × {{ basePrice }})</span>
                <span>{{ prices.budsies }}</span>
              </div>
              <div class="row">
                <span>{{ $t('Digital invitation and Character Creator') }}</span><span>{{ $t('Included') }}</span>
              </div>
              <div class="row shipping-price">
                <span>{{ $t('Budsie shipping') }}</span><span>{{ prices.shipping }}</span>
              </div>
              <div class="row coverage-price">
                <span>{{ form.destination === 'other' ? $t('Rounding') : $t('Tax coverage and rounding') }}</span>
                <span>{{ prices.coverage }}</span>
              </div>
              <div class="row">
                <strong>{{ $t('Gift total') }}</strong>
                <b aria-live="polite">{{ prices.total }}</b>
              </div>
              <p v-if="form.destination !== 'other'">
                {{ $t('Your gift covers shipping and applicable sales tax on the finished Budsie. We calculate the tax when the family enters their address. Your total stays the same.') }}
              </p>
              <p v-if="form.destination !== 'us'">
                {{ $t('Import fees or VAT may apply.') }}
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
              <b>{{ prices.total }}</b>
            </div>
            <SfButton type="submit" class="submit" :disabled="disabled">
              {{ $t('Add to Cart') }}
            </SfButton>
          </div>
        </form>
      </ValidationObserver>
    </section>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, PropType } from 'vue';
import { extend, ValidationObserver, ValidationProvider } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import { SfButton, SfHeading, SfInput, SfRadio } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { BaseImage } from 'src/modules/budsies';
import { formatGiftCardDay } from 'src/modules/gift-card/helpers/gift-card-details';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import MMultiselect from 'theme/components/molecules/m-multiselect.vue';
import GiftPreview from './design-a-budsie-gift/GiftPreview.vue';
import { GiftStock, useGift } from './design-a-budsie-gift/use-gift';
import { destinations } from './design-a-budsie-gift/use-gift-price';

export default defineComponent({
  name: 'DesignABudsieGift',
  components: {
    ACustomProductQuantity,
    BaseImage,
    GiftPreview,
    MMultiselect,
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
      localizedRoute,
      formatGiftCardDay,
      messageLength: computed(() => Array.from(form.message).length),
      instructions: computed(() => {
        const recipient = form.recipient || i18n.t('the parent or guardian').toString();
        if (form.delivery === 'christmas' && !form.recipient) {
          return i18n.t('We’ll email the gift link on December 25 at 7:00 AM in the recipient’s time zone.');
        }
        const date = form.delivery === 'christmas'
          ? i18n.t('Dec 25')
          : gift.validDate.value && formatGiftCardDay(gift.validDate.value);
        return date ? i18n.t('{date}: We’ll email {recipient} the gift link at 7:00 AM in their time zone.', { date, recipient }) : '';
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
      return destinations.map(code => ({ code, name: this.countries[code] }));
    },
    contacts () {
      return { recipient: this.$t('Parent or guardian’s name'), email: this.$t('Parent or guardian’s email'), sender: this.$t('Your name') };
    }
  }
});
</script>

<style scoped lang="scss">
@import './design-a-budsie-gift/gift';
</style>
