// ── what a browser tells of the machine and the user ──

// There is nobody's machine behind this: the answers are those of a desktop computer on which nothing is plugged in, stored or playing.
let device = null;
const inDevice = () => device ??= makeDevice();
lazily(inDevice, 'NavigatorUAData NetworkInformation MediaSession MediaMetadata CredentialsContainer Credential MediaCapabilities ReportingObserver TouchList Plugin MimeType');
// later: refuse bad define listed tagged handlers make n inFilms URL document EventTarget DOMException OF WAIT
function makeDevice() {
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); };
  const frozen = o => Object.freeze(o);
  const brands = (all) => frozen([['Chromium', '159'], ['Not/A)Brand', '8']].map(([brand, v]) => frozen({ brand, version: all ? `${v}.0.0.0` : v })));
  class NavigatorUAData {
    constructor(k) { secret(k); this[OF] = brands(); }
    get brands() { return this[OF]; }
    get mobile() { return false; }
    get platform() { return 'Linux'; }
    toJSON() { return { brands: this[OF], mobile: false, platform: 'Linux' }; }
    getHighEntropyValues(hints) {
      if (!Array.isArray(hints) && !(hints && typeof hints[Symbol.iterator] === 'function')) return Promise.reject(new TypeError('`getHighEntropyValues` takes a list of names'));
      const more = { architecture: 'x86', bitness: '64', formFactors: ['Desktop'], fullVersionList: brands(true), model: '', platformVersion: '', uaFullVersion: '159.0.0.0', wow64: false }, asked = [...hints].map(String);
      const out = this.toJSON();
      for (const k of Object.keys(more)) if (asked.includes(k)) out[k] = more[k];
      return Promise.resolve(Object.fromEntries(Object.entries(out).sort(([a], [b]) => a < b ? -1 : 1)));
    }
  }
  class NetworkInformation extends EventTarget {
    constructor(k) { secret(k); super(); }
    get effectiveType() { return '4g'; }
    get rtt() { return 50; }
    get downlink() { return 10; }
    get saveData() { return false; }
  }
  handlers(NetworkInformation.prototype, 'change');

  class MediaMetadata {
    constructor(o = {}) { this[OF] = { title: '', artist: '', album: '', artwork: frozen([]), chapterInfo: frozen([]) }; for (const k of ['title', 'artist', 'album', 'artwork']) if (o?.[k] !== undefined) this[k] = o[k]; }
    get chapterInfo() { return this[OF].chapterInfo; }
    get artwork() { return this[OF].artwork; }
    set artwork(v) {
      this[OF].artwork = frozen([...v].map(x => {
        if (x?.src === undefined) refuse('a picture needs a `src`');
        const url = URL.parse(String(x.src), document.baseURI);
        if (!url) refuse(`\`${x.src}\` is no address`);
        return frozen({ sizes: String(x.sizes ?? ''), src: url.href, type: String(x.type ?? '') });
      }));
    }
  }
  for (const k of ['title', 'artist', 'album']) define(MediaMetadata.prototype, k, { get() { return this[OF][k]; }, set(v) { this[OF][k] = String(v); }, enumerable: true, configurable: true });
  const ACTIONS = new Set('play pause previoustrack nexttrack seekbackward seekforward skipad stop seekto togglemicrophone togglecamera togglescreenshare hangup previousslide nextslide enterpictureinpicture voiceactivity'.split(' '));
  // There are no keys for media here, so no handler is ever called.
  class MediaSession {
    constructor(k) { secret(k); this[OF] = { metadata: null, state: 'none' }; }
    get metadata() { return this[OF].metadata; }
    set metadata(v) { if (v !== null && v !== undefined && !(v instanceof MediaMetadata)) refuse('`metadata` takes a `MediaMetadata`'); this[OF].metadata = v ?? null; }
    get playbackState() { return this[OF].state; }
    set playbackState(v) { v = String(v); if (v === 'none' || v === 'playing' || v === 'paused') this[OF].state = v; }
    setActionHandler(action, handler) { if (arguments.length < 2) refuse('an action and a handler were expected'); if (!ACTIONS.has(String(action))) refuse(`\`${action}\` is no action`); if (handler !== null && typeof handler !== 'function') refuse('the handler is no function'); }
    setPositionState(o) {
      if (o === undefined || o === null || !Object.keys(o).length) return;
      const { duration, position = 0, playbackRate = 1 } = o;
      if (duration === undefined || !(+duration >= 0) || !(+position >= 0) || +position > +duration || !Number.isFinite(+position) || !Number.isFinite(+playbackRate) || +playbackRate === 0) refuse('that is no position');
    }
    setMicrophoneActive() { return Promise.resolve(); }
    setCameraActive() { return Promise.resolve(); }
  }

  // Nothing is stored here, and there is no key to sign with.
  class Credential { constructor() { refuse('Illegal constructor'); } }
  class CredentialsContainer {
    constructor(k) { secret(k); }
    get(o) { return o?.publicKey ? Promise.reject(new DOMException('there is no key here', 'NotAllowedError')) : o?.password || o?.federated || o?.identity || o?.otp || o?.digital ? Promise.resolve(null) : Promise.reject(new DOMException('nothing was asked for', 'NotSupportedError')); }
    create(o) { return o?.publicKey ? Promise.reject(new DOMException('there is no key here', 'NotAllowedError')) : o?.password || o?.federated ? Promise.reject(new DOMException('nothing is stored here', 'NotSupportedError')) : Promise.reject(new DOMException('nothing was asked for', 'NotSupportedError')); }
    store() { return Promise.reject(new TypeError('`store` takes a credential')); }
    preventSilentAccess() { return Promise.resolve(); }
  }

  class MediaCapabilities {
    constructor(k) { secret(k); }
    decodingInfo(o) {
      const { type, video, audio } = o ?? {};
      if (type !== 'file' && type !== 'media-source' && type !== 'webrtc') return Promise.reject(new TypeError('`type` is `file`, `media-source` or `webrtc`'));
      if (!video && !audio) return Promise.reject(new TypeError('`video` or `audio` is needed'));
      const part = video ?? audio;
      if (part.contentType === undefined) return Promise.reject(new TypeError('`contentType` is needed'));
      // Only films in H.264 are shown, and no sound is heard.
      const yes = type === 'file' && !!video && /avc[13]\./.test(String(video.contentType)) && inFilms().can(String(video.contentType)) !== '';
      return Promise.resolve({ powerEfficient: false, smooth: yes, supported: yes, keySystemAccess: null });
    }
  }

  // Nothing is ever deprecated or stepped in on here, so there is never anything to report.
  class ReportingObserver {
    constructor(f) { if (typeof f !== 'function') refuse('a `ReportingObserver` takes a function'); }
    observe() {}
    disconnect() {}
    takeRecords() { return []; }
  }
  class TouchList { constructor() { refuse('Illegal constructor'); } }
  class Plugin { constructor() { refuse('Illegal constructor'); } }
  class MimeType { constructor() { refuse('Illegal constructor'); } }

  const all = { NavigatorUAData, NetworkInformation, MediaSession, MediaMetadata, CredentialsContainer, Credential, MediaCapabilities, ReportingObserver, TouchList, Plugin, MimeType };
  for (const C of Object.values(all)) tagged(listed(C));
  all.userAgentData = new NavigatorUAData(WAIT);
  all.connection = new NetworkInformation(WAIT);
  all.mediaSession = new MediaSession(WAIT);
  all.credentials = new CredentialsContainer(WAIT);
  all.mediaCapabilities = new MediaCapabilities(WAIT);
  return all;
}
