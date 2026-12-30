// ── speech ──

// There are no voices here: `getVoices` has none, and what is to be said ends in an `error`, as in a browser without them.
let talk = null;
const inSpeech = () => talk ??= makeTalk();
lazily(inSpeech, 'SpeechSynthesis SpeechSynthesisUtterance SpeechSynthesisVoice SpeechSynthesisEvent SpeechSynthesisErrorEvent');
n.pair(G, 'speechSynthesis', () => inSpeech().one, v => define(G, 'speechSynthesis', { value: v, writable: true, enumerable: true, configurable: true }));
function makeTalk() {
  const SAID = Symbol(), within = (v, lo, hi) => Math.fround(Math.min(hi, Math.max(lo, finite(v))));
  class SpeechSynthesisVoice { constructor() { refuse('Illegal constructor'); } }
  class SpeechSynthesisUtterance extends EventTarget {
    constructor(text = '') { super(); this[SAID] = { text: String(text), lang: '', voice: null, volume: 1, rate: 1, pitch: 1 }; }
    get text() { return this[SAID].text; }
    set text(v) { this[SAID].text = String(v); }
    get lang() { return this[SAID].lang; }
    set lang(v) { this[SAID].lang = String(v); }
    get voice() { return this[SAID].voice; }
    set voice(v) { if (v != null) refuse('that is no voice'); this[SAID].voice = null; }
    get volume() { return this[SAID].volume; }
    set volume(v) { this[SAID].volume = within(v, 0, 1); }
    get rate() { return this[SAID].rate; }
    set rate(v) { this[SAID].rate = within(v, 0.1, 10); }
    get pitch() { return this[SAID].pitch; }
    set pitch(v) { this[SAID].pitch = within(v, 0, 2); }
  }
  handlers(SpeechSynthesisUtterance.prototype, 'start end error pause resume mark boundary');
  class SpeechSynthesisEvent extends Event {
    constructor(type, o) {
      super(type, o); if (!(o?.utterance instanceof SpeechSynthesisUtterance)) refuse('it takes an `utterance`');
      this[SAID] = { utterance: o.utterance, charIndex: o.charIndex >>> 0, charLength: o.charLength >>> 0, elapsedTime: +(o.elapsedTime ?? 0), name: String(o.name ?? '') };
    }
    get utterance() { return this[SAID].utterance; }
    get charIndex() { return this[SAID].charIndex; }
    get charLength() { return this[SAID].charLength; }
    get elapsedTime() { return this[SAID].elapsedTime; }
    get name() { return this[SAID].name; }
  }
  class SpeechSynthesisErrorEvent extends SpeechSynthesisEvent {
    constructor(type, o) { super(type, o); if (o.error === undefined) refuse('it takes an `error`'); this[SAID].error = String(o.error); }
    get error() { return this[SAID].error; }
  }
  class SpeechSynthesis extends EventTarget {
    constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); super(); }
    get pending() { return false; }
    get speaking() { return false; }
    get paused() { return false; }
    getVoices() { return []; }
    speak(u) {
      if (!(u instanceof SpeechSynthesisUtterance)) refuse('`speak` takes a `SpeechSynthesisUtterance`');
      n.missing('speech (`speechSynthesis.speak`)');
      const error = hasActed() ? 'synthesis-unavailable' : 'not-allowed';
      setTimeout(() => fire(u, 'error', { utterance: u, error }, SpeechSynthesisErrorEvent), 0);
    }
    cancel() {}
    pause() {}
    resume() {}
  }
  handlers(SpeechSynthesis.prototype, 'voiceschanged');
  const all = { SpeechSynthesis, SpeechSynthesisUtterance, SpeechSynthesisVoice, SpeechSynthesisEvent, SpeechSynthesisErrorEvent };
  for (const C of Object.values(all)) tagged(listed(C));
  all.one = new SpeechSynthesis(WAIT);
  return all;
}
