<template>
  <div class="constructor-preview">
    <div
      ref="viewport"
      class="_viewport"
      :style="{ height: scaledHeight + 'px' }"
    >
      <div
        class="_canvas"
        :style="canvasStyle"
      >
        <img
          :src="background"
          :alt="template.title"
          class="_background"
        >
        <div
          v-for="(field, index) in template.fields"
          :key="index"
          class="_field"
          :style="fieldStyle(field)"
        >
          <div
            :style="field.css"
            v-text="fieldText(field.name)"
          />
        </div>
      </div>
    </div>
    <p
      v-if="!hasCoverage"
      class="_coverage"
    >
      {{ coverage }}
    </p>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onBeforeUnmount, onMounted, PropType, ref } from 'vue';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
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
    coverage: {
      type: String,
      default: ''
    },
    balance: {
      type: Number,
      required: true
    }
  },
  setup (props) {
    const viewport = ref<HTMLElement | null>(null);
    const availableWidth = ref(0);
    let observer: ResizeObserver | undefined;
    const width = computed(() => props.template.width);
    const height = computed(() => props.template.height);
    const scale = computed(() => (availableWidth.value || width.value) / width.value);
    const scaledHeight = computed(() => height.value * scale.value);
    const canvasStyle = computed(() => ({
      width: width.value + 'px',
      height: height.value + 'px',
      transform: `scale(${scale.value})`
    }));
    const background = computed(() =>
      getThumbnailPath(props.template.image, width.value, height.value, 'am_gift_card')
    );
    const hasCoverage = computed(() => props.template.fields.some(field => field.name === 'coverage'));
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
    const fieldStyle = (field: PreviewField) => ({
      left: field.x + 'px',
      top: field.y + 'px',
      width: field.width + 'px',
      height: field.height + 'px'
    });
    const fieldValues = computed<Record<string, string>>(() => ({
      to: props.recipient,
      from: props.sender,
      message: props.message,
      coverage: props.coverage,
      balance: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(props.balance / 100),
      code: 'XXXX-XXXX-XXXX'
    }));
    const fieldText = (name: string) => fieldValues.value[name] || '';
    return { viewport, scaledHeight, canvasStyle, background, hasCoverage, fieldStyle, fieldText };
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

  ._coverage {
    margin-top: var(--spacer-base);
  }
}
</style>
