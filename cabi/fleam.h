/* Fleam, an HTML and CSS renderer, for C and everything that can call C.

   One handle holds one page at a time and the fonts for it. Fleam reads no files and makes no network calls:
   the host hands over HTML, fonts, style sheets and pictures as bytes, and fleam copies what it keeps.

       uint64_t l = fleam_open();
       fleam_add_font(l, font, font_len);
       fleam_load(l, html, html_len, 1200, 900);
       fleam_draw(l, 0, 900, pixels, 1200 * 900 * 4);
       fleam_close(l);

   Every call answers 0 or false when it could not do what was asked, also for a handle that is closed, made
   up, or in use on another thread. Different handles can be used on different threads at the same time.

   If something goes wrong inside fleam, the call answers 0 and that handle does nothing any more: close it and
   open another. fleam_last_trap_code() is then not 0 on this thread, and fleam_last_trap_msg() says what
   happened. Running out of stack does end the process: a page that is nested as deep as fleam allows takes 2 MB
   of it, an ordinary page less than 200 KB. For pages you did not write, call fleam on a thread with 4 MB or
   more; what a system gives extra threads by itself can be as little as 128 KB.

   Memory, with glibc: the first time fleam needs a piece of 128 KB or more, and only while the process has one thread, the runtime
   it is built with calls mallopt() to keep pieces of up to 32 MB in the heap. That holds for the whole process. It is a little quicker,
   but large pages then take more: mallopt(M_MMAP_THRESHOLD, 524288) and mallopt(M_TRIM_THRESHOLD, 2097152) after the first font was
   added took 3 to 23% off the peak of the command line on seven saved sites. With MALLOC_MMAP_THRESHOLD_ in the environment the runtime
   leaves it alone. */
#ifndef FLEAM_ABI_H
#define FLEAM_ABI_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* 1. Goes up when a call changes in a way a host has to know about. */
uint32_t fleam_version(void);

/* A new handle, or 0. */
uint64_t fleam_open(void);
bool fleam_close(uint64_t handle);

/* An OpenType or TrueType file (.otf, .ttf) for every page, also packed as WOFF or WOFF2; of a collection (.ttc, .otc) the first
   font. Fonts stay when another page is loaded. Without any, letters are left out and take half their size. */
bool fleam_add_font(uint64_t handle, const uint8_t *data, size_t len);
/* The font with that number in a collection, 0 being the first. A file that was handed over before is held once. */
bool fleam_add_font_at(uint64_t handle, const uint8_t *data, size_t len, uint32_t index);
/* The fonts in a file, in the order of those numbers: [{"family":"..","style":".."}], [] when it is no font file. In UTF-8 without a 0 at the
   end; answers its length, and writes nothing when `out` is too small. No handle is needed. */
uint64_t fleam_font_names(const uint8_t *data, size_t len, uint8_t *out, size_t out_len);

/* Whether the page has emoji that no font shows. A font for those (NotoColorEmoji.ttf) is large and most pages do without: a host can wait for
   this, hand one over then, and ask for its answers again. */
bool fleam_needs_emoji(uint64_t handle);

/* The characters of the page's text for which none of its fonts has a letter, in UTF-8 without a 0 at the end: each once, sorted, at most 200,
   without emoji, white space, controls and private use. A host can hand over a font that has them and ask for its answers again. Answers the
   length, 0 when nothing lacks or fonts of the page are still to come, and writes nothing when `out` is too small. */
uint64_t fleam_lacks(uint64_t handle, uint8_t *out, size_t len);

/* Takes a page, in UTF-8, UTF-16 with its mark or any encoding of the web that it names itself (a name nobody knows is passed over), and a window in CSS pixels, from 1 to 100000 each way. It replaces the page before it
   and its files. */
bool fleam_load(uint64_t handle, const uint8_t *html, size_t len, double width, double height);
bool fleam_resize(uint64_t handle, double width, double height);

/* The bytes of a file by the name the page uses, see FLEAM_FILES: a style sheet, a font of the page, or a picture (PNG,
   JPEG, GIF, WebP, AVIF, BMP, QOI, SVG). With no bytes at all it says that there is no such file. False when they are nothing
   fleam reads. */
bool fleam_add_file(uint64_t handle, const uint8_t *name, size_t name_len, const uint8_t *data, size_t len);

enum {
    /* ["site.css","https://..."]: the files the page asks for and was not given yet. A style sheet can ask for more, so
       ask again after handing over what is in the list, until it is empty. The window counts too, by `srcset` and
       `@media`: ask again after fleam_resize. */
    FLEAM_FILES = 1,
    /* {"problems":[...],"findings":[...]}: what the page asks for that will not work, and text that is cut
       off, sticks out or is hard to read, with source lines and the declarations behind it. */
    FLEAM_REPORT = 2,
    /* The same, and "boxes": where every element is and which rules count on it. */
    FLEAM_BOXES = 3,
    /* {"elements":[...],"problems":[...]}: the computed style of every element. */
    FLEAM_STYLES = 4,
    /* The page for somebody who does not see it: a line for every heading, link, field and so on, as `- link "Home" @12 url=/`, further
       in when it is in another one. The number is that of the element, as in FLEAM_BOXES; on a live page it stays with the element. Text, not JSON. */
    FLEAM_NAMES = 12
};

/* Writes an answer as JSON in UTF-8, without a 0 at the end, and returns its length in bytes. When `out` is too
   small nothing is written: call it with NULL and 0 to learn the length, then again with room for it. */
uint64_t fleam_ask(uint64_t handle, uint32_t what, uint8_t *out, size_t len);

/* Scrolls to `y` pixels down: boxes with `position: fixed` or `sticky` move along, everything else keeps its place on
   the page. It goes no further than the page does and answers how far it went, so to draw what is in the window:
   fleam_draw(l, (uint32_t)fleam_scroll(l, y), height, ...). Loading a page, changing the window and adding fonts or
   files start at the top again. */
double fleam_scroll(uint64_t handle, double y);

/* How far down the page goes in pixels, and no less than the window. */
uint32_t fleam_height(uint64_t handle);

/* Draws `rows` rows from `top` pixels down, as wide as the window: 4 bytes a pixel, red, green, blue and alpha,
   which is always 255. `len` has to be width * rows * 4, the width rounded down. */
bool fleam_draw(uint64_t handle, uint32_t top, uint32_t rows, uint8_t *out, size_t len);

/* Pages that run their scripts have handles of their own, made by fleam_live_open and used with these calls only. Nothing
   happens by itself: the host says what time it is, what the pointer and the keys do, and fetches what the page asks for.
   The same calls in the same order give the same page. Times are in milliseconds since the page was opened, places in CSS
   pixels in the window. In short:

       uint64_t l = fleam_live_open();
       fleam_live_add_font(l, font, font_len);
       fleam_live_load(l, html, html_len, url, url_len, 1200, 900);
       for (;;) {
           double next = fleam_live_run(l, now());        // does what is due
           // FLEAM_ASKS: fetch each, and hand it over with fleam_live_answer when it is there
           // FLEAM_SAID: the console
           if (fleam_live_turn(l) != turn) fleam_live_draw(l, fleam_live_top(l), 900, pixels, len);
           // wait until `next` or until something happens, and pass that on
       }

   A script that goes on for too long is stopped, and that is said. */
uint64_t fleam_live_open(void);
bool fleam_live_close(uint64_t handle);
bool fleam_live_add_font(uint64_t handle, const uint8_t *data, size_t len);
bool fleam_live_add_font_at(uint64_t handle, const uint8_t *data, size_t len, uint32_t index);
bool fleam_live_needs_emoji(uint64_t handle);
/* fleam_lacks, for the page and its frames. */
uint64_t fleam_live_lacks(uint64_t handle, uint8_t *out, size_t len);

/* What random numbers start from. Without it they are the same every time. Before fleam_live_load. They are not fit for
   keys and secrets: see fleam_live_chance. */
bool fleam_live_seed(uint64_t handle, uint64_t seed);

/* What `crypto` makes keys and random values from: at least 32 bytes that nobody can guess, as `getrandom` gives them.
   Before fleam_live_load. Any host that opens pages from the web has to call this: without it the keys and tokens such a
   page makes can be guessed, and a page that makes a key is told of in FLEAM_SAID. False when these are too few. */
bool fleam_live_chance(uint64_t handle, const uint8_t *bytes, size_t len);

/* Whether transitions and animations move with the time, as they do unless this says otherwise; then fleam_live_run asks to
   be called again every 16 ms while something moves. Without motion the page is told so (`prefers-reduced-motion: reduce`),
   and all that would move stands where it ends. Stays that way for the pages that follow. */
bool fleam_live_motion(uint64_t handle, bool on);
/* What time it is when the page is opened, in milliseconds since 1970, for `Date`. Without it that is the start of
   25 December 2025. Before fleam_live_load. */
bool fleam_live_starts(uint64_t handle, double date);
/* The time zone its clocks are in, by a name of the IANA database such as `Europe/Amsterdam`. Without it that is Greenwich,
   so that a page is the same on every machine. False when there is no such zone. Before fleam_live_load; stays that way for
   the pages that follow. */
bool fleam_live_zone(uint64_t handle, const uint8_t *name, size_t len);

/* What the page may do with windows of its own (`window.open`, links with a `target`), none without this: `most` says how many may be open
   at a time, `alone` that those which cannot reach back to the page (`noopener`, as nearly all links with `target=_blank`) are to be
   opened here as well, and `unasked` that nobody has to have pressed something first. What is not opened here comes as `go` with `open`.
   Windows share the scripts and the clock of the page: fleam_live_run and FLEAM_ASKS are for all of them at once. */
bool fleam_live_popups(uint64_t handle, uint32_t most, bool alone, bool unasked);

/* What FLEAM_KEPT gave at the last visit to the same site. Before fleam_live_load. */
bool fleam_live_keep(uint64_t handle, const uint8_t *kept, size_t len);

/* For a host with a jar of cookies of its own: those that scripts may see, in place of all there were. A line for each, its parts with tabs
   between them: the host it is for, 1 when those under that get it too, the path, 1 when it is for safe connections only, when it ends in ms
   (empty: with the session), `lax`, `strict` or `none`, the name, the value. Leave out what is `HttpOnly`. Before fleam_live_load, and again
   when some changed. What scripts do to them comes in FLEAM_COOKIES. */
bool fleam_live_cookies(uint64_t handle, const uint8_t *cookies, size_t len);

/* Takes a page, the address it came from, and a window. Its scripts start right away. Fonts stay. */
bool fleam_live_load(uint64_t handle, const uint8_t *html, size_t len, const uint8_t *url, size_t url_len, double width, double height);
bool fleam_live_resize(uint64_t handle, double width, double height);

/* Does all that is due at this time, and answers when there is something again: -1 when nothing waits but for the host,
   -2 when the handle is of no use. */
double fleam_live_run(uint64_t handle, double now);

enum {
    /* [{"id":1,"kind":"file","url":"https://...","method":"GET","headers":"","from":"https://...","window":0,"body":""}]: what the page wants fetched since
       the last time, `headers` as lines of `name: value` and `body` in base64. `from` is the origin of the window that asks: fleam does not
       look whether another site allows it to read the answer (CORS), that is up to the host. `window` is the window it came from, as in
       FLEAM_WINDOWS. Kinds are `file` (a sheet, font or picture),
       `script`, `module`, `frame` (the page in an `<iframe>`), `page` (that of a window the page opened) and `fetch`; each wants a fleam_live_answer. A page with a script
       that waits for an answer is loaded anew once it is there, and asks for its files a second time: keep them. `paste` wants an answer too:
       a script wants to read the clipboard: hand over what is on it with fleam_live_hand, then answer with status 200 and
       nothing else, or with status 403 when it may not.
       `socket` (a `WebSocket`) and `stream` (an `EventSource`) want a line that stays open, and hear of it by fleam_live_feed; a host that
       has none answers with status 0. For such a line come `send`, with `method` `text` or `bytes` and what to send in `body`, and `shut`, with a
       code in `method`, or none, and the reason in `body`: both with the `id` of the line, and without an answer of their own.
       `go` does not: the page wants to go to that address, with `method` saying how: `get`, `replace`, `reload`, `back`, `open`,
       `forward`, `download` or `post`; `back` and `forward` have in `body` by how many pages. With `asks: leave` in `headers` somebody should be asked
       first whether to leave the page. With `window` a window was opened, its number in `window` and its name in `body`, and with `close` one was
       closed, or the page itself wants to be (0). With `copy` the page puts text on the clipboard, which stands in `url`, and as HTML,
       when it has that too, in `body`. With `download` the name a link gives stands in `body`: it is the page's word, so take no path from it.
       Only when they say something there are `referrer` (the address of who asks) and `policy`, by which `referer` is worked out again when a
       request is sent on, and for a `fetch` its `mode` (`no-cors`, `same-origin`), `redirect` (`error`, `manual`) and `credentials` (`omit`: no
       cookies at all; `include`: the page wants them for other origins too; else for its own origin only). Nothing when there is none. */
    FLEAM_ASKS = 5,
    /* [{"kind":"log","text":"..."}]: the console since the last time, errors, and what a script used that is not there. */
    FLEAM_SAID = 6,
    /* The address of the page, which a script can change, and the page as HTML: plain text, no JSON. */
    FLEAM_ADDRESS = 7,
    FLEAM_MARKUP = 8,
    /* What the last fleam_live_script came to, as plain text. */
    FLEAM_RESULT = 9,
    /* {"cursor":"pointer","menu":false,"keyboard":"","enter":""}: what the page would like now, worked out each time. How the pointer
       looks, by the names of CSS; whether the right button or the menu key was pressed and the page has no menu of its own for it; what
       keys someone needs who types on the screen (`text`, `email`, `tel`, `url`, `search`, `decimal`, `numeric`, or `none` when the page has
       its own; empty when nobody types), and what their Enter should say (`go`, `send` .. or empty). */
    FLEAM_HINTS = 10,
    /* What the site keeps for the next visit, `localStorage` and `indexedDB`, as one text to put away and to hand back with
       fleam_live_keep. Nothing when it keeps nothing. */
    FLEAM_KEPT = 11,
    /* [{"id":0,"opener":0,"name":"","url":"https://...","title":"","w":1200,"h":900}]: the page itself, which is 0, and the windows it opened. */
    FLEAM_WINDOWS = 13,
    /* {"moved":60,"areas":[[0,840,1200,60]],"why":""}: what the last fleam_live_redraw did. */
    FLEAM_REDRAWN = 14,
    /* [{"url":"https://...","cookie":"a=1; path=/; samesite=lax"}]: what scripts did to cookies since the last time, after fleam_live_cookies was
       called once: the address of the page, and the cookie as `Set-Cookie` has it. Whether it is taken is up to the host. */
    FLEAM_COOKIES = 15
};

/* As fleam_ask, with FLEAM_REPORT, FLEAM_BOXES and those above. */
uint64_t fleam_live_ask(uint64_t handle, uint32_t what, uint8_t *out, size_t len);

/* What came back for an `id`: the status of HTTP, 0 when nothing came; the headers as lines of `name: value`; the bytes; and
   the address it came from in the end. */
bool fleam_live_answer(uint64_t handle, uint32_t id, uint32_t status, const uint8_t *headers, size_t headers_len, const uint8_t *body, size_t len, const uint8_t *url, size_t url_len);

/* News of a line that was asked for by a `socket` or `stream`, under its `id`. FLEAM_OPEN: with the protocol that was chosen, or for a `stream` with the
   status and then the headers, each on a line of its own. FLEAM_TEXT and FLEAM_BYTES: a message, or for a `stream` the bytes that came, cut anywhere.
   FLEAM_CLOSE: with the code and the reason (`1000 bye`), or nothing when it broke; a page asks for a `stream` again after that by itself. */
enum { FLEAM_OPEN = 0, FLEAM_TEXT = 1, FLEAM_BYTES = 2, FLEAM_CLOSE = 3 };
bool fleam_live_feed(uint64_t handle, uint32_t id, uint32_t what, const uint8_t *data, size_t len);

enum { FLEAM_MOVE = 0, FLEAM_DOWN = 1, FLEAM_UP = 2, FLEAM_LEAVE = 3 };
enum { FLEAM_CONTROL = 1, FLEAM_SHIFT = 2, FLEAM_ALT = 4, FLEAM_META = 8 };

/* The pointer; `button` is 0 for the left one, 1 for the middle and 2 for the right. */
bool fleam_live_pointer(uint64_t handle, uint32_t kind, double x, double y, uint32_t button, uint32_t mods);
/* A finger on the screen, with any number that stays the same as long as it is there. FLEAM_LEAVE when it is taken away from the page. A tap is
   a press of the left button as well, and a finger that moves scrolls, unless the page wants otherwise. */
bool fleam_live_touch(uint64_t handle, uint32_t kind, uint32_t id, double x, double y, uint32_t mods);
bool fleam_live_wheel(uint64_t handle, double x, double y, double dx, double dy, uint32_t mods);

/* A key goes down or up; `key` and `code` as in KeyboardEvent, `code` may be empty. True when the page did something with it. */
bool fleam_live_key(uint64_t handle, bool down, const uint8_t *key, size_t key_len, const uint8_t *code, size_t code_len, uint32_t mods, bool again);
/* Text that did not come from one key: pasted, or put together by an input method. */
bool fleam_live_text(uint64_t handle, const uint8_t *text, size_t len);

/* Something for the next fleam_live_paste, for the answer to `paste`, or for what fleam_live_drag brings: text of a `kind` such as `text/plain` or `text/html`, in UTF-8, or with a `name` a
   file of that kind. Call it once for each. */
bool fleam_live_hand(uint64_t handle, const uint8_t *kind, size_t kind_len, const uint8_t *name, size_t name_len, const uint8_t *data, size_t len);
/* Pastes what was handed over, as control and V do; fleam_live_key does not do so by itself and answers false for it. The page
   hears of it first. True when something was done with it. */
bool fleam_live_paste(uint64_t handle);
/* Something from outside, given with fleam_live_hand, is dragged over the page: FLEAM_MOVE for every place on the way, then FLEAM_UP
   when it is let go or FLEAM_LEAVE when it goes away again. Answers with what letting go there does, or has done. What is dragged
   from the page itself goes by fleam_live_pointer, and fleam_live_draw shows it under the pointer. */
enum { FLEAM_NOTHING = 0, FLEAM_COPY = 1, FLEAM_CARRY = 2, FLEAM_LINK = 3 };
uint32_t fleam_live_drag(uint64_t handle, uint32_t kind, double x, double y, uint32_t mods);

/* Which window all other calls are about from now on: what is drawn and asked about, and where the pointer and the keys go. False when it is not there.
   Once that window closes it is the page itself again. */
bool fleam_live_look(uint64_t handle, uint32_t window);
/* Closes a window the page opened, as when somebody presses its cross. */
bool fleam_live_shut(uint64_t handle, uint32_t window);
/* Whether the page can go without somebody being asked first (`beforeunload`). */
bool fleam_live_may_leave(uint64_t handle);
/* The page is about to go, and hears so. After this ask for FLEAM_KEPT, send what FLEAM_ASKS still has, and close the handle. */
bool fleam_live_leave(uint64_t handle);

/* Runs a script as if it stood on the page. What it comes to is in FLEAM_RESULT; when it goes wrong that is empty and FLEAM_SAID
   has the error. */
bool fleam_live_script(uint64_t handle, const uint8_t *src, size_t len);

/* Scrolls the window to `y` and answers how far it went; scripts can scroll too, so ask for the top before drawing. */
double fleam_live_scroll(uint64_t handle, double y);
uint32_t fleam_live_top(uint64_t handle);
uint32_t fleam_live_height(uint64_t handle);

/* A number that is another one when the page may look different. */
uint64_t fleam_live_turn(uint64_t handle);
/* As fleam_draw. */
bool fleam_live_draw(uint64_t handle, uint32_t top, uint32_t rows, uint8_t *out, size_t len);
/* As fleam_live_draw, for a host that kept the picture it got the last time: `out` still holds that one, and `number` is what this
   call answered then, 0 for none. Only what changed is drawn: FLEAM_REDRAWN says by how many rows the picture was moved up (down
   when below 0), as the window was scrolled, and which areas of `out` (x, y, width, height, in pixels) are new after that; no areas
   when nothing changed. With another number, size or window, and after anything but scrolling and painting, all of it is drawn, and
   `why` says so. Answers with the number of this picture, 0 when nothing could be drawn. A fleam_live_draw in between does no harm. */
uint64_t fleam_live_redraw(uint64_t handle, uint64_t number, uint32_t top, uint32_t rows, uint8_t *out, size_t len);

/* What went wrong inside fleam on this thread; 0 when nothing did. */
int32_t fleam_last_trap_code(void);
const char *fleam_last_trap_msg(void);

/* For a thread that was not made by fleam and ends before the process does: call the first before using fleam
   on it and the second when done, to give back what fleam keeps for the thread. */
int32_t fleam_thread_enter(void);
void fleam_thread_leave(void);

#ifdef __cplusplus
}
#endif

#endif
