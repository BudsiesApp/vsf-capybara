<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div>
    <section class="hero">
      <div class="wrap">
        <h1>{{ $t('The Most Creative Holiday Gift for Kiddos this Christmas!') }}</h1>
        <div>
          <p>{{ $t('Your kiddo gets to dream up a character, draw it, and watch it come to life as a one-of-a-kind stuffed animal with the Budsies Character Creator Experience!') }}</p>
          <p>{{ $t('The surprise arrives by email on Christmas morning. A grown-up opens the link with your little artist. Once they create their masterpiece, we’ll make it and ship it out!') }}</p>
          <strong class="desktop">★★★★★ {{ $t('4.7 average rating · 200,000+ one-of-a-kind plushies made') }}</strong>
          <strong class="mobile">★★★★★ {{ $t('4.7 · 200,000+ plushies') }}</strong>
        </div>
        <img src="/assets/design-a-budsie-gift/artist.png" alt="">
      </div>
    </section>
    <slot />
    <h2 class="story-heading">{{ $t('HOW IT WORKS') }}</h2>
    <div class="wrap story">
      <section>
        <div>
          <h3>{{ $t('A Christmas morning surprise!') }}</h3>
          <p>{{ $t('We’ll email a parent or guardian a link to open with the kids on Christmas morning. See that little gift box on the screen? One tap and out pops your note, along with an invitation to design a real stuffed animal!') }}</p>
        </div>
        <img src="/assets/design-a-budsie-gift/reveal.png" :alt="$t('A gift for you! Tap the box to open it.').toString()">
      </section>
      <section class="creator">
        <img src="/assets/design-a-budsie-gift/creator.png" :alt="$t('This is Pip! He can fly with his stripy tail!').toString()">
        <div>
          <h3>{{ $t('Who will they dream up?') }}</h3>
          <p>{{ $t('Meet the Budsies Character Creator! Our animated guide helps your little artist dream up a character, pick a name, and tell us all about this new friend.') }}</p>
          <p>{{ $t('Then comes the drawing fun! With kid-friendly digital drawing tools, even little hands can create something amazing. Already have a favorite drawing? Upload it!') }}</p>
          <p><b>{{ $t('Wait… Pip flies with his tail?! Does he spin it like a helicopter?') }}</b></p>
        </div>
      </section>
      <section class="workshop">
        <div>
          <h3>{{ $t('How’s Pip coming along?') }}</h3>
          <p>{{ $t('Once a grown-up approves the design, it’s off to our workshop!') }}</p>
          <p>{{ $t('Has Pip made it to the workshop? Have we sewn on that stripy tail yet?') }}</p>
          <p>{{ $t('The whole family can check in on Pip’s progress page. We’ll send updates from the workshop by email, too.') }}</p>
        </div>
        <img src="/assets/design-a-budsie-gift/workshop.png" :alt="$t('Pip’s workshop diary: We’re sewing Pip!').toString()">
      </section>
      <section class="hug">
        <img src="/assets/design-a-budsie-gift/hug.jpg" :alt="$t('An original drawing and a handmade Budsie').toString()">
        <div>
          <h3>{{ $t('Imagine getting to hug someone you just made up!') }}</h3>
          <p>{{ $t('See that yellow horn? And the little blue dots in those big yellow eyes? One kid dreamed up every detail. Our artists brought it all to life by hand.') }}</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'GiftStory'
});
</script>

<style lang="scss" scoped>
.wrap { max-width: 960px; margin: auto; width: calc(100% - 32px); }
.hero {
  background: url('/assets/design-a-budsie-gift/decorations.png') center top / 1440px auto no-repeat,
    #10733e url('/assets/design-a-budsie-gift/background.png') center / cover;
  color: white;
  overflow: hidden;
  .wrap { display: grid; grid-template-columns: 1fr min(30%, 250px); align-content: center; min-height: 300px; padding: 38px 25px 20px 0; column-gap: 30px; }
  img { grid-area: 1 / 2 / 3; align-self: center; width: 100%; }
  h1 { margin: 0; font: bold 42px/1.35 Nunito, var(--font-family-primary); color: inherit; }
  p { margin: 8px 0; }
  p:first-of-type { font-size: 21px; }
  strong { color: #faeb63; }
  .mobile { display: none; }
}
.story-heading {
  margin-top: clamp(40px, 5vw, 80px);
  margin-bottom: 0;
  padding: clamp(18px, 2vw, 28px) 16px;
  text-align: center;
  font: bold clamp(26px, 4vw, 42px)/1.35 Nunito, var(--font-family-primary);
  color: white;
  background: #10733e;
}
.story {
  border-bottom: 1px solid #ddd;
  section { display: flex; justify-content: space-between; align-items: center; gap: 44px; margin: 40px 0; font-size: 18px; }
  h3 { font: bold 30px/1.35 Nunito, var(--font-family-primary); color: inherit; margin: 0; }
  p { margin: 12px 0 0; }
  img { max-width: 46%; }
  .creator { background: #e9f7fc; border-radius: 22px; padding: 36px; }
  .hug { background: #10733e; color: white; border-radius: 22px; padding: 28px; gap: 54px; font-size: 20px; }
  .hug h3 { font-size: 36px; }
  .hug img { width: 280px; border-radius: 17px; }
}
@media (max-width: 1280px) {
  .hero { background-size: 124% auto, cover; }
  .hero .wrap { width: 68%; }
  .hero h1 { font-size: 32px; }
}
@media (max-width: 767px) {
  .hero {
    background-image: url('/assets/design-a-budsie-gift/mobile.png'), url('/assets/design-a-budsie-gift/background.png');
    background-size: 100% auto, cover;
    .desktop { display: none; }
    .mobile { display: block; }
    .wrap { width: calc(100% - 32px); grid-template-columns: 1fr; gap: 0; padding: 39px 0 24px; text-align: center; }
    h1 { font-size: 21px; }
    p, p:first-of-type { font-size: 14px; }
    strong { font-size: 13px; }
    img { grid-area: 2 / 1; justify-self: center; width: min(72%, 270px); margin-top: 12px; }
  }
  .story {
    section, .hug { flex-direction: column; gap: 16px; font-size: 16px; margin: 28px 0; }
    .workshop, .hug { text-align: center; }
    h3, .hug h3 { font-size: 22px; }
    .creator, .hug { padding: 16px; }
    img { max-width: 100%; }
    .hug img { width: 220px; }
  }
}
</style>
