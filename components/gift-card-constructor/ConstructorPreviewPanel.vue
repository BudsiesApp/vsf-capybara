<template>
  <div class="constructor-preview-panel">
    <div class="_preview-label">
      <strong>
        {{ $t('Card Preview') }}
      </strong>

      <span>
        {{ label }}
      </span>
    </div>

    <constructor-preview
      v-if="template && balance !== undefined"
      :template="template"
      :recipient="recipient"
      :sender="sender"
      :message="message"
      :balance="balance"
    />

    <SfHeading
      v-if="showDesigns"
      id="constructor-design-label"
      class="_question _designs-title sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('Choose a Card Design')"
    />

    <div
      v-if="showDesigns"
      class="_designs"
      role="group"
      aria-labelledby="constructor-design-label"
    >
      <SfRadio
        v-for="design in designs"
        :key="design.id"
        :selected="String(value)"
        :value="String(design.id)"
        name="design"
        class="_design-option"
        @input="$emit('input', Number($event))"
      >
        <template #label>
          <div class="_design">
            <img
              :src="thumbnail(design.image)"
              :alt="design.title"
            >

            <span>
              {{ design.title }}
            </span>
          </div>
        </template>
      </SfRadio>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfHeading, SfRadio } from '@storefront-ui/vue';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
import ConstructorPreview from './ConstructorPreview.vue';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';

type ConstructorTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorPreviewPanel',
  components: { SfHeading, SfRadio, ConstructorPreview },
  props: {
    showDesigns: { type: Boolean, default: true },
    value: {
      type: Number,
      default: undefined
    },
    template: {
      type: Object as PropType<ConstructorTemplate>,
      default: undefined
    },
    designs: {
      type: Array as PropType<ConstructorTemplate[]>,
      required: true
    },
    label: {
      type: String,
      required: true
    },
    recipient: {
      type: String,
      required: true
    },
    sender: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    balance: {
      type: Number,
      default: undefined
    }
  },
  setup () {
    const thumbnail = (image: string) => getThumbnailPath(image, 200, 90, 'am_gift_card');
    return {
      thumbnail
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

.constructor-preview-panel {
  @include constructor-form;

  ._preview-label {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-2xs) var(--spacer-sm);
    margin-bottom: var(--spacer-sm);

    span {
      color: var(--c-text-muted);
      font-size: var(--font-sm);
    }
  }

  ._designs-title {
    margin-top: var(--spacer-base);
  }

  ._designs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--spacer-sm);
    margin-top: var(--spacer-sm);
  }

  ._design-option {
    @include constructor-option;

    --radio-container-padding: var(--spacer-xs);
    --radio-container-align-items: flex-start;
    --radio-content-margin: 0 0 0 var(--spacer-xs);
    --radio-checkmark-size: 1rem;
  }

  ._design {
    font-size: var(--font-xs);
    text-align: center;

    img {
      display: block;
      width: 100%;
      margin-bottom: var(--spacer-2xs);
    }
  }

  @include for-mobile {
    ._designs {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}
</style>
