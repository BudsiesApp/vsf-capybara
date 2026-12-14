<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div class="gift">
    <GiftStory :total="total" :form-quantity="form.quantity" />
    <div class="wrap">
      <section id="personalize">
        <h2>{{ $t('Personalize your gift') }}</h2>
        <p class="subtitle">{{ form.delivery === 'christmas' ? $t('Add a little note for your artist to discover on Christmas morning!') : $t('Add a little note for your artist to discover!') }}</p>
        <ValidationObserver ref="observer" slim>
          <form ref="element" novalidate @submit.prevent="submit">
            <div class="fields">
              <div class="row">
                <strong>{{ $t('How many little artists?') }}</strong>
                <ACustomProductQuantity v-model="form.quantity" :max="5" />
              </div>
              <p>{{ $t('Each child gets to design a Budsie. You can surprise up to five kids in the same family!') }}</p>
              <div class="pair">
                <ValidationProvider v-for="n in form.quantity" :key="n" v-slot="{ errors }" slim rules="required|giftLength:100" :name="childLabels[n-1]">
                  <label>{{ form.quantity === 1 ? $t('Child’s first name') : childLabels[n-1] }} *
                    <input v-model="form.children[n-1]" required :aria-invalid="!!errors.length" autocomplete="off">
                    <span v-if="errors.length" role="alert">{{ errors[0] }}</span>
                  </label>
                </ValidationProvider>
                <label>{{ $t('Shipping country') }} *
                  <select v-model="form.destination" required>
                    <option v-for="(label, code) in countries" :key="code" :value="code">{{ label }}</option>
                  </select>
                </label>
              </div>
              <p>{{ form.destination === 'us' ? $t('A parent or guardian will enter the shipping address later.') : $t('Their grown-up enters the address later. Additional import fees or VAT may apply outside the US.') }}</p>
              <h3>{{ $t('Who should get the link?') }}</h3>
              <p>{{ $t('We’ll email the link to a parent or guardian who can open the gift with the kids and approve each design.') }}</p>
              <div class="pair">
                <ValidationProvider v-for="(label, field) in contacts" :key="field" v-slot="{ errors }" slim :name="label" :rules="field === 'email' ? 'required|email|giftLength:100' : 'required|giftLength:100'">
                  <label :class="{ wide: field === 'sender' }">{{ label }} *
                    <input v-model="form[field]" required :type="field === 'email' ? 'email' : 'text'" :aria-invalid="!!errors.length">
                    <span v-if="errors.length" role="alert">{{ errors[0] }}</span>
                  </label>
                </ValidationProvider>
              </div>
              <ValidationProvider v-slot="{ errors }" slim rules="giftLength:240" :name="$t('Personal message')">
                <label>{{ $t('Add a personal message (optional)') }}
                  <textarea v-model="form.message" rows="3" :aria-invalid="!!errors.length" />
                  <span v-if="errors.length" role="alert">{{ errors[0] }}</span>
                </label>
              </ValidationProvider>
              <p>{{ names && form.sender ? $t('We’ll add “{names},” at the top and “— {sender}” at the bottom.', { names, sender: form.sender }) : $t('We’ll add the child’s name at the top and yours at the bottom.') }}</p>
              <p class="count">{{ messageLength }} / 240</p>
              <h3>{{ $t('When should we email the link?') }}</h3>
              <label class="radio"><input v-model="form.delivery" type="radio" name="delivery" value="now" :aria-invalid="expired" @change="expired = false">{{ $t('Right after checkout') }}</label>
              <label v-if="christmas" class="radio"><input v-model="form.delivery" type="radio" name="delivery" value="christmas">{{ $t('Christmas morning (Dec 25)') }}</label>
              <label class="radio"><input v-model="form.delivery" type="radio" name="delivery" value="date" @change="expired = false">{{ $t('Pick another date') }}</label>
              <span v-if="expired" role="alert">{{ $t('Christmas delivery is no longer available. Please choose another delivery option.') }}</span>
              <div v-if="form.delivery !== 'now'" class="schedule">
                <ValidationProvider v-if="form.delivery === 'date'" v-slot="{ errors }" slim rules="required" :name="$t('Email date')">
                  <label>{{ $t('Email date') }} *
                    <input v-model="form.date" type="date" :min="today" required :aria-invalid="!!errors.length || dateError">
                    <span v-if="errors.length || dateError" role="alert">{{ $t('Choose a valid date from today onward.') }}</span>
                  </label>
                </ValidationProvider>
                <label>{{ form.recipient ? $t('{recipient}’s time zone', { recipient: form.recipient }) : $t('Recipient’s time zone') }}
                  <input v-model="form.zone" list="gift-zones" required :aria-invalid="zoneError" :placeholder="$t('Select a time zone').toString()" @focus="selectZone">
                  <datalist id="gift-zones"><option v-for="zone in zones" :key="zone" :value="zone" /></datalist>
                  <span v-if="zoneError" role="alert">{{ $t('Select a time zone') }}</span>
                </label>
                <p>{{ form.recipient ? $t('Choose the time zone where {recipient} lives.', { recipient: form.recipient }) : $t('Choose the time zone where the family lives.') }}</p>
              </div>
              <div class="row form-total">{{ $t('Gift total') }} <strong>{{ total }}</strong></div>
            </div>
            <aside>
              <GiftPreview :form="form" :names="names" />
              <div class="summary">
                <div class="item">
                  <img src="/assets/design-a-budsie-gift/thumbnail.png" alt="">
                  <div>
                    <strong>{{ form.quantity === 1 ? $t('1 Budsie') : $t('{count} Budsies', { count: form.quantity }) }} {{ names ? $t('for {names}', { names }) : '' }}</strong>
                    <p>{{ $t('Ships to {country}', { country: countries[form.destination] }) }}</p>
                  </div>
                </div>
                <div class="row"><strong>{{ $t('Gift total') }}</strong><b aria-live="polite">{{ total }}</b></div>
                <p>{{ form.destination === 'us' ? $t('You’ve got it all covered! Shipping and applicable sales taxes are included.') : $t('Shipping and applicable sales taxes included. Import fees or VAT may apply.') }}</p>
                <p><strong>{{ form.quantity === 1 ? $t('Your gift arrives by email. We’ll make and ship the plushie after a grown-up approves the design.') : $t('Your gift arrives by email. We’ll make and ship the plushies after a grown-up approves the designs.') }}</strong></p>
                <span v-if="stock.isLoaded && unavailable" role="alert">{{ $t('Selected variant is out of stock') }}</span>
                <button type="submit" :disabled="disabled">{{ $t('Add to Cart') }}</button>
                <p class="instructions">{{ instructions }}</p>
              </div>
            </aside>
            <div class="sticky">
              <div>{{ $t('Gift total') }}<b>{{ total }}</b></div>
              <button type="submit" :disabled="disabled">{{ $t('Add to Cart') }}</button>
            </div>
          </form>
        </ValidationObserver>
      </section>
      <section class="reviews">
        <h2>{{ $t('Families love their Budsies') }}</h2>
        <a href="/reviews/">{{ $t('Read all reviews') }} →</a>
        <ProductReviews :item="reviews" />
      </section>
      <GiftQuestions />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, PropType } from 'vue';
import { extend, ValidationObserver, ValidationProvider } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import { useI18n } from '@vue-storefront/core/application-services';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { formatGiftCardDay } from 'src/modules/gift-card/helpers/gift-card-details';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import ProductReviews from 'theme/components/storyblok/ProductReviews.vue';
import { ProductReviewsWidget } from 'theme/components/storyblok/interfaces/product-reviews-widget.enum';
import GiftStory from './design-a-budsie-gift/GiftStory.vue';
import GiftPreview from './design-a-budsie-gift/GiftPreview.vue';
import GiftQuestions from './design-a-budsie-gift/GiftQuestions.vue';
import { GiftStock, useGift } from './design-a-budsie-gift/use-gift';

export default defineComponent({
  name: 'DesignABudsieGift',
  components: { GiftStory, GiftPreview, GiftQuestions, ACustomProductQuantity, ProductReviews, ValidationObserver, ValidationProvider },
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
      selectZone: (event: FocusEvent) => (event.target as HTMLInputElement).select(),
      reviews: { widget: ProductReviewsWidget.PRODUCT_REVIEWS, product_id: '11' },
      messageLength: computed(() => Array.from(form.message).length),
      instructions: computed(() => {
        const recipient = form.recipient || i18n.t('the parent or guardian').toString();
        if (form.delivery === 'now') return i18n.t('Right after checkout, we’ll email {recipient} the gift link.', { recipient });
        if (form.delivery === 'christmas' && !form.recipient) return i18n.t('We’ll email the gift link on December 25.');
        const date = form.delivery === 'christmas' ? i18n.t('Dec 25') : gift.validDate.value && formatGiftCardDay(gift.validDate.value);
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
    contacts () {
      return { recipient: this.$t('Parent or guardian’s name'), email: this.$t('Parent or guardian’s email'), sender: this.$t('Your name') };
    }
  }
});
</script>

<style scoped lang="scss" src="./design-a-budsie-gift/gift.scss"></style>
