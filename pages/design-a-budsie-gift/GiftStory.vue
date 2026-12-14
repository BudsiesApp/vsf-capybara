<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div>
    <section class="hero">
      <div class="wrap">
        <div class="desktop">
          <h1>{{ $t('Let them dream up a Budsie!') }}</h1>
          <p>{{ $t('You know that kid who can fill a whole sketchbook in a week? Imagine giving them the chance to hug one of those drawings!') }}</p>
          <p>{{ $t('The surprise arrives by email on Christmas morning. A grown-up opens the link with your little artist. Once the design is approved, we’ll make and ship the Budsie.') }}</p>
          <strong>★★★★★ {{ $t('4.7 average rating · 200,000+ one-of-a-kind plushies made') }}</strong>
        </div>
        <div class="mobile">
          <h1>{{ $t('Dream it. Draw it.') }}<br>{{ $t('Hug it!') }}</h1>
          <p>{{ $t('A digital gift to open on Christmas. A real plushie we’ll ship after they design it!') }}</p>
          <strong>★★★★★ {{ $t('4.7 · 200,000+ plushies') }}</strong>
        </div>
        <img src="/assets/design-a-budsie-gift/artist.png" alt="">
      </div>
    </section>
    <div class="price">
      <div class="wrap">
        <strong>{{ total }} {{ formQuantity === 1 ? $t('per Budsie') : $t('Gift total') }}</strong>
        <span>{{ $t('Includes the Budsies Character Creator, a handmade Budsie, shipping and applicable sales taxes.') }}</span>
        <a href="#personalize">{{ $t('Personalize your gift') }} ↓</a>
      </div>
    </div>
    <div class="wrap story">
      <section>
        <div>
          <h2>{{ $t('A Christmas morning surprise!') }}</h2>
          <p>{{ $t('We’ll email a parent or guardian a link to open with the kids on Christmas morning. See that little gift box on the screen? One tap and out pops your note, along with an invitation to design a real stuffed animal!') }}</p>
        </div>
        <img src="/assets/design-a-budsie-gift/reveal.png" :alt="$t('A gift for you! Tap the box to open it.').toString()">
      </section>
      <section class="creator">
        <img src="/assets/design-a-budsie-gift/creator.png" :alt="$t('This is Pip! He can fly with his stripy tail!').toString()">
        <div>
          <h2>{{ $t('Who will they dream up?') }}</h2>
          <p>{{ $t('Your little artist can draw right on the screen as our animated guide talks through each step. Already have a favorite drawing? Upload it!') }}</p>
          <p>{{ $t('Then it’s time to pick a name and tell us all about this new friend!') }}</p>
          <p><b>{{ $t('Wait… Pip flies with his tail?! Does he spin it like a helicopter?') }}</b></p>
        </div>
      </section>
      <section class="workshop">
        <div>
          <h2>{{ $t('How’s Pip coming along?') }}</h2>
          <p>{{ $t('Has he made it to the workshop? Have we sewn on that stripy tail yet?') }}</p>
          <p>{{ $t('The whole family can check in on Pip’s progress page. We’ll send updates from the workshop by email, too.') }}</p>
        </div>
        <img src="/assets/design-a-budsie-gift/workshop.png" :alt="$t('Pip’s workshop diary: We’re sewing Pip!').toString()">
      </section>
      <section class="hug">
        <img src="/assets/design-a-budsie-gift/hug.jpg" :alt="$t('An original drawing and a handmade Budsie').toString()">
        <div>
          <h2>{{ $t('Imagine getting to hug someone you just made up!') }}</h2>
          <p>{{ $t('See that yellow horn? And the little blue dots in those big yellow eyes? One kid dreamed up every detail. Our artists brought it all to life by hand.') }}</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'GiftStory',
  props: { total: { type: String, required: true }, formQuantity: { type: Number, required: true } }
});
</script>

<style lang="scss" scoped>
.wrap { max-width: 960px; margin: auto; width: calc(100% - 32px); }
.hero {
  background: url('/assets/design-a-budsie-gift/decorations.png') center top / 1440px auto no-repeat,
    #10733e url('/assets/design-a-budsie-gift/background.png') center / cover;
  color: white;
  overflow: hidden;
  .wrap { display: flex; align-items: center; justify-content: space-between; min-height: 300px; padding: 38px 25px 12px 0; gap: 30px; }
  img { width: 250px; }
  h1 { margin: 0; font: bold 42px/1.35 Nunito, var(--font-family-primary); color: inherit; }
  p { margin: 8px 0; }
  p:first-of-type { font-size: 21px; }
  strong { color: #faeb63; }
  .mobile { display: none; }
}
.price {
  background: #f1f8e8;
  .wrap { display: flex; align-items: center; gap: 32px; min-height: 84px; }
  strong, a { color: #10733e; white-space: nowrap; font-weight: bold; }
  strong { font-size: 22px; }
  a { text-decoration: underline; font-size: 18px; }
}
.story {
  border-bottom: 1px solid #ddd;
  section { display: flex; justify-content: space-between; align-items: center; gap: 44px; margin: 40px 0; font-size: 18px; }
  h2 { font: bold 30px/1.35 Nunito, var(--font-family-primary); color: inherit; margin: 0; }
  p { margin: 12px 0 0; }
  img { max-width: 46%; }
  .creator { background: #e9f7fc; border-radius: 22px; padding: 36px; }
  .hug { background: #10733e; color: white; border-radius: 22px; padding: 28px; gap: 54px; font-size: 20px; }
  .hug h2 { font-size: 36px; }
  .hug img { width: 280px; border-radius: 17px; }
}
@media (max-width: 1280px) {
  .hero { background-size: 124% auto, cover; }
  .hero .wrap { width: 68%; }
  .hero img { width: 30%; }
  .hero h1 { font-size: 32px; }
}
@media (max-width: 767px) {
  .hero {
    background-image: url('/assets/design-a-budsie-gift/mobile.png'), url('/assets/design-a-budsie-gift/background.png');
    background-size: 100% auto, cover;
    .desktop { display: none; }
    .mobile { display: block; width: 52%; }
    .wrap { width: calc(100% - 32px); min-height: 251px; gap: 0; padding: 39px 0 24px; }
    h1 { font-size: 21px; }
    p:first-of-type { font-size: 14px; }
    strong { font-size: 13px; }
    img { width: 56%; margin-right: -9%; }
  }
  .price .wrap { flex-direction: column; gap: 6px; padding: 12px 0; text-align: center; font-size: 14px; }
  .price strong { font-size: 18px; }
  .price a { font-size: 16px; }
  .story {
    section, .hug { flex-direction: column; gap: 16px; font-size: 16px; margin: 28px 0; }
    .workshop, .hug { text-align: center; }
    h2, .hug h2 { font-size: 22px; }
    .creator, .hug { padding: 16px; }
    img { max-width: 100%; }
    .hug img { width: 220px; }
  }
}
</style>
