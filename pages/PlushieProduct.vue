<template>
  <div id="plushie-product">
    <SfHeading :level="1" :title="mainTitleText" />

    <MBlockStory
      :story-slug="topStorySlug"
      class="_top-block"
      @story-rendered="onStoryRendered"
      v-if="topStorySlug"
    />

    <creation-wizard-form
      v-if="!leftRoute"
      :can-use-persisted-customization-state="canUsePersistedCustomizationState"
      :existing-cart-item="existingCartItem"
      :plushie-type="plushieType"
      :preselected-product-size="preselectedProductSize"
      :preselected-product-type="preselectedProductType"
      :product-type-buttons-list="productTypeButtonsList"
    />
  </div>
</template>

<script lang="ts">
import { useRouter, useStore } from '@vue-storefront/core/application-services';
import { useRequestServices } from '@vue-storefront/core/request-services';
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  PropType,
  ref,
  shallowRef,
  toRefs,
  watch
} from 'vue';
import { Route } from 'vue-router';
import { SfHeading } from '@storefront-ui/vue';

import { htmlDecode } from '@vue-storefront/core/filters';
import i18n from '@vue-storefront/core/i18n';
import { PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';
import Product from 'core/modules/catalog/types/Product';
import { emitPageRenderedEvent, getCanonicalUrl } from 'src/modules/shared';

import ProductTypeButton from 'theme/components/interfaces/product-type-button.interface';
import PlushieProductType from 'theme/interfaces/plushie-product-type';
import { PlushieType } from 'theme/interfaces/plushie.type';
import { customizationRestorationRouteGuard } from 'theme/helpers/customization-restoration-route-guard';
import { useExistingCartItem } from 'theme/helpers/use-existing-cart-item';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';

import CreationWizardForm from 'theme/components/customization-system/forms/creation-wizard-form.vue';
import MBlockStory from 'theme/components/molecules/m-block-story.vue';

export default defineComponent({
  name: 'PlushieProduct',
  components: {
    CreationWizardForm,
    MBlockStory,
    SfHeading
  },
  props: {
    existingPlushieId: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    plushieType: {
      type: String as PropType<PlushieType>,
      required: true
    },
    preselectedProductSize: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    preselectedProductType: {
      type: String as PropType<string | undefined>,
      default: undefined
    }
  },
  setup (props, context) {
    const applicationStore = useStore();
    const requestServices = useRequestServices();
    const router = useRouter();
    const { existingPlushieId, plushieType } = toRefs(props);

    const currentProduct = computed<Product | undefined>(
      () => applicationStore.getters[`product/getCurrentProduct`]
    );

    const foreversProductTypeButtons = computed<ProductTypeButton[]>(() => {
      return [
        {
          title: i18n.t('Forevers Dog').toString(),
          type: PlushieProductType.DOG,
          imageSrc: '/assets/plushies/dog-icon1_1.png'
        },
        {
          title: i18n.t('Forevers Cat').toString(),
          type: PlushieProductType.CAT,
          imageSrc: '/assets/plushies/cat-icon1_1.png'
        },
        {
          title: i18n.t('Forevers Other').toString(),
          type: PlushieProductType.OTHER,
          imageSrc: '/assets/plushies/other-icon1_1.png'
        }
      ];
    });
    const golfCoversProductTypeButtons = computed<ProductTypeButton[]>(() => {
      return [
        {
          title: i18n.t('Dog Golf Head Covers').toString(),
          type: PlushieProductType.DOG,
          imageSrc: '/assets/plushies/dog-icon1_1.png'
        },
        {
          title: i18n.t('Cat Golf Head Covers').toString(),
          type: PlushieProductType.CAT,
          imageSrc: '/assets/plushies/cat-icon1_1.png'
        },
        {
          title: i18n.t('Other Golf Head Covers').toString(),
          type: PlushieProductType.OTHER,
          imageSrc: '/assets/plushies/other-icon1_1.png'
        }
      ];
    });
    const productTypeButtonsList = computed<ProductTypeButton[]>(() => {
      return plushieType.value === PlushieType.FOREVERS
        ? foreversProductTypeButtons.value
        : golfCoversProductTypeButtons.value;
    });
    const mainTitleText = computed<string>(() => {
      const title =
        plushieType.value === PlushieType.FOREVERS
          ? i18n.t('Create Your Custom Forevers Plush')
          : i18n.t('Create Your Custom Golf Head Covers');

      return title.toString();
    });

    const topStorySlug = computed<string | undefined>(() => {
      return plushieType.value === PlushieType.FOREVERS
        ? 'petsies_creation_page_top'
        : 'golf_cover_creation_page_top';
    });

    const storyDependencies = computed<string[]>(() => {
      return [`blocks/${topStorySlug.value}`];
    });

    const { onStoryRendered } = useStoryblokReadinessTracker(
      plushieType,
      storyDependencies,
      () => emitPageRenderedEvent()
    );

    const canUsePersistedCustomizationState = ref<boolean>(false);
    const leftRoute = shallowRef<Route>();

    // the page is reused when navigating between the Forevers and golf head cover wizards
    watch(plushieType, () => {
      leftRoute.value = undefined;
    });

    // going back here before the next page loads cancels the navigation without any router hook
    function onHistoryNavigation (): void {
      const route = leftRoute.value;

      if (router.currentRoute !== route || window.location.pathname !== route?.path) {
        return;
      }

      canUsePersistedCustomizationState.value = true;
      leftRoute.value = undefined;
    }

    onMounted(() => window.addEventListener('popstate', onHistoryNavigation));
    onBeforeUnmount(() => window.removeEventListener('popstate', onHistoryNavigation));

    return {
      ...useExistingCartItem(existingPlushieId),
      canUsePersistedCustomizationState,
      currentProduct,
      leftRoute,
      mainTitleText,
      onStoryRendered,
      productTypeButtonsList,
      requestServices,
      topStorySlug
    };
  },
  beforeRouteEnter: customizationRestorationRouteGuard,
  beforeRouteLeave (to, from, next) {
    // the wizard is removed before the next page loads, so its pending work can't restore the product
    this.leftRoute = from;
    this.$store.commit(`product/${PRODUCT_UNSET_CURRENT}`);
    next();
  },
  metaInfo () {
    const defaultProductName =
      this.plushieType === PlushieType.FOREVERS
        ? 'Forevers'
        : 'Golf Head Covers';
    const productName =
      this.currentProduct?.meta_title ||
      this.currentProduct?.name ||
      defaultProductName;

    const description = this.currentProduct?.meta_description;

    const meta: any[] = [];

    if (description) {
      meta.push(
        {
          vmid: 'description',
          name: 'description',
          content: htmlDecode(description)
        }
      );
    }

    return {
      title: htmlDecode(productName),
      meta,
      link: [
        {
          rel: 'canonical',
          href: getCanonicalUrl(this.requestServices.host, this.$router)
        }
      ]
    };
  }
});
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

#plushie-product {
  padding: var(--spacer-lg) 0 0;
  box-sizing: border-box;

  ._top-block {
    margin: var(--spacer-base) auto 0;
    max-width: 45em;
    text-align: center;
    padding: 0 var(--spacer-sm);
  }

  @media (min-width: $tablet-min) {
    padding: var(--spacer-lg) 1rem 0;
  }

  @include for-desktop {
    width: 100%;
  }
}
</style>
