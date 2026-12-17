import { PageName } from 'theme/pages/page-name';
import { LayoutType } from 'theme/helpers/use-product-form-layout';

const ErrorPage = () =>
  import(/* webpackChunkName: "vsf-error" */ 'theme/pages/Error');
const Product = () =>
  import(/* webpackChunkName: "vsf-product" */ 'theme/pages/Product');
const Category = () =>
  import(/* webpackChunkName: "vsf-category" */ 'theme/pages/Category');
const Checkout = () =>
  import(/* webpackChunkName: "vsf-checkout" */ 'theme/pages/Checkout');
const DetailedCart = () =>
  import(/* webpackChunkName: "vsf-detailed-cart" */ 'theme/pages/DetailedCart');

const Auth = () =>
  import(/* webpackChunkName: "vsf-authorization" */ 'theme/pages/Authorization/Auth');
const SignIn = () =>
  import(/* webpackChunkName: "vsf-authorization" */ 'theme/pages/Authorization/SignIn');
const SignUp = () =>
  import(/* webpackChunkName: "vsf-authorization" */ 'theme/pages/Authorization/SignUp');

const MyAccount = () =>
  import(/* webpackChunkName: "vsf-my-account" */ 'theme/pages/MyAccount');
const AccountOrdersHistory = () =>
  import(/* webpackChunkName: "vsf-my-account" */ 'theme/components/organisms/o-my-account-orders-history');
const AccountProfile = () =>
  import(/* webpackChunkName: "vsf-my-account" */ 'theme/components/organisms/o-my-account-profile');
const AddressBook = () =>
  import(/* webpackChunkName: "vsf-my-account" */ 'theme/pages/MyAccount/AddressBook.vue');
const AddressEdit = () =>
  import(/* webpackChunkName: "vsf-my-account" */'theme/pages/MyAccount/AddressEdit.vue');
const AddressAdd = () =>
  import(/* webpackChunkName: "vsf-my-account" */'theme/pages/MyAccount/AddressAdd.vue');
const AddressesList = () =>
  import(/* webpackChunkName: "vsf-my-account" */'theme/pages/MyAccount/AddressesList.vue');

const CartRecovery = () =>
  import(/* webpackChunkName: "vsf-cart-recovery" */ 'theme/pages/CartRecovery');
const CrossSells = () =>
  import(/* webpackChunkName: "vsf-cross-sells" */ 'theme/pages/CrossSells');
const GiftCardConstructor = () =>
  import(/* webpackChunkName: "vsf-gift-card-constructor" */ 'theme/pages/GiftCardConstructor');
const GiftLanding = () =>
  import(/* webpackChunkName: "vsf-gift-landing" */ 'theme/pages/DesignABudsieGiftLanding');
const CreativityKitProduct = () =>
  import(/* webpackChunkName: "vsf-creativity-kit-product" */ 'theme/pages/CreativityKitProduct');
const Raffle = () =>
  import(/* webpackChunkName: "vsf-raffle" */ 'theme/pages/Raffle');
const InspirationMachine = () =>
  import(/* webpackChunkName: "vsf-inspiration-machine" */ 'theme/pages/InspirationMachine');
const BudsiesPalsKitProduct = () =>
  import(/* webpackChunkName: "vsf-pals-kit" */ 'theme/pages/BudsiesPalsKitProduct');

const PasswordReset = () =>
  import(/* webpackChunkName: "vsf-password-reset" */ 'theme/pages/PasswordReset');
const CustomizableProduct = () =>
  import(/* webpackChunkName: "vsf-customizable-product" */ 'theme/pages/CustomizableProduct');
const OrderItemCustomize = () =>
  import(/* webpackChunkName: "vsf-order-item-customize" */ 'theme/pages/OrderItemCustomize');
const OrderItemsBulkCustomize = () =>
  import(/* webpackChunkName: "vsf-order-items-bulk-customize" */ 'theme/pages/OrderItemsBulkCustomize');
const OrderItemDeliverablesDownload = () =>
  import(/* webpackChunkName: "vsf-order-item-deliverables" */ 'theme/pages/OrderItemDeliverablesDownload');
const OrderPrintoutsDownload = () =>
  import(/* webpackChunkName: "vsf-order-printouts-download" */ 'theme/pages/OrderPrintoutsDownload');
const TaxIdRequest = () =>
  import(/* webpackChunkName: "vsf-tax-id-request" */ 'theme/pages/TaxIdRequest');
const OrderUpdateAddress = () =>
  import(/* webpackChunkName: "vsf-order-update-address" */ 'theme/pages/OrderUpdateAddress');
const ExtraChargePurchase = () =>
  import(/* webpackChunkName: "vsf-extra-charge-purchase" */ 'theme/pages/ExtraChargePurchase');

function makeRoutesStrict (routes) {
  return routes.map((route) => {
    route.pathToRegexpOptions = {
      strict: true
    }

    if (route.children) {
      route.children = makeRoutesStrict(route.children);
    }

    return route;
  })
}

let routes = [
  { name: 'detailed-cart', path: '/checkout/cart/', component: DetailedCart },
  {
    name: 'checkout',
    path: '/checkout/onepage/:success?/',
    component: Checkout,
    props: true
  },
  {
    name: 'url-rewrite',
    path: '/stub',
    beforeEnter: (to, from, next) => {
      next(to.params.targetPath);
    }
  },
  {
    name: 'pillowSideDesign-product-redirect',
    path: '/p/phraseBudsies:parentSku?/:slug?/',
    redirect: (route) => ({
      name: 'phrase-pillow-customize',
      query: {
        back_design: route.query.back_design,
        front_design: 'phraseBudsies' + route.params.parentSku
      }
    })
  },
  {
    path: '/authenticate/',
    name: 'auth',
    component: Auth,
    props: (route) => ({
      token: route.query.token,
      email: route.query.email
    })
  },
  {
    path: '/sign-in/',
    name: PageName.SIGN_IN,
    component: SignIn
  },
  {
    path: '/stub',
    name: PageName.SIGN_IN_REDIRECT,
    redirect: {
      name: PageName.SIGN_IN
    }
  },
  {
    path: '/sign-up/',
    name: PageName.SIGN_UP,
    component: SignUp
  },
  {
    path: '/my-account/',
    name: 'my-account-root',
    component: MyAccount,
    meta: {
      auth: true
    },
    children: [
      {
        name: 'my-account',
        path: '',
        redirect: {
          name: 'orders-history'
        }
      },
      {
        name: 'profile',
        path: 'profile/',
        component: AccountProfile,
        meta: {
          auth: true
        }
      },
      {
        name: 'orders-history',
        path: 'order-history/',
        component: AccountOrdersHistory,
        meta: {
          auth: true,
          title: 'Order history'
        }
      },
      {
        path: 'orders-history/',
        redirect: {
          name: 'orders-history'
        }
      },
      {
        name: 'address-book',
        path: 'address-book/',
        component: AddressBook,
        meta: {
          auth: true
        },

        children: [
          {
            name: 'address-book-list',
            path: '',
            component: AddressesList,
            meta: {
              auth: true,
              title: 'Address book'
            }
          },
          {
            name: 'address-book-edit',
            path: 'edit/:addressId/',
            component: AddressEdit,
            props: (route) => ({
              addressId: route.params.addressId.toString()
            }),
            meta: {
              auth: true,
              title: 'Edit address'
            }
          },
          {
            name: 'address-book-add',
            path: 'add/',
            component: AddressAdd,
            meta: {
              auth: true,
              title: 'Add new address'
            }
          }
        ]
      }
    ]
  },
  { name: 'page-not-found', path: '*', component: ErrorPage },
  { name: 'error', path: '/error/', component: ErrorPage, meta: { layout: 'minimal' } },
  { name: 'virtual-product', path: '/p/:parentSku/', component: Product },
  { name: 'bundle-product', path: '/p/:parentSku/', component: Product },
  { name: 'simple-product', path: '/p/:parentSku/', component: Product },
  { name: 'downloadable-product', path: '/p/:parentSku/', component: Product },
  { name: 'grouped-product', path: '/p/:parentSku/', component: Product },
  { name: 'configurable-product', path: '/p/:parentSku/:childSku/', component: Product },
  { name: 'plushToyAccessory-product', path: '/p/:parentSku/', component: Product },
  { name: 'petsiesStarProduct-product', path: '/p/:parentSku/', component: Product },
  { name: 'product', path: '/p/:parentSku/:childSku/', component: Product },
  { name: 'virtual-product', path: '/p/:parentSku/', component: Product },
  { name: 'bundle-product', path: '/p/:parentSku/', component: Product },
  { name: 'simple-product', path: '/p/:parentSku/', component: Product },
  { name: 'downloadable-product', path: '/p/:parentSku/', component: Product },
  { name: 'grouped-product', path: '/p/:parentSku/', component: Product },
  { name: 'configurable-product', path: '/p/:parentSku/:childSku/', component: Product },
  { name: 'plushToyAccessory-product', path: '/p/:parentSku/', component: Product },
  { name: 'petsiesStarProduct-product', path: '/p/:parentSku/', component: Product },
  { name: 'product', path: '/p/:parentSku/:childSku/', component: Product },
  { name: 'category', path: '/c/:slug/', component: Category },
  {
    name: 'pillow-product',
    path: '/buddy-pillows/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customBuddyPillow_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'pillow-product-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/buddy-pillow/',
    redirect: (route) => ({
      name: 'pillow-product',
      query: {
        existingPlushieId: route.params.plushieId
      }
    })
  },
  {
    name: 'pillow-product-alias-2',
    path: '/plushie/index/create/type/buddy-pillow/',
    redirect: {
      name: 'pillow-product'
    }
  },
  { name: 'cross-sells', path: '/cross-sells/p/:parentSku/', component: CrossSells, props: true },
  {
    name: 'cross-sells-alias',
    path: '/crosssell/index/index/product_id/:productId/',
    redirect: ({ params }) => {
      let parentSku = '';

      switch (params.productId) {
        case '11':
          parentSku = 'CustomBudsie1_bundle';
          break;
        case '12':
          parentSku = 'CustomSelfie_bundle';
          break;
        case '73':
          parentSku = 'ForeversDog_bundle';
          break;
        case '74':
          parentSku = 'ForeversCat_bundle';
          break;
        case '75':
          parentSku = 'ForeversOther_bundle';
          break;
        case '163':
          parentSku = 'specialtyCommission_bundle';
          break;
        case '253':
          parentSku = 'customPillow_bundle';
          break;
        case '266':
          parentSku = 'customPals_bundle';
          break;
        case '273':
          parentSku = 'customBuddyPillow_bundle'
          break;
        case '277':
          parentSku = 'customPrintedSocks_bundle';
          break;
        case '303':
          parentSku = 'phrasePillow_bundle';
          break;
        case '333':
          parentSku = 'petsiesPhrasePillow_bundle';
          break;
        case '340':
          parentSku = 'customPrintedMasks_bundle';
          break;
        case '353':
          parentSku = 'customPrintedKeychains_bundle';
          break;
        case '428':
          parentSku = 'budsiesPuppet_bundle';
          break;
        case '430':
          parentSku = 'selfiesPuppet_bundle';
          break;
        case '446':
          parentSku = 'customFeltedMagnets_bundle';
          break;
        case '448':
          parentSku = 'customFeltedOrnaments_bundle';
          break;
        case '460':
          parentSku = 'budsieNft_bundle';
          break;
        case '487':
          parentSku = 'customRenaissanceBlankets_bundle';
          break;
        case '504':
          parentSku = 'customCutOutBlankets_bundle';
          break;
        case '526':
          parentSku = 'bobbleheads_bundle';
          break;
        case '528':
          parentSku = 'petsiesBobbleheads_bundle';
          break;
        case '530':
          parentSku = 'figurines_bundle';
          break;
        case '532':
          parentSku = 'petsiesFigurines_bundle';
          break;
        case '558':
          parentSku = 'customPajamas_bundle';
          break;
        case '571':
          parentSku = 'golfHeadCoversDog_bundle';
          break;
        case '573':
          parentSku = 'golfHeadCoversCat_bundle';
          break;
        case '575':
          parentSku = 'golfHeadCoversOther_bundle';
          break;
        case '603':
          parentSku = 'customCartoonPillows_bundle';
          break;
        case '626':
          parentSku = 'customGolfShirts_bundle';
          break;
        case '645':
          parentSku = 'customHawaiianShirts_bundle';
          break;
        case '721':
          parentSku = 'customPhotoPortraits_bundle';
          break;
      }

      if (!parentSku) {
        return {
          name: 'detailed-cart'
        }
      }

      return {
        name: 'cross-sells',
        params: {
          parentSku
        }
      }
    }
  },
  {
    name: 'printed-socks-creation-page-alias-1',
    path: '/plushie/index/printedSocks/',
    redirect: (route) => ({
      name: 'printed-socks-creation-page',
      query: route.query
    })
  },
  {
    name: 'printed-socks-creation-page',
    path: '/custom-socks/',
    component: CustomizableProduct,
    props: route => ({
      sku: 'customPrintedSocks_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {

    name: 'printed-masks-creation-page-alias-1',
    path: '/plushie/index/printedMasks/',
    redirect: (route) => ({
      name: 'printed-masks-creation-page',
      query: route.query
    })
  },
  {
    name: 'printed-masks-creation-page',
    path: '/face-masks/',
    component: CustomizableProduct,
    props: route => ({
      sku: 'customPrintedMasks_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'printed-keychains-creation-page-alias-1',
    path: '/plushie/index/printedKeychains/',
    redirect: (route) => ({
      name: 'printed-keychains-creation-page',
      query: route.query
    })
  },
  {
    name: 'printed-keychains-creation-page',
    path: '/custom-keychains/',
    component: CustomizableProduct,
    props: route => ({
      sku: 'customPrintedKeychains_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'photo-pillows-alias-1',
    path: '/photo-pillow/designs/',
    redirect: {
      name: 'category',
      params: {
        slug: 'photo-pillows-designs'
      }
    }
  },
  {
    name: 'photo-pillows-alias-2',
    path: '/photo-pillows/',
    redirect: {
      name: 'category',
      params: {
        slug: 'photo-pillows-designs'
      }
    }
  },
  {
    name: 'accessories-category-alias',
    path: '/accessories/',
    redirect: {
      name: 'category',
      params: {
        slug: 'accessories-for-custom-products'
      }
    }
  },
  {
    path: '/phrasepillow/index/customize/',
    name: 'phrase-pillow-customize-alias-1',
    redirect: (route) => ({
      name: 'phrase-pillow-customize',
      query: route.query
    })
  },
  {
    path: '/photo-pillows/create/',
    name: 'phrase-pillow-customize',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'phrasePillow_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'phrase-pillow'
    })
  },
  { name: 'recover-cart', path: '/alerts/recover/cart/id/:id/code/:code/', component: CartRecovery },
  { name: 'gift-cards', path: '/giftcards/', component: GiftCardConstructor },
  { name: 'design-a-budsie-gift', path: '/design-a-budsie-gift/', component: GiftLanding, meta: { title: 'Design-a-Budsie Gift' } },
  {
    name: 'giftbox',
    path: '/gift-box/',
    component: CreativityKitProduct
  },
  {
    name: 'cut-out-blankets-alias-1',
    path: '/blankets/index/create/type/cut-out-blankets/',
    redirect: (route) => ({
      name: 'cut-out-blankets',
      query: route.query
    })
  },
  {
    name: 'cut-out-blankets',
    path: '/custom-photo-blankets/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customCutOutBlankets_bundle',
      existingPlushieId: route.query.existingPlushieId,
      productDesign: route.query.product_design
    })
  },
  {
    name: 'cut-out-blankets-category',
    path: '/blankets/cut-out-design/',
    redirect: {
      name: 'category',
      params: {
        slug: 'blankets-cut-out-design'
      }
    }
  },
  {
    name: 'figurines-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/figurine/',
    redirect: (route) => {
      return {
        name: 'figurines-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'figurines-alias-2',
    path: '/plushie/index/create/type/figurine/',
    redirect: {
      name: 'figurines-creation'
    }
  },
  {
    name: 'figurines-creation',
    path: '/figurines/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'figurines_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'bobbleheads-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/bobblehead/',
    redirect: (route) => {
      return {
        name: 'bobbleheads-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'bobbleheads-alias-2',
    path: '/plushie/index/create/type/bobblehead/',
    redirect: {
      name: 'bobbleheads-creation'
    }
  },
  {
    name: 'bobbleheads-creation',
    path: '/bobbleheads/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'bobbleheads_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'budsies-creation-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/budsie/',
    redirect: (route) => {
      return {
        name: 'budsie-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'budsies-creation-alias-2',
    path: '/plushie/index/create/type/budsie/',
    redirect: {
      name: 'budsie-creation'
    }
  },
  {
    name: 'budsie-creation',
    path: '/budsies/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'CustomBudsie1_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'selfies-creation-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/selfie/',
    redirect: (route) => {
      return {
        name: 'selfies-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'selfies-creation-alias-2',
    path: '/plushie/index/create/type/selfie/',
    redirect: {
      name: 'selfies-creation'
    }
  },
  {
    name: 'selfies-creation',
    path: '/selfies/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'CustomSelfie_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'selfies-puppets-creation-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/selfies-puppets/',
    redirect: (route) => {
      return {
        name: 'selfies-puppets-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'selfies-puppets-creation-alias-2',
    path: '/plushie/index/create/type/selfies-puppet/',
    redirect: {
      name: 'selfies-puppets-creation'
    }
  },
  {
    name: 'selfies-puppets-creation',
    path: '/selfies-puppets/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'selfiesPuppet_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'budsies-puppets-creation-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/budsies-puppet/',
    redirect: (route) => {
      return {
        name: 'budsies-puppets-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'budsies-puppets-creation-alias-2',
    path: '/plushie/index/create/type/budsies-puppet/',
    redirect: {
      name: 'budsies-puppets-creation'
    }
  },
  {
    name: 'budsies-puppets-creation',
    path: '/budsies-puppets/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'budsiesPuppet_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'specialty-commissions-creation-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/commission/',
    redirect: (route) => {
      return {
        name: 'specialty-commissions-creation',
        query: {
          existingPlushieId: route.params.plushieId
        }
      }
    }
  },
  {
    name: 'specialty-commissions-creation-alias-2',
    path: '/commissions/create/token/:token/',
    redirect: (route) => {
      return {
        name: 'specialty-commissions-creation',
        query: {
          token: route.params.token
        }
      }
    }
  },
  {
    name: 'specialty-commissions-creation-alias-3',
    path: '/plushie/index/create/type/commission/',
    redirect: {
      name: 'specialty-commissions-creation'
    }
  },
  {
    name: 'specialty-commissions-creation',
    path: '/commissions/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'specialtyCommission_bundle',
      existingPlushieId: route.query.existingPlushieId,
      token: route.query.token,
      layout: 'vertical'
    })
  },
  {
    name: 'pajamas-creation-alias-1',
    path: '/pajamas/index/create/',
    redirect: (route) => ({
      name: 'pajamas-creation',
      query: route.query
    })
  },
  {
    name: 'pajamas-creation',
    path: '/custom-pajamas/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customPajamas_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'tumblers-creation',
    path: '/custom-tumblers/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customTumblers_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId
    })
  },
  {
    name: 'hawaiian-shirts-creation',
    path: '/clothes/hawaiian-shirts/create/',
    redirect: {
      name: 'golf-shirts-creation'
    }
  },
  {
    name: 'golf-shirts-creation',
    path: '/clothes/golf-shirts/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customGolfShirts_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'gift-card-alias',
    path: '/purchase-gift-card/',
    redirect: {
      name: 'gift-cards'
    }
  },
  {
    name: 'raffle-alias-1',
    path: '/commissions-closed/',
    redirect: {
      name: 'raffle'
    }
  },
  {
    name: 'raffle',
    path: '/raffle/',
    component: Raffle,
    props: (route) => ({
      referrerToken: route.query.referral_code
    })
  },
  {
    name: 'cartoon-pillow-product-alias-1',
    path: '/plushie/index/cartoonPillows/',
    redirect: (route) => ({
      name: 'cartoon-pillow-product',
      query: route.query
    })
  },
  {
    name: 'cartoon-pillow-product',
    path: '/cartoon-pillows/',
    component: CustomizableProduct,
    props: route => ({
      sku: 'customCartoonPillows_bundle',
      productDesign: route.query.product_design,
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'inspiration-machine',
    path: '/inspiration/',
    component: InspirationMachine
  },
  {
    name: 'budsies-pals-kits',
    path: '/sponsors/',
    component: BudsiesPalsKitProduct
  },
  {
    name: 'budsies-pals-creation-alias-1',
    path: '/budsie/index/create/type/pals/',
    redirect: (route) => ({
      name: 'budsies-pals-creation',
      query: route.query
    })
  },
  {
    name: 'budsies-pals-creation',
    path: '/pals-kit/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customPals_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'budsies-pals-product-alias',
    path: '/plushie/index/create/id/:existingPlushieId/type/pals/',
    redirect: (route) => ({
      name: 'budsies-pals-product',
      query: {
        existingPlushieId: route.params.existingPlushieId
      }
    })
  },
  {
    name: 'password-reset',
    path: '/customer/account/resetpassword/',
    component: PasswordReset,
    props: (route) => {
      let properties = {
        token: route.query.token
      }

      if (route.query.id) {
        properties.id = route.query.id;
      }

      if (route.query.email) {
        properties.email = route.query.email;
      }

      return properties;
    }
  },
  {
    name: 'photo-portraits-creation-page',
    path: '/photo-portraits/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'customPhotoPortraits_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'with-images-gallery'
    })
  },
  {
    name: 'nft-budsies-create',
    path: '/nft-budsies/create/',
    component: CustomizableProduct,
    props: (route) => ({
      sku: 'budsieNft_bundle',
      existingPlushieId: route.query.existingPlushieId,
      layout: 'vertical'
    })
  },
  {
    name: 'nft-budsies-create-alias-1',
    path: '/plushie/index/create/id/:plushieId/type/nft-budsie/',
    redirect: (route) => ({
      name: 'nft-budsies-create',
      query: {
        existingPlushieId: route.params.plushieId
      }
    })
  },
  {
    name: 'home-page-alias-1',
    path: '/home/',
    redirect: (route) => ({
      path: '/',
      query: route.query
    })
  },
  {
    name: 'nft-budsies-create-alias-2',
    path: '/plushie/index/create/type/nft-budsie/',
    redirect: {
      name: 'nft-budsies-create'
    }
  },
  {
    name: 'printed-product-customize',
    path: '/printed-product/customize/',
    component: OrderItemCustomize,
    props: (route) => ({
      orderItemId: route.query.orderItemId,
      orderId: route.query.orderId,
      layout: LayoutType.WITH_IMAGES_GALLERY,
      sku: route.query.sku
    }),
    meta: {
      auth: true
    }
  },
  {
    path: '/order-items/bulk-customize/',
    name: 'order-items-bulk-customize',
    component: OrderItemsBulkCustomize,
    props: (route) => ({
      orderItemIds: route.query.orderItemIds
    }),
    meta: {
      auth: true
    }
  },
  {
    path: '/extra-charge/purchase/',
    name: 'extra-charge-purchase',
    component: ExtraChargePurchase,
    props: (route) => ({
      sku: route.query.sku,
      plushieId: route.query.plushieId,
      qty: route.query.qty,
      customizationValues: route.query.customizationValues
    }),
    meta: {
      auth: true
    }
  },
  {
    path: '/order-items/deliverables/download/',
    name: 'order-item-deliverables-download',
    component: OrderItemDeliverablesDownload,
    props: (route) => {
      let orderItemId = Number(route.query['order_item_id']);

      if (Number.isNaN(orderItemId)) {
        orderItemId = undefined;
      }

      return {
        orderItemId
      }
    },
    meta: {
      auth: true
    }
  },
  {
    path: '/orders/printouts-download/',
    name: 'orders-printouts-download',
    component: OrderPrintoutsDownload,
    props: (route) => ({
      orderId: route.query.orderId || ''
    }),
    meta: {
      auth: true
    }
  },
  {
    path: '/order/tax-id-request/',
    name: 'tax-id-request',
    component: TaxIdRequest,
    props: (route) => ({
      orderId: route.query.orderId
    }),
    meta: {
      auth: true
    }
  },
  {
    path: '/order/update-address/',
    name: 'order-update-address',
    component: OrderUpdateAddress,
    props: (route) => ({
      orderId: route.query.orderId
    }),
    meta: {
      auth: true
    }
  }
];

routes = makeRoutesStrict(routes);

export default routes;
