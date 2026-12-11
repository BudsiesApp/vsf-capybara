<template>
  <div class="constructor-preview">
    <div
      ref="viewport"
      class="_viewport"
      :style="{ aspectRatio: `${width} / ${height}` }"
    >
      <img :src="background" :alt="template.title" class="_fluid-background">
      <div
        class="_canvas"
        :style="canvasStyle"
      >
        <img
          :src="background"
          alt=""
          aria-hidden="true"
          class="_background"
        >
        <div
          v-for="(field, index) in template.fields"
          :key="index"
          class="_field"
          :style="fieldStyle(field)"
        >
          <div
            v-text="fieldText(field.name)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onBeforeUnmount, onMounted, PropType, ref } from 'vue';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
import { useI18n } from '@vue-storefront/core/application-services';
import { adaptGiftCardImage, PreviewField } from 'src/modules/gift-card/helpers/amasty-contract';

type PreviewTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorPreview',
  props: {
    template: {
      type: Object as PropType<PreviewTemplate>,
      required: true
    },
    recipient: {
      type: String,
      default: ''
    },
    sender: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      default: ''
    },
    balance: {
      type: Number,
      default: undefined
    }
  },
  setup (props) {
    const i18n = useI18n();
    const viewport = ref<HTMLElement | null>(null);
    const availableWidth = ref(0);
    let observer: ResizeObserver | undefined;
    const width = computed(() => props.template.width);
    const height = computed(() => props.template.height);
    const scale = computed(() => (availableWidth.value || width.value) / width.value);
    const canvasStyle = computed(() => ({
      width: width.value + 'px',
      height: height.value + 'px',
      transform: `scale(${scale.value})`,
      visibility: availableWidth.value > 0 ? 'visible' as const : 'hidden' as const
    }));
    const background = computed(() =>
      getThumbnailPath(props.template.image, width.value, height.value, 'am_gift_card')
    );
    let frame: number | undefined;
    const measure = () => {
      availableWidth.value = viewport.value?.clientWidth || 0;
    };
    // Resizing the viewport inside the observer callback triggers "ResizeObserver loop" errors.
    const scheduleMeasure = () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }

      frame = requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
    };
    onMounted(() => {
      measure();
      observer = new ResizeObserver(scheduleMeasure);
      if (viewport.value) {
        observer.observe(viewport.value);
      }
    });
    onBeforeUnmount(() => {
      observer?.disconnect();
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    });
    const fieldStyle = (field: PreviewField) =>
      `left:${field.x}px;top:${field.y}px;width:${field.width}px;height:${field.height}px;${field.css}`;
    const fieldValues = computed<Record<string, string>>(() => ({
      to: props.recipient || i18n.t('Recipient name').toString(),
      from: props.sender || i18n.t('Sender name').toString(),
      message: props.message || i18n.t('Your message').toString(),
      balance: props.balance === undefined ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(props.balance / 100),
      code: 'XXXX-XXXX-XXXX'
    }));
    const fieldText = (name: string) => fieldValues.value[name] || '';
    return { viewport, width, height, canvasStyle, background, fieldStyle, fieldText };
  }
});
</script>

<style lang="scss" scoped>
.constructor-preview {
  ._viewport {
    position: relative;
    width: 100%;
    overflow: hidden;
  }

  ._canvas {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: top left;
  }

  ._fluid-background {
    width: 100%;
    height: 100%;
    display: block;
  }

  ._background {
    width: 100%;
    height: 100%;
    display: block;
  }

  ._field {
    position: absolute;
    box-sizing: border-box;
    // Mirrors Amasty's ImageElementCssMerger in template pixels.
    padding: 15px;
    overflow: hidden;
    text-align: left;
    color: var(--c-text);
    font-size: var(--font-sm);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

}
</style>
