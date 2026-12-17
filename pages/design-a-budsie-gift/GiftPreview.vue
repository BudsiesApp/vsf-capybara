<template>
  <div class="preview">
    <SfHeading
      class="title sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="(names ? $t('What {names} will see', { names }) : $t('Gift preview')).toString()"
    />
    <BaseImage v-if="!personalized" src="/assets/design-a-budsie-gift/reveal.png" :aspect-ratio="1" :alt="$t('A gift for you! Tap the box to open it.').toString()" />
    <div v-else class="letter">
      <BaseImage
        class="logo"
        src="/assets/design-a-budsie-gift/logo.png"
        :aspect-ratio="280 / 106"
        alt="Budsies"
      />
      <div class="note">
        <template v-if="form.message.trim()">
          <b v-if="names">{{ names }},</b>
          <!-- The message keeps its whitespace, so a line break here would show in the preview. -->
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <p class="message">{{ form.message }}</p>
          <strong v-if="form.sender">— {{ form.sender }}</strong>
        </template>
        <template v-else>
          <b v-if="names">{{ $t('For {names}', { names }) }}</b>
          <p v-if="form.sender">
            {{ $t('A gift from {sender}', { sender: form.sender }) }}
          </p>
        </template>
        <small>{{ $t('INSIDE') }}</small>
        <p>
          {{
            form.quantity === 1
              ? $t('You get to design your very own Budsie! Draw a new friend or show us a drawing you already love. We’ll sew it into a real plushie you can hug!')
              : $t('You each get to design a Budsie! Draw a new friend or show us a drawing you already love. We’ll sew each character into a real plushie you can hug!')
          }}
        </p>
      </div>
      <span v-if="names">
        {{
          form.quantity === 1
            ? $t('Start {names}’s design', { names })
            : $t('Choose who goes first')
        }}
      </span>
    </div>
    <p v-if="form.recipient">
      {{ $t('To: {recipient}', { recipient: form.recipient }) }}
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import { BaseImage } from 'src/modules/budsies';
import type { GiftForm } from 'theme/helpers/gift-voucher';

export default defineComponent({
  name: 'GiftPreview',
  components: { BaseImage, SfHeading },
  props: {
    form: { type: Object as PropType<GiftForm>, required: true },
    names: { type: String, default: '' }
  },
  computed: {
    personalized () {
      return Boolean(this.names || this.form.message.trim() || this.form.sender);
    }
  }
});
</script>

<style scoped lang="scss">
.preview {
  overflow-wrap: anywhere;
}
.title {
  --heading-padding: 0;
  --heading-title-color: currentColor;
  --heading-title-font-size: 1.125rem;
  --heading-title-font-weight: var(--font-bold);
  --heading-title-font-line-height: 1.2;

  margin-bottom: 12px;
}
@media (max-width: 767px) {
  .title {
    --heading-title-font-size: 1rem;
  }
}
.letter {
  background: #f9f7ef url('/assets/design-a-budsie-gift/paper.jpg') center / cover;
  background-blend-mode: soft-light;
  padding: 16px;
  border-radius: 18px;
  color: #342c51;
  .logo {
    display: block;
    width: 92px;
    margin: 0 auto 16px;
  }
  span {
    display: block;
    text-align: center;
    padding: 10px;
    margin: 16px;
    background: #c4256e;
    color: white;
    border-radius: 32px;
    font-weight: bold;
  }
}
.note {
  position: relative;
  background: #fffef9;
  border-radius: 12px;
  box-shadow: 0 6px 16px #2326311c;
  padding: 22px 18px 14px;
  &::before {
    content: '';
    position: absolute;
    top: -9px;
    left: 38%;
    width: 24%;
    height: 18px;
    background: #f5b4ce;
    transform: rotate(-2deg);
  }
  b {
    font-size: 22px;
  }
  small {
    display: block;
    color: #bc2268;
    font-weight: bold;
    border-top: 1px solid #efc3d7;
    padding-top: 10px;
    margin-top: 10px;
  }
  p {
    margin: 8px 0;
    font-size: 14px;
  }
  .message {
    white-space: pre-wrap;
    font-size: 16px;
  }
}
</style>
