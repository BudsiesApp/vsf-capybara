<template>
  <div
    class="form-with-images-gallery"
    :class="{ '-align-center': !showGallery }"
  >
    <div class="_product">
      <div v-if="showGallery">
        <header class="sf-heading sf-heading--no-underline sf-heading--left">
          <h1 class="_product-name-mobile sf-heading__title">
            {{ product.name }}
          </h1>
        </header>

        <m-zoom-gallery
          ref="gallery"
          class="_gallery"
          :images="galleryImages"
          :lazy-load-stage-image="false"
        />
      </div>

      <div>
        <header
          class="sf-heading sf-heading--no-underline"
          :class="{'sf-heading--left': showGallery}"
        >
          <h1
            class="sf-heading__title"
            :class="{ '_product-name-desktop': showGallery }"
          >
            {{ product.name }}
          </h1>
        </header>

        <slot name="description">
          <div class="_short-description" v-html="shortDescription" />
          <m-block-story
            v-if="topStorySlug"
            :story-slug="topStorySlug"
            @story-rendered="onStoryRendered"
          />
        </slot>

        <a-custom-price
          v-if="!isCustomizeMode"
          class="_price"
          :regular="totalPrice.regular"
          :special-price="totalPrice.special"
        />

        <component
          v-if="shouldShowProductRating"
          :is="productRatingComponent"
          :product-id="product.id"
          class="_product-rating"
        />

        <slot
          name="product-details-extra"
          :product="product"
        />

        <validation-observer
          v-slot="{ errors: formErrors }"
          slim
          ref="validationObserver"
        >
          <form @submit.prevent="onFormSubmit">
            <customization-option
              :restoration-settled="restorationSettled"
              :report-readiness-busy="true"
              v-for="customization in filteredCustomizations"
              class="_customization-option"
              ref="customizationOption"
              :key="customization.id"
              :customization="customization"
              :is-disabled="isDisabled || !!lockedCustomizationDictionary[customization.id]"
              :option-values="filteredCustomizationAvailableOptionValues[customization.id]"
              :product-id="Number(product.id)"
              :value="customizationOptionValue[customization.id]"
              @input="onCustomizationOptionInput"
              @customization-option-busy-state-changed="
                onEntityBusyChanged
              "
            />

            <div
              class="_actions-container"
              :ref="getFieldAnchorName('Quantity')"
            >
              <validation-provider
                v-if="!isCustomizeMode"
                v-slot="{ errors }"
                rules="required"
                :name="'Quantity'"
                slim
              >
                <div class="_quantity-field">
                  <a-custom-product-quantity
                    v-model="quantity"
                    class="_qty-container"
                    :disabled="isDisabled"
                  />

                  <div class="_error-text">
                    {{ errors[0] }}
                  </div>
                </div>
              </validation-provider>

              <m-form-errors
                class="_form-errors"
                :form-errors="formErrors"
                @item-click="goToFieldByName"
              />

              <div class="_actions">
                <SfButton
                  class="_add-to-cart color-primary"
                  type="submit"
                  :disabled="isSubmitButtonDisabled"
                >
                  {{ submitButtonText }}
                </SfButton>

                <m-order-submit-agreement />

                <template v-if="privacyPolicyLinks.length">
                  <component :is="linkComponent.component" :key="linkComponent.key" v-for="linkComponent in privacyPolicyLinks" />
                </template>
              </div>
            </div>
          </form>
        </validation-observer>
      </div>
    </div>

    <m-product-description-story
      class="_description-story"
      :product-sku="descriptionProductSku"
      :backup-product-sku="product.parentSku"
      :title="$t('Product Details').toString()"
      @story-rendered="onStoryRendered"
    />
  </div>
</template>

<script lang="ts">
import { useRouter, useStore } from '@vue-storefront/core/application-services';
import {
  computed,
  defineComponent,
  inject,
  PropType,
  ref,
  Ref,
  toRefs,
  watch
} from 'vue';
import { SfButton } from '@storefront-ui/vue';
import { ValidationObserver, ValidationProvider } from 'vee-validate';

import config from 'config';
import { useABTestingCustomizationsFilter } from 'src/modules/a-b-testing';
import {
  Customization,
  CustomizationOptionValue,
  requiredCustomizationsFilter,
  useAvailableCustomizations,
  useExistingCartItemCleanup,
  useCustomizationProductDescription,
  useCustomizationsBundleOptions,
  useEntityBusyState,
  useCustomizationsFilter,
  useCustomizationsOptionsDefaultValue,
  useCustomizationsPrice,
  useCustomizationState,
  useCustomizationStatePreservation,
  useEmailCustomization,
  useOptionValueActions,
  useSelectedOptionValueUrlQuery,
  ProductCustomizationMode,
  DraftOrderItem,
  CustomizationStateItem,
  LockedCustomizationsFilterType,
  usePurchaseFlowCustomizations,
  useLockedCustomizations,
  useAvailableOptionsValuesFilter,
  useAwaitingArtworkCustomizationsFilter
} from 'src/modules/customization-system';
import { DEFAULT_PRODUCT_PURCHASE_FLOW, ProductPurchaseFlow } from 'src/modules/shared';
import i18n from '@vue-storefront/core/i18n';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import {
  AdditionalContentEntry,
  AdditionalContentOutlet,
  useAdditionalContent
} from '@vue-storefront/core/additional-content';

import { useAddToCart } from 'theme/helpers/use-add-to-cart';
import { useBulkImagesUpload } from 'theme/helpers/use-bulk-images-upload';
import { useComponentUnmountedChecker } from 'theme/helpers/use-component-unmounted-checker';
import { useCustomizeAction } from 'theme/helpers/use-customize-action';
import { useImageUpload } from 'theme/helpers/use-image-upload';
import { getNestedFormRefs, useFormValidation } from 'theme/helpers/use-form-validation';
import { useRenderedOrderTemplateRefs } from 'theme/helpers/use-rendered-order-template-refs';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import { useProductGallery } from 'theme/helpers/use-product-gallery';
import { useProductQuantity } from 'theme/helpers/use-product-quantity';

import ACustomPrice from 'theme/components/atoms/a-custom-price.vue';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import CustomizationOption from 'theme/components/customization-system/customization-option.vue';
import MFormErrors from 'theme/components/molecules/m-form-errors.vue';
import MBlockStory from 'theme/components/molecules/m-block-story.vue';
import MOrderSubmitAgreement from 'theme/components/molecules/m-order-submit-agreement.vue';
import MProductDescriptionStory from 'theme/components/molecules/m-product-description-story.vue';
import { getProductDescriptionStoryFullSlug } from 'theme/components/molecules/helpers/get-product-description-story-full-slug';
import MZoomGallery from 'theme/components/molecules/m-zoom-gallery.vue';

export default defineComponent({
  name: 'FormWithImagesGallery',
  props: {
    draftOrderItem: {
      type: Object as PropType<DraftOrderItem | undefined>,
      default: undefined
    },
    imageUrl: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    customizationMode: {
      type: String as PropType<ProductCustomizationMode>,
      default: ProductCustomizationMode.ADD_TO_CART
    },
    productPurchaseFlow: {
      type: String as PropType<ProductPurchaseFlow>,
      default: DEFAULT_PRODUCT_PURCHASE_FLOW
    },
    canUsePersistedCustomizationState: {
      type: Boolean,
      default: false
    },
    existingCartItem: {
      type: Object as PropType<CartItem | undefined>,
      default: undefined
    },
    product: {
      type: Object as PropType<Product>,
      required: true
    },
    showGallery: {
      type: Boolean,
      default: true
    }
  },
  components: {
    ACustomPrice,
    ACustomProductQuantity,
    CustomizationOption,
    MFormErrors,
    MBlockStory,
    MOrderSubmitAgreement,
    MProductDescriptionStory,
    MZoomGallery,
    SfButton,
    ValidationObserver,
    ValidationProvider
  },
  setup (props, context) {
    const privacyPolicyLinks = useAdditionalContent(
      AdditionalContentOutlet.PRIVACY_POLICY_LINKS
    );
    const applicationStore = useStore();
    const applicationRouter = useRouter();
    const {
      canUsePersistedCustomizationState,
      existingCartItem,
      imageUrl,
      product,
      customizationMode,
      draftOrderItem,
      productPurchaseFlow
    } = toRefs(props);

    const productRatingComponent = inject('ProductRatingComponent', null);
    const shouldShowProductRating = computed(() => {
      return config.products.showRating && !!productRatingComponent && !!product.value.id;
    });

    const isCustomizeMode = computed<boolean>(() => {
      return customizationMode.value === ProductCustomizationMode.CUSTOMIZE;
    });

    const {
      templateRef: customizationOption,
      getRefsInRenderedOrder: getCustomizationOptionsInRenderedOrder
    } = useRenderedOrderTemplateRefs<InstanceType<typeof CustomizationOption>>();

    const validationObserver: Ref<InstanceType<
      typeof ValidationObserver
    > | null> = ref(null);

    const shortDescription = computed<string | undefined>(() => {
      return product.value.short_description;
    });
    const productSku = computed<string>(() => {
      return product.value.sku;
    });
    const topStorySlug = computed<string | undefined>(() => {
      return !isCustomizeMode.value && !context.slots.description
        ? `${productSku.value}_creation_page_top`
        : undefined;
    });
    const rawProductCustomizations = computed<Customization[]>(() => {
      return product.value.customizations || [];
    });

    const rawInitialCustomizationState = computed<CustomizationStateItem[]>(() => {
      return draftOrderItem.value?.customization_state || [];
    });

    const { productCustomizations, initialCustomizationState } = useAwaitingArtworkCustomizationsFilter(
      rawProductCustomizations,
      rawInitialCustomizationState,
      draftOrderItem
    );

    const {
      addCustomizationOptionValue,
      customizationOptionValue,
      customizationState,
      removeCustomizationOptionValue,
      resetCustomizationState,
      selectedOptionValuesIds,
      updateCustomizationOptionValue,
      mergeCustomizationState
    } = useCustomizationState(existingCartItem, initialCustomizationState);

    const {
      flowAvailableCustomizations
    } = usePurchaseFlowCustomizations(
      productCustomizations,
      productPurchaseFlow,
      updateCustomizationOptionValue,
      customizationOptionValue,
      customizationMode
    );

    const flowAvailableProductCustomization = computed<Record<string, Customization>>(() => {
      const dictionary: Record<string, Customization> = {};

      for (const customization of flowAvailableCustomizations.value) {
        dictionary[customization.id] = customization;
      }

      return dictionary;
    });

    const {
      availableCustomizations,
      availableOptionCustomizations,
      availableOptionValues,
      customizationAvailableOptionValues,
      removeAllUnavailableOptionValues,
      removeUnavailableOptionValues
    } = useAvailableCustomizations(
      flowAvailableCustomizations,
      selectedOptionValuesIds,
      customizationOptionValue,
      updateCustomizationOptionValue
    );

    useExistingCartItemCleanup(
      existingCartItem,
      flowAvailableCustomizations,
      removeAllUnavailableOptionValues
    );

    const { executeActionsByCustomizationIdAndCustomizationOptionValue } =
      useOptionValueActions(
        flowAvailableCustomizations,
        flowAvailableProductCustomization,
        customizationAvailableOptionValues,
        updateCustomizationOptionValue,
        removeCustomizationOptionValue,
        addCustomizationOptionValue
      );
    const { isSomeEntityBusy, onEntityBusyChanged } =
      useEntityBusyState();

    const { unhandledCustomizationsFilter } = useSelectedOptionValueUrlQuery(
      flowAvailableCustomizations,
      availableOptionValues,
      customizationOptionValue,
      product,
      mergeCustomizationState,
      removeUnavailableOptionValues
    );

    const preservationStorageKey = computed<string>(() => {
      const key = isCustomizeMode.value && draftOrderItem.value
        ? draftOrderItem.value.id
        : productSku.value;
      return String(key);
    });

    const { uploadImage } = useImageUpload(
      existingCartItem,
      availableCustomizations,
      customizationOptionValue,
      getCustomizationOptionsInRenderedOrder
    );

    async function onCustomizationStateRestored (): Promise<void> {
      if (!imageUrl.value) {
        return;
      }

      await uploadImage(imageUrl.value);
    }

    const { removePreservedState, restorationSettled } =
      useCustomizationStatePreservation(
        preservationStorageKey,
        customizationState,
        existingCartItem,
        [unhandledCustomizationsFilter],
        canUsePersistedCustomizationState,
        mergeCustomizationState,
        removeUnavailableOptionValues,
        undefined,
        onCustomizationStateRestored,
        undefined,
        onCustomizationStateRestored,
        resetCustomizationState
      );

    const { emailCustomizationFilter, persistCustomerEmail } =
      useEmailCustomization(
        availableCustomizations,
        customizationOptionValue,
        updateCustomizationOptionValue
      );

    function onCustomizationOptionInput (payload: {
      customizationId: string,
      value: CustomizationOptionValue
    }) {
      updateCustomizationOptionValue(payload);
      executeActionsByCustomizationIdAndCustomizationOptionValue(payload);
    }

    const { bundleOptions } = useCustomizationsBundleOptions(
      flowAvailableCustomizations,
      customizationOptionValue,
      availableOptionValues
    );

    useCustomizationsOptionsDefaultValue(
      availableCustomizations,
      customizationAvailableOptionValues,
      customizationOptionValue,
      onCustomizationOptionInput
    );

    const formValidation = useFormValidation(validationObserver, () =>
      getNestedFormRefs(getCustomizationOptionsInRenderedOrder())
    );

    const { quantity } = useProductQuantity(existingCartItem);

    watch(productSku, (newValue, oldValue) => {
      if (newValue === oldValue || existingCartItem.value) {
        return;
      }

      quantity.value = 1;

      if (validationObserver.value) {
        validationObserver.value.reset();
      }
    });

    const { addToCartHandler, isSubmitting: isSubmittingAddToCart } = useAddToCart(
      product,
      quantity,
      customizationState,
      bundleOptions,
      existingCartItem,
      undefined,
      productPurchaseFlow.value
    );

    const { isUnmounted } = useComponentUnmountedChecker();

    const {
      lockedCustomizationDictionary,
      optionValuesFilter: lockedOptionValuesFilter,
      customizationsFilter: lockedCustomizationsFilter
    } = useLockedCustomizations(
      customizationOptionValue,
      flowAvailableCustomizations,
      customizationMode,
      LockedCustomizationsFilterType.UNSELECTED
    );

    const {
      filteredOptionValues: filteredCustomizationAvailableOptionValues
    } = useAvailableOptionsValuesFilter(
      customizationAvailableOptionValues,
      [lockedOptionValuesFilter]
    );

    const { customizationFilter } = useABTestingCustomizationsFilter();

    const { confirmCustomization, isSubmitting: isSubmittingCustomize } = useCustomizeAction(
      customizationState,
      draftOrderItem
    );

    async function onFormSubmit (): Promise<void> {
      if (isSubmitButtonDisabled.value) return;
      const isValid = await formValidation.validateAndGoToFirstError();

      if (!isValid || isSubmitButtonDisabled.value) return;

      try {
        if (isCustomizeMode.value) {
          await confirmCustomization();
        } else {
          await addToCartHandler();
        }

        persistCustomerEmail();
        removePreservedState();

        if (isUnmounted.value) {
          return;
        };

        if (isCustomizeMode.value) {
          applicationRouter.push({ name: 'orders-history' });
          return;
        }

        applicationRouter.push({
          name: 'cross-sells',
          params: { parentSku: product.value.sku }
        });
      } catch (error) {
        applicationStore.dispatch('notification/spawnNotification', {
          type: 'danger',
          message: 'Error: ' + error,
          action1: { label: i18n.t('OK') }
        });
      }
    }

    const isSubmitting = computed<boolean>(() => {
      return isSubmittingAddToCart.value || isSubmittingCustomize.value;
    });

    const isDisabled = computed<boolean>(() => {
      return isSubmitting.value;
    });

    const { filteredCustomizations } = useCustomizationsFilter(
      availableOptionCustomizations,
      customizationAvailableOptionValues,
      [emailCustomizationFilter, requiredCustomizationsFilter, customizationFilter, lockedCustomizationsFilter]
    );
    const { descriptionProductSku } = useCustomizationProductDescription(
      product,
      flowAvailableCustomizations,
      customizationOptionValue
    );

    const isSubmitButtonDisabled = computed<boolean>(() => {
      return isSomeEntityBusy.value || isDisabled.value;
    });

    const submitButtonText = computed<string>(() => {
      if (isCustomizeMode.value) {
        return i18n.t('Confirm Customization').toString();
      }

      if (existingCartItem.value) {
        return i18n.t('Update').toString();
      }

      return i18n.t('Add to Cart').toString();
    });

    const descriptionStoryDependencies = computed<string[]>(() => {
      const dependencies = [getProductDescriptionStoryFullSlug(descriptionProductSku.value)];
      if (topStorySlug.value) dependencies.push(`blocks/${topStorySlug.value}`);
      return dependencies;
    });
    const { onStoryRendered } = useStoryblokReadinessTracker(
      productSku,
      descriptionStoryDependencies,
      () => context.emit('form-ready')
    );

    return {
      restorationSettled,
      ...useProductGallery(
        product,
        flowAvailableCustomizations,
        selectedOptionValuesIds
      ),
      descriptionProductSku,
      ...useCustomizationsPrice(
        flowAvailableCustomizations,
        customizationOptionValue
      ),
      ...formValidation,
      ...useBulkImagesUpload(),
      availableCustomizations,
      availableOptionCustomizations,
      customizationAvailableOptionValues,
      customizationOption,
      customizationOptionValue,
      filteredCustomizationAvailableOptionValues,
      filteredCustomizations,
      isDisabled,
      isCustomizeMode,
      isSubmitButtonDisabled,
      privacyPolicyLinks: privacyPolicyLinks as unknown as
        readonly AdditionalContentEntry[],
      lockedCustomizationDictionary,
      onStoryRendered,
      onEntityBusyChanged,
      onCustomizationOptionInput,
      onFormSubmit,
      shortDescription,
      topStorySlug,
      submitButtonText,
      quantity,
      validationObserver,
      productRatingComponent,
      shouldShowProductRating
    };
  }
});
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";
@import "~@storefront-ui/shared/styles/helpers/typography";

.form-with-images-gallery {
  ._customization-option {
    &.-widget-ThumbnailsListWidget {
      --thumbnails-list-widget-item-width: 20%;
      --thumbnails-list-widget-round-item-min-width: 90px;
      --thumbnails-list-widget-name-display: none;
    }
  }

  ._product {
    display: flex;
    flex-direction: column;
    justify-content: space-between;

    > div {
      width: 100%;
      flex-grow: 1;
    }
  }

  ._product-name-desktop {
    display: none;
  }

  ._short-description {
    margin-top: var(--spacer-sm);

    @include font(
      --product-description-font,
      var(--font-light),
      var(--font-base),
      1.6,
      var(--font-family-primary)
    );
  }

  ._actions {
    ._add-to-cart {
      margin: 0;
      width: 100%;
    }
  }

  ._customization-option {
    &.-widget-DropdownWidget {
      --select-width: 100%;
    }
  }

  ._actions,
  ._actions-container,
  ._customization-option,
  ._form-errors,
  ._quantity-field,
  ._price,
  ._product-rating {
    margin-top: var(--spacer-base);
  }

  ._customization-option {
    &.-compact-spacing {
      margin-top: 0;
    }
  }

  &.-align-center {
  --price-justify-content: center;
  --customization-option-label-align: center;

    text-align: center;

    ._product {
      justify-content: center;
    }

    ._product-rating {
      justify-content: center;
    }
  }

  @media (min-width: $tablet-min) {
    ._product {
      flex-direction: row;
    }

    ._product > div {
      max-width: 48.5%;
    }

    ._product-name-desktop {
      display: block;
    }

    ._product-name-mobile {
      display: none;
    }

    ._gallery {
      margin-top: 0;
    }

    ._customization-option {
      &.-widget-ThumbnailsListWidget {
        --thumbnails-list-widget-name-display: block;
        --thumbnails-list-widget-item-min-width: 90px;
      }
    }
  }
}
</style>
