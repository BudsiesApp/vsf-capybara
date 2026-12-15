<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div class="preview">
    <h3>{{ names ? $t('What {names} will see', { names }) : $t('Gift preview') }}</h3>
    <div v-if="personalized" class="letter">
      <img src="/assets/design-a-budsie-gift/logo.png" alt="Budsies">
      <div class="note">
        <template v-if="form.message.trim()">
          <b v-if="names">{{ names }},</b>
          <p class="message">{{ form.message }}</p>
          <strong v-if="form.sender">— {{ form.sender }}</strong>
        </template>
        <template v-else>
          <b v-if="names">{{ $t('For {names}', { names }) }}</b>
          <p v-if="form.sender">{{ $t('A gift from {sender}', { sender: form.sender }) }}</p>
        </template>
        <small>{{ $t('INSIDE') }}</small>
        <p>{{ form.quantity === 1 ? $t('You get to design your very own Budsie! Draw a new friend or show us a drawing you already love. We’ll sew it into a real plushie you can hug!') : $t('You each get to design a Budsie! Draw a new friend or show us a drawing you already love. We’ll sew each character into a real plushie you can hug!') }}</p>
      </div>
      <span v-if="names">{{ form.quantity === 1 ? $t('Start {names}’s design', { names }) : $t('Choose who goes first') }}</span>
    </div>
    <p v-if="form.recipient">{{ $t('To: {recipient}', { recipient: form.recipient }) }}</p>
    <GiftVideo :compact="personalized" />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { GiftForm } from 'theme/helpers/gift-voucher';
import GiftVideo from './GiftVideo.vue';

export default defineComponent({
  name: 'GiftPreview',
  components: { GiftVideo },
  props: { form: { type: Object as PropType<GiftForm>, required: true }, names: { type: String, default: '' } },
  computed: {
    personalized () {
      return Boolean(this.names || this.form.message.trim() || this.form.sender);
    }
  }
});
</script>

<style scoped lang="scss">
.preview { overflow-wrap: anywhere; }
h3 { font: bold 18px/1.2 var(--font-family-primary); margin: 0 0 12px; }
@media (max-width: 767px) { h3 { font-size: 16px; } }
.letter {
  background: #f9f7ef url('/assets/design-a-budsie-gift/paper.jpg') center / cover;
  background-blend-mode: soft-light;
  padding: 16px; border-radius: 18px; color: #342c51;
  img { display: block; width: 92px; margin: 0 auto 16px; }
  span { display: block; text-align: center; padding: 10px; margin: 16px; background: #c4256e; color: white; border-radius: 32px; font-weight: bold; }
}
.note {
  position: relative; background: #fffef9; border-radius: 12px; box-shadow: 0 6px 16px #2326311c; padding: 22px 18px 14px;
  &::before { content: ''; position: absolute; top: -9px; left: 38%; width: 24%; height: 18px; background: #f5b4ce; transform: rotate(-2deg); }
  b { font-size: 22px; }
  small { display: block; color: #bc2268; font-weight: bold; border-top: 1px solid #efc3d7; padding-top: 10px; margin-top: 10px; }
  p { margin: 8px 0; font-size: 14px; }
  .message { white-space: pre-wrap; font-size: 16px; }
}
</style>
