import { nextTick, ref, type Ref } from "vue";

export function createTranscript(screen: Ref<HTMLElement | undefined>) {
  const transcript = ref("");
  let generation = 0;

  function append(text: string) {
    const viewport = screen.value;
    const scrollTop = viewport?.scrollTop ?? 0;
    const follow =
      viewport &&
      viewport.scrollHeight - viewport.clientHeight - scrollTop <= 2;
    const currentGeneration = generation;
    transcript.value += text;
    void nextTick(() => {
      if (
        follow &&
        generation === currentGeneration &&
        screen.value === viewport &&
        viewport.scrollTop === scrollTop
      ) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    });
  }

  function clear() {
    generation++;
    transcript.value = "";
  }

  return { transcript, append, clear };
}
