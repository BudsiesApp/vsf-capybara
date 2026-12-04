<template>
  <main class="gift-a-budsie">
    <m-block-story story-slug="gift_a_budsie_page_top" @story-rendered="onStoryRendered" />
    <section class="_constructor">
      <header class="_heading">
        <p>{{ $t('A gift made just for them') }}</p>
        <h1>{{ $t('Build Your Gift') }}</h1>
        <p>{{ $t('Choose their gift, then make it personal.') }}</p>
        <p>{{ $t('Step') }} {{ step }} {{ $t('of') }} 2</p>
      </header>
      <p v-if="!ready" class="_error" role="alert">{{ $t('Gift options could not be loaded. Please try again later.') }}</p>
      <div class="_layout" :class="{ '-step2': step === 2 }">
        <h2 v-show="step === 2" class="_title">{{ $t('Make it personal') }}</h2>
        <div v-show="step === 1" class="_step1">
          <h2>{{ $t('Choose their gift') }}</h2>
          <fieldset class="_plushes">
            <legend>{{ $t('Choose a plush') }}</legend>
            <label v-for="option in plushOptions" :key="option.id" class="_choice" :class="{ '-selected': plush === option.id }">
              <input v-model="plush" type="radio" name="plush" :value="option.id">
              <img v-if="itemFor(option.id) && itemFor(option.id).product.image" class="_plush-image" :src="plushThumbnail(itemFor(option.id).product.image)" :alt="option.name">
              <span class="_plush-copy">
                <strong>{{ option.name }}</strong>
                <span>{{ option.id === 'budsie' ? $t('from a drawing') : $t('from a photo') }}</span>
                <span v-if="itemFor(option.id)">
                  <del v-if="itemFor(option.id).price.special !== null">{{ format(itemFor(option.id).price.regular) }}</del>
                  {{ format(finalPrice(itemFor(option.id).price)) }}
                </span>
              </span>
            </label>
          </fieldset>
          <label class="_label" for="constructor-quantity">{{ $t('How many plushies?') }}</label>
          <div class="_quantity">
            <button type="button" :aria-label="$t('One fewer').toString()" :disabled="quantity <= 1" @click="quantity--">−</button>
            <select id="constructor-quantity" v-model.number="quantity">
              <option v-for="number in 5" :key="number" :value="number">{{ number }}</option>
            </select>
            <button type="button" :aria-label="$t('One more').toString()" :disabled="quantity >= 5" @click="quantity++">+</button>
            </div>
            <label class="_label" for="constructor-country">{{ $t('Where will they ship?') }}</label>
            <select id="constructor-country" v-model="country">
              <option v-for="option in countryOptions" :key="option.code" :value="option.code">{{ $t(option.name) }}</option>
            </select>
            <label class="_upgrade-switch" for="constructor-upgrades">
              <input id="constructor-upgrades" v-model="upgradesEnabled" type="checkbox">
              <span class="_upgrade-switch-title">{{ $t('Add both upgrades') }}</span>
              <span class="_upgrade-switch-price">+ {{ formatCents(upgradesPrice) }}<template v-if="quantity > 1"> {{ $t('each') }}</template></span>
            </label>
            <div v-if="item" class="_upgrades">
              <article v-for="upgrade in item.upgrades" :key="upgrade.option.sku" class="_upgrade">
                <img v-if="upgrade.option.thumbnailUrl" :src="upgradeThumbnail(upgrade.option.thumbnailUrl)" :alt="upgrade.option.name">
                <div><strong>{{ upgrade.option.name }}</strong><p>{{ descriptionText(upgrade.option.description) }}</p></div>
                <span>{{ format(finalPrice(upgrade.price)) }}</span>
              </article>
            </div>
        </div>
        <div v-show="step === 2" class="_preview">
          <div class="_preview-label"><strong>{{ $t('Card preview') }}</strong><span>{{ $t('What they\'ll see in their email') }}</span></div>
          <constructor-preview v-if="selectedDesign && amount !== undefined" :template="selectedDesign" :recipient="recipient" :sender="sender" :message="message" :coverage="coverage" :balance="amount" />
          <fieldset class="_designs">
            <legend>{{ $t('Choose a card design') }}</legend>
            <label v-for="design in designs" :key="design.id" class="_design" :class="{ '-selected': designId === design.id }">
              <input v-model="designId" type="radio" name="design" :value="design.id">
              <span><img :src="designThumbnail(design.image)" :alt="design.title">{{ design.title }}</span>
            </label>
          </fieldset>
        </div>
        <validation-observer v-show="step === 2" v-slot="{ passes }" tag="div" class="_fields">
          <validation-provider v-slot="{ errors }" rules="gift_card_required" :name="$t('Recipient name')" tag="div">
            <label class="_label" for="constructor-recipient">{{ $t('Recipient name') }} <span class="_required" aria-hidden="true">*</span></label>
            <input id="constructor-recipient" v-model.trim="recipient" :aria-invalid="!!errors.length" type="text">
            <span class="_error">{{ errors[0] ? $t(errors[0]) : '' }}</span>
          </validation-provider>
          <validation-provider v-slot="{ errors }" rules="gift_card_required|gift_card_email" :name="$t('Recipient email')" tag="div">
            <label class="_label" for="constructor-email">{{ $t('Recipient email') }} <span class="_required" aria-hidden="true">*</span></label>
            <input id="constructor-email" v-model.trim="email" :aria-invalid="!!errors.length" type="email" autocomplete="email">
            <span class="_error">{{ errors[0] ? $t(errors[0]) : '' }}</span>
          </validation-provider>
          <validation-provider v-slot="{ errors }" rules="gift_card_required" :name="$t('Sender name')" tag="div">
            <label class="_label" for="constructor-sender">{{ $t('Sender name') }} <span class="_required" aria-hidden="true">*</span></label>
            <input id="constructor-sender" v-model.trim="sender" :aria-invalid="!!errors.length" type="text" autocomplete="name">
            <span class="_error">{{ errors[0] ? $t(errors[0]) : '' }}</span>
          </validation-provider>
          <label class="_label" for="constructor-message">{{ $t('Personal message (optional)') }}</label>
          <textarea id="constructor-message" v-model="message" maxlength="240" rows="4" />
          <p>{{ $t('Characters remaining') }}: {{ 240 - message.length }}</p>
          <fieldset class="_delivery">
            <legend>{{ $t('When should it arrive?') }}</legend>
            <label><input v-model="scheduled" type="radio" name="delivery" :value="true"> {{ $t('Christmas Morning') }} — {{ $t('December 25, first thing, their time') }}</label>
            <label><input v-model="scheduled" type="radio" name="delivery" :value="false"> {{ $t('Send Now') }}</label>
          </fieldset>
          <template v-if="scheduled">
            <label class="_label" for="constructor-timezone">{{ $t('Recipient time zone') }}</label>
            <select id="constructor-timezone" v-model="timezone"><option v-for="zone in constructorTimezoneOptions" :key="zone.value" :value="zone.value">{{ zone.label }}</option></select>
          </template>
          <p>{{ $t('A copy will be sent to your order email.') }}</p>
          <div class="_actions">
            <button type="button" class="_back" @click="step = 1">{{ $t('Back') }}</button>
            <button type="button" class="_primary" data-submit :disabled="!ready || submitting" @click="passes(submit)">{{ $t('Add to Cart') }} <span v-if="amount !== undefined">— {{ formatCents(amount / 100) }}</span></button>
          </div>
        </validation-observer>
        <aside v-if="item" class="_summary">
          <h2>{{ $t('Your gift') }}</h2>
          <p>{{ coverage }}</p>
          <div class="_row"><span>{{ quantity }} × {{ plush === 'budsie' ? 'Budsie' : 'Selfie' }}</span><span>{{ formatCents(finalPrice(item.price) * quantity) }}</span></div>
          <div v-for="upgrade in upgradesEnabled ? item.upgrades : []" :key="upgrade.option.sku" class="_row"><span>{{ upgrade.option.name }}</span><span>{{ formatCents(finalPrice(upgrade.price) * quantity) }}</span></div>
          <div class="_row"><span>{{ $t('Standard shipping') }}</span><span>{{ formatCents(shipping / 100) }}</span></div>
          <div class="_row -total"><strong>{{ $t('Gift card value') }}</strong><strong v-if="amount !== undefined">{{ formatCents(amount / 100) }}</strong></div>
          <button v-if="step === 1" type="button" class="_primary" data-next :disabled="!ready" @click="step = 2">{{ $t('Next: personalize your card') }} <span v-if="amount !== undefined">— {{ formatCents(amount / 100) }}</span></button>
          <button v-if="step === 2" type="button" class="_back" @click="step = 1">{{ $t('Edit gift') }}</button>
        </aside>
      </div>
    </section>
    <m-block-story story-slug="gift_a_budsie_page_bottom" @story-rendered="onStoryRendered" />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { ValidationObserver, ValidationProvider, extend } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import { emitPageRenderedEvent } from 'src/modules/shared';
import MBlockStory from 'theme/components/molecules/m-block-story.vue';
import ConstructorPreview from 'theme/components/gift-card-constructor/ConstructorPreview.vue';
import { loadConstructorProducts, useConstructor } from 'theme/components/gift-card-constructor/use-constructor';

extend('gift_card_required', { ...required, message: 'This field is required.' });
extend('gift_card_email', { ...email, message: 'Enter a valid email address.' });

const plushSkus = { budsie: 'CustomBudsie1_bundle', selfie: 'CustomSelfie_bundle' };
const plushOptions: { id: 'budsie' | 'selfie', name: string }[] = [{ id: 'budsie', name: 'Budsie' }, { id: 'selfie', name: 'Selfie' }];

export default defineComponent({
  name: 'GiftABudsie',
  components: { MBlockStory, ConstructorPreview, ValidationObserver, ValidationProvider },
  async asyncData ({ store }) { try { await loadConstructorProducts(store, plushSkus); } catch (_) { /* Client displays loading failures. */ } },
  setup () {
    const state = useConstructor(plushSkus);
    const key = computed(() => 'gift-a-budsie');
    const dependencies = computed(() => ['blocks/gift_a_budsie_page_top', 'blocks/gift_a_budsie_page_bottom']);
    const { onStoryRendered } = useStoryblokReadinessTracker(key, dependencies, emitPageRenderedEvent);
    return { ...state, onStoryRendered, plushOptions };
  }
});
</script>

<style lang="scss" scoped>
._constructor { max-width: 1200px; margin: auto; padding: 48px 24px; color: #333b52; }
._heading { text-align: center; margin-bottom: 36px; }
._heading h1 { font-size: 2.5rem; }
._layout { display: grid; grid-template-columns: minmax(0, 2fr) minmax(250px, 1fr); grid-template-areas: "step1 summary"; gap: 48px; align-items: start; }
._layout.-step2 { grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); grid-template-areas: "title title" "preview summary" "preview fields"; gap: 24px 48px; }
._title { grid-area: title; margin: 0; }
._step1 { grid-area: step1; }
._preview { grid-area: preview; }
._summary { grid-area: summary; }
._fields { grid-area: fields; }
._step1, ._preview, ._summary, ._fields { min-width: 0; }
._preview-label { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 12px; margin-bottom: 12px; }
fieldset { border: 0; margin: 24px 0; padding: 0; }
legend { font-weight: 700; margin-bottom: 12px; }
._plushes, ._designs { display: flex; flex-wrap: wrap; gap: 12px; }
._choice, ._design { display: flex; align-items: center; gap: 10px; border: 1px solid #c9cbd3; border-radius: 8px; padding: 16px; cursor: pointer; }
._choice { flex: 1 1 180px; }
._plush-image { width: 96px; height: 96px; object-fit: cover; border-radius: 6px; }
._plush-copy, ._plush-copy > span { display: block; }
._plush-copy > span { margin-top: 6px; }
._quantity { display: flex; max-width: 190px; gap: 8px; align-items: center; }
._quantity button { flex: 0 0 42px; height: 42px; border: 1px solid #aaadba; border-radius: 5px; background: white; font-size: 1.3rem; cursor: pointer; }
._quantity button:disabled { opacity: .4; cursor: not-allowed; }
._design { width: 140px; box-sizing: border-box; }
._design img { display: block; width: 100%; margin-bottom: 6px; }
._design span { min-width: 0; font-size: .85rem; }
.-selected { border-color: #ef6685; background: #fff3f6; }
._label { display: block; font-weight: 600; margin: 20px 0 8px; }
select, input[type=text], input[type=email], textarea { box-sizing: border-box; width: 100%; padding: 12px; border: 1px solid #aaadba; border-radius: 5px; font: inherit; }
._upgrade-switch { display: flex; align-items: center; gap: 14px; margin: 24px 0 12px; font-weight: 700; cursor: pointer; }
._upgrade-switch input { appearance: none; position: relative; flex: none; width: 52px; height: 30px; margin: 0; border-radius: 30px; background: #c9c9c9; cursor: pointer; transition: background .2s; }
._upgrade-switch input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: white; box-shadow: 0 1px 3px rgba(0, 0, 0, .25); transition: transform .2s; }
._upgrade-switch input:checked { background: #618031; }
._upgrade-switch input:checked::after { transform: translateX(22px); }
._upgrade-switch input:focus-visible { outline: 2px solid #333b52; outline-offset: 2px; }
._upgrade-switch-title { flex: 1; }
._upgrade-switch-price { color: #618031; white-space: nowrap; }
._required { color: #b42318; }
._upgrade { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid #e8e8ed; }
._upgrade img { width: 64px; height: 64px; object-fit: cover; }
._upgrade div { flex: 1; }
._upgrade p { margin: 4px 0; }
._summary { background: #fff5f7; border-radius: 10px; padding: 24px; }
._row { display: flex; justify-content: space-between; gap: 16px; margin: 14px 0; }
._row span:last-child, ._row strong:last-child { white-space: nowrap; }
._row.-total { border-top: 1px solid #d9c8ce; padding-top: 16px; }
._primary { background: #ed6384; color: white; border: 0; border-radius: 6px; padding: 15px 24px; font: inherit; font-weight: 700; cursor: pointer; margin-top: 24px; }
._primary:disabled { opacity: .5; cursor: not-allowed; }
._back { border: 0; background: none; text-decoration: underline; font: inherit; cursor: pointer; }
._actions { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; }
._delivery label { display: block; margin: 12px 0; }
._error { color: #b42318; }
@media (max-width: 767px) { ._constructor { padding: 32px 16px; } ._layout, ._layout.-step2 { grid-template-columns: minmax(0, 1fr); gap: 24px; } ._layout { grid-template-areas: "step1" "summary"; } ._layout.-step2 { grid-template-areas: "title" "preview" "summary" "fields"; } ._heading h1 { font-size: 2rem; } ._primary { width: 100%; } }
</style>
