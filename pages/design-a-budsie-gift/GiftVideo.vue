<template>
  <div class="gift-video">
    <button type="button" class="reveal" aria-haspopup="dialog" @click="play">
      <BaseImage
        v-if="!compact"
        src="/assets/design-a-budsie-gift/reveal.png"
        :aspect-ratio="408 / 282"
        alt=""
      />
      <span class="play-label">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M3 1v14l12-7z" />
        </svg>
        {{ $t('Watch video') }}
      </span>
    </button>
    <dialog
      ref="dialog"
      :aria-label="$t('Budsies Character Creator').toString()"
      @click.self="close"
      @close="stop"
    >
      <button type="button" class="close-video" :aria-label="$t('Close').toString()" @click="close">
        ×
      </button>
      <video ref="video" :src="videoUrl" preload="none" controls playsinline />
    </dialog>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { BaseImage } from 'src/modules/budsies';
import { resolveStoryblokAssetUrl } from 'src/modules/vsf-storyblok-module';

export default defineComponent({
  name: 'GiftVideo',
  components: { BaseImage },
  props: {
    src: {
      type: String,
      default: 'https://a.storyblok.com/f/240095/x/aaabe90ca8/character-creator-video-horizontal-1920x1080-2026-12-02-2315.mp4'
    },
    compact: { type: Boolean, default: false }
  },
  setup (props) {
    const dialog = ref<HTMLDialogElement>();
    const video = ref<HTMLVideoElement>();
    const videoUrl = computed(() => resolveStoryblokAssetUrl(props.src));

    function play () {
      dialog.value.showModal();
      // Native controls remain available if the browser blocks playback.
      video.value.play().catch(() => {});
    }

    function stop () {
      video.value.pause();
      video.value.currentTime = 0;
    }

    return { dialog, video, videoUrl, play, stop, close: () => dialog.value.close() };
  }
});
</script>

<style lang="scss" scoped>
button {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
button:focus-visible {
  outline: 3px solid var(--gift-card-green);
  outline-offset: 4px;
}
.reveal {
  width: 100%;
}
.play-label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: fit-content;
  margin: 12px auto 0;
  padding: 11px 20px;
  border-radius: 24px;
  background: var(--gift-card-green);
  color: white;
  font: bold 16px/1.4 var(--font-family-primary);
}
.reveal:hover .play-label {
  background: #095930;
}
dialog {
  padding: 0;
  border: 0;
  margin: auto;
  width: min(94vw, 1080px);
  background: transparent;
}
dialog::backdrop {
  background: rgba(0, 0, 0, 0.8);
}
.close-video {
  margin-left: auto;
  width: 44px;
  height: 44px;
  font-size: 32px;
  color: white;
}
.close-video:focus-visible {
  outline-color: white;
  outline-offset: -3px;
}
video {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: calc(90vh - 44px);
  background: black;
}
</style>
