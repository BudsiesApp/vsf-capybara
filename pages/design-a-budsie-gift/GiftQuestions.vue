<template>
  <section class="questions">
    <SfHeading
      class="title sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Gift questions').toString()"
    />
    <MExpandableSection
      v-for="([question, answer], index) in questions"
      :key="question"
      :title="question"
      :initially-expanded="index === 0"
    >
      <p>{{ answer }}</p>
    </MExpandableSection>
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import MExpandableSection from 'theme/components/molecules/m-expandable-section.vue';

export default defineComponent({
  name: 'GiftQuestions',
  components: { MExpandableSection, SfHeading },
  props: { productionWeeks: { type: Number, default: null } },
  computed: {
    questions () {
      return [
        [
          this.$t('What’s included in a Design-a-Budsie Gift?'),
          this.$t('Your little artist gets to invent and illustrate a character, follow along as we bring it to life, and receive a handmade 16″ Budsie. The digital invitation and Budsies Character Creator are included at no extra cost.')
        ],
        [
          this.$t('When is the invitation sent?'),
          this.$t('We’ll email the invitation to the parent or guardian on the date you choose. They can open it with the kids and approve each design before we start making the Budsies.')
        ],
        [
          this.$t('What arrives on Christmas Day?'),
          this.$t('A digital gift to unwrap! We’ll email a parent or guardian a link to open with the kids.\n\nThere’s no package coming just yet. Once your little artist finishes the design and a grown-up gives us the go-ahead, we’ll make and ship the Budsie.')
        ],
        [
          this.$t('When will the Budsie arrive?'),
          this.productionWeeks
            ? this.$t('Once a parent or guardian approves the design, it takes about {weeks} weeks to make the Budsie by hand. Allow extra time for shipping, depending on where it’s going.', {
              weeks: this.productionWeeks
            })
            : this.$t('We start making the Budsie once a parent or guardian approves the design. Delivery time depends on how long it takes to make the Budsie and where it’s going.')
        ],
        [
          this.$t('What do we need to start creating?'),
          this.$t('Open the gift link with your little artist. They can draw right on the screen or upload a favorite drawing.')
        ],
        [
          this.$t('Do we have to finish on Christmas Day?'),
          this.$t('No! Christmas morning is for opening the gift. Your little artist can design their Budsie later.')
        ],
        [
          this.$t('Does my child need a drawing?'),
          this.$t('Nope! The Budsies Character Creator helps kids dream up a character from scratch, with an animated guide and easy-to-use drawing tools. If your little artist already has a favorite drawing, you can upload that, too!')
        ],
        [
          this.$t('Can I give this to siblings?'),
          this.$t('Each child gets to design a Budsie. You can surprise up to five kids in the same family!')
        ],
        [
          this.$t('Who approves the design?'),
          this.$t('We’ll email the link to a parent or guardian who can open the gift with the kids and approve each design.')
        ],
        [
          this.$t('Will the family pay anything?'),
          this.$t('You cover shipping and applicable sales tax on the finished Budsie when you buy the gift. The family just enters their shipping address. Import fees or VAT may apply outside the US.')
        ],
        [
          this.$t('How can we follow our Budsie?'),
          this.$t('The whole family can check in on their Budsie’s progress page. We’ll send updates from the workshop by email, too.')
        ]
      ];
    }
  }
});
</script>

<style lang="scss" scoped>
@import '../../components/gift-card-constructor/form';

.questions {
  margin: 64px auto;
  --expandable-section-title-font-size: 17px;
}
.title {
  --heading-padding: 0;
  --heading-title-color: #{$constructor-text};
  --heading-title-font-size: 2.75rem;
  --heading-title-font-weight: var(--font-bold);

  margin-bottom: 12px;
}
p {
  white-space: pre-line;
  margin: 0;
  font-size: 15px;
  line-height: 1.4;
  color: $constructor-muted;
}
@media (max-width: 767px) {
  .questions {
    --expandable-section-title-font-size: 15px;
  }
  .title {
    --heading-title-font-size: 2rem;
  }
}
.questions ::v-deep ._trigger {
  padding: 18px;
  border: 1px solid $constructor-border;
  border-radius: 8px;
  margin-top: 12px;
}
.questions ::v-deep ._chevron {
  display: none;
}
.questions ::v-deep ._trigger::after {
  content: '+';
  font-size: 20px;
}
.questions ::v-deep ._trigger[aria-expanded='true']::after {
  content: '−';
}
</style>
