<template>
  <section class="questions">
    <h2>{{ $t('Gift questions') }}</h2>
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
import MExpandableSection from 'theme/components/molecules/m-expandable-section.vue';

export default defineComponent({
  name: 'GiftQuestions',
  components: { MExpandableSection },
  computed: {
    questions () {
      return [
        [this.$t('What arrives on Christmas Day?'), this.$t('A digital gift to unwrap! We’ll email a parent or guardian a link to open with the kids.\n\nThere’s no package coming just yet. Once your little artist finishes the design and a grown-up gives us the go-ahead, we’ll make and ship the Budsie.')],
        [this.$t('What do we need to start creating?'), this.$t('Open the gift link with your little artist. They can draw right on the screen or upload a favorite drawing.')],
        [this.$t('Do we have to finish on Christmas Day?'), this.$t('No! Christmas morning is for opening the gift. Your little artist can design their Budsie later.')],
        [this.$t('Does my child need a drawing?'), this.$t('Your little artist can draw right on the screen as our animated guide talks through each step. Already have a favorite drawing? Upload it!')],
        [this.$t('Can I give this to siblings?'), this.$t('Each child gets to design a Budsie. You can surprise up to five kids in the same family!')],
        [this.$t('Who approves the design?'), this.$t('We’ll email the link to a parent or guardian who can open the gift with the kids and approve each design.')],
        [this.$t('Will the family pay anything?'), this.$t('Shipping and applicable sales taxes are included. Additional import fees or VAT may apply outside the US.')],
        [this.$t('How can we follow our Budsie?'), this.$t('The whole family can check in on their Budsie’s progress page. We’ll send updates from the workshop by email, too.')]
      ];
    }
  }
});
</script>

<style lang="scss" scoped>
.questions { margin: 64px auto; }
h2 { font: bold clamp(26px, 4vw, 42px)/1.35 Nunito, var(--font-family-primary); margin-bottom: 12px; }
p { white-space: pre-line; margin: 0; }
.questions ::v-deep ._trigger { padding: 18px; border: 1px solid #bababa; border-radius: 8px; margin-top: 12px; }
.questions ::v-deep ._chevron { display: none; }
.questions ::v-deep ._trigger::after { content: '+'; font-size: 20px; }
.questions ::v-deep ._trigger[aria-expanded=true]::after { content: '−'; }
</style>
