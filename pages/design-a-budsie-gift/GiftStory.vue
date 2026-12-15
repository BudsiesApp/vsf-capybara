<template>
  <!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
  <div>
    <section class="hero">
      <div class="wrap">
        <h1>{{ $t('The Most Creative Holiday Gift for Kiddos this Christmas!') }}</h1>
        <div>
          <p>{{ $t('Your kiddo gets to dream up a character, draw it, and watch it come to life as a one-of-a-kind stuffed animal with the Budsies Character Creator Experience!') }}</p>
          <p>{{ $t('The surprise arrives by email on Christmas morning. A grown-up opens the link with your little artist. Once they create their masterpiece, we’ll make it and ship it out!') }}</p>
          <strong class="desktop"><span aria-hidden="true">★★★★★</span> {{ $t('4.7 average rating · 200,000+ one-of-a-kind plushies made') }}</strong>
          <strong class="mobile">★★★★★ {{ $t('4.7 · 200,000+ plushies') }}</strong>
        </div>
        <img src="/assets/design-a-budsie-gift/artist.png" alt="">
      </div>
    </section>
    <slot />
    <h2 class="story-heading">{{ $t('How it works') }}</h2>
    <div class="wrap story">
      <section>
        <div>
          <h3>{{ $t('A Christmas morning surprise!') }}</h3>
          <p>{{ $t('We’ll email a parent or guardian a link to open with the kids on Christmas morning. See that little gift box on the screen? One tap and out pops your note, along with an invitation to design a real stuffed animal!') }}</p>
        </div>
        <GiftVideo />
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
import GiftVideo from './GiftVideo.vue';

export default defineComponent({
  name: 'GiftStory',
  components: { GiftVideo }
});
</script>

<style lang="scss" scoped>
.wrap { max-width: 960px; margin: auto; width: calc(100% - 32px); }
.hero {
  background: #10743c url('../../assets/giftcards/christmas/hero-deco-desktop.avif') center top / min(100%, 90rem) auto no-repeat;
  color: white;
  overflow: hidden;
  .wrap { display: grid; grid-template-columns: 1fr min(33%, 270px); align-content: center; width: 66%; padding: 64px 0 28px; column-gap: 24px; }
  img { grid-area: 1 / 2 / 3; align-self: center; width: 100%; }
  font-size: 15px;
  h1 { margin: 0; font: bold clamp(28px, 2.75vw, 40px)/1 var(--font-family-primary); color: inherit; text-wrap: balance; }
  p { margin: 10px 0; }
  p:first-of-type { font-size: 20px; }
  strong { font-weight: bold; text-wrap: balance; }
  .desktop span, .mobile { color: #faeb63; }
  .mobile { display: none; }
}
.story-heading {
  margin-top: clamp(40px, 5vw, 80px);
  margin-bottom: 0;
  padding: clamp(18px, 2vw, 28px) 16px;
  text-align: center;
  font: bold 40px/1 var(--font-family-primary);
  color: white;
  background: #10733e;
}
.story {
  border-bottom: 1px solid #ddd;
  section { display: flex; justify-content: space-between; align-items: center; gap: 44px; margin: 32px 0; }
  h3 { font: bold 24px/1.2 var(--font-family-primary); color: inherit; margin: 0; }
  p { margin: 12px 0 0; }
  b { font-weight: bold; }
  img, .gift-video { max-width: min(46%, 360px); }
  .creator { background: #e9f7fc; border-radius: 22px; padding: 36px; }
  .creator img { max-width: min(46%, 340px); }
  .hug { background: #10733e; color: white; border-radius: 22px; padding: 28px; gap: 54px; }
  .hug img { width: 280px; border-radius: 17px; }
}
@media (max-width: 1199px) {
  .hero {
    background-image: url('../../assets/giftcards/christmas/hero-deco-mobile.avif');
    background-size: 50% auto;
    background-repeat: repeat-x;
    background-position: left top;
    .wrap { width: calc(100% - 64px); }
  }
}
@media (max-width: 767px) {
  .hero {
    background-size: 100% auto;
    .desktop { display: none; }
    .mobile { display: block; font-size: 14px; }
    .wrap { width: calc(100% - 32px); grid-template-columns: 1fr; gap: 0; padding: max(64px, 13vw) 0 24px; text-align: center; }
    p:first-of-type { font-size: 15px; }
    img { grid-area: 2 / 1; justify-self: center; width: min(72%, 270px); margin-top: 12px; }
  }
  .story-heading { font-size: 28px; }
  .story {
    section, .hug { flex-direction: column; gap: 16px; font-size: 15px; margin: 24px 0; }
    .workshop, .hug { text-align: center; }
    h3 { font-size: 20px; }
    .creator, .hug { padding: 16px; }
    img { max-width: 100%; }
    .gift-video, .creator img { max-width: 90%; }
    .hug img { width: 220px; }
  }
}
</style>
