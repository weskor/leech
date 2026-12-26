/* Leech, an HTML and CSS renderer, for C and everything that can call C.

   One handle holds one page at a time and the fonts for it. Leech reads no files and makes no network calls:
   the host hands over HTML, fonts, style sheets and pictures as bytes, and leech copies what it keeps.

       uint64_t l = leech_open();
       leech_add_font(l, font, font_len);
       leech_load(l, html, html_len, 1200, 900);
       leech_draw(l, 0, 900, pixels, 1200 * 900 * 4);
       leech_close(l);

   Every call answers 0 or false when it could not do what was asked, also for a handle that is closed, made
   up, or in use on another thread. Different handles can be used on different threads at the same time.

   If something goes wrong inside leech, the call answers 0 and that handle does nothing any more: close it and
   open another. leech_last_trap_code() is then not 0 on this thread, and leech_last_trap_msg() says what
   happened. Running out of stack does end the process: a page that is nested as deep as leech allows takes 2 MB
   of it, an ordinary page less than 200 KB. For pages you did not write, call leech on a thread with 4 MB or
   more; what a system gives extra threads by itself can be as little as 128 KB.

   Memory, with glibc: the first time leech needs a piece of 128 KB or more, and only while the process has one thread, the runtime
   it is built with calls mallopt() to keep pieces of up to 32 MB in the heap. That holds for the whole process. It is a little quicker,
   but large pages then take more: mallopt(M_MMAP_THRESHOLD, 524288) and mallopt(M_TRIM_THRESHOLD, 2097152) after the first font was
   added took 3 to 23% off the peak of the command line on seven saved sites. With MALLOC_MMAP_THRESHOLD_ in the environment the runtime
   leaves it alone. */
#ifndef LEECH_ABI_H
#define LEECH_ABI_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* 1. Goes up when a call changes in a way a host has to know about. */
uint32_t leech_version(void);

/* A new handle, or 0. */
uint64_t leech_open(void);
bool leech_close(uint64_t handle);

/* An OpenType or TrueType file (.otf, .ttf) for every page. Fonts stay when another page is loaded. Without any,
   letters are left out and take half their size. */
bool leech_add_font(uint64_t handle, const uint8_t *data, size_t len);

/* Takes a page, in UTF-8, UTF-16 with its mark or windows-1252 (Latin-1), and a window in CSS pixels, from 1 to 100000 each way. It replaces the page before it
   and its files. */
bool leech_load(uint64_t handle, const uint8_t *html, size_t len, double width, double height);
bool leech_resize(uint64_t handle, double width, double height);

/* The bytes of a file by the name the page uses, see LEECH_FILES: a style sheet, a font of the page, or a picture (PNG,
   JPEG, GIF, WebP, AVIF, BMP, QOI, SVG). With no bytes at all it says that there is no such file. False when they are nothing
   leech reads. */
bool leech_add_file(uint64_t handle, const uint8_t *name, size_t name_len, const uint8_t *data, size_t len);

enum {
    /* ["site.css","https://..."]: the files the page asks for and was not given yet. A style sheet can ask for more, so
       ask again after handing over what is in the list, until it is empty. The window counts too, by `srcset` and
       `@media`: ask again after leech_resize. */
    LEECH_FILES = 1,
    /* {"problems":[...],"findings":[...]}: what the page asks for that will not work, and text that is cut
       off, sticks out or is hard to read, with source lines and the declarations behind it. */
    LEECH_REPORT = 2,
    /* The same, and "boxes": where every element is and which rules count on it. */
    LEECH_BOXES = 3,
    /* {"elements":[...],"problems":[...]}: the computed style of every element. */
    LEECH_STYLES = 4,
    /* The page for somebody who does not see it: a line for every heading, link, field and so on, as `- link "Home" @12 url=/`, further
       in when it is in another one. The number is that of the element, as in LEECH_BOXES; on a live page it stays with the element. Text, not JSON. */
    LEECH_NAMES = 12
};

/* Writes an answer as JSON in UTF-8, without a 0 at the end, and returns its length in bytes. When `out` is too
   small nothing is written: call it with NULL and 0 to learn the length, then again with room for it. */
uint64_t leech_ask(uint64_t handle, uint32_t what, uint8_t *out, size_t len);

/* Scrolls to `y` pixels down: boxes with `position: fixed` or `sticky` move along, everything else keeps its place on
   the page. It goes no further than the page does and answers how far it went, so to draw what is in the window:
   leech_draw(l, (uint32_t)leech_scroll(l, y), height, ...). Loading a page, changing the window and adding fonts or
   files start at the top again. */
double leech_scroll(uint64_t handle, double y);

/* How far down the page goes in pixels, and no less than the window. */
uint32_t leech_height(uint64_t handle);

/* Draws `rows` rows from `top` pixels down, as wide as the window: 4 bytes a pixel, red, green, blue and alpha,
   which is always 255. `len` has to be width * rows * 4, the width rounded down. */
bool leech_draw(uint64_t handle, uint32_t top, uint32_t rows, uint8_t *out, size_t len);

/* Pages that run their scripts have handles of their own, made by leech_live_open and used with these calls only. Nothing
   happens by itself: the host says what time it is, what the pointer and the keys do, and fetches what the page asks for.
   The same calls in the same order give the same page. Times are in milliseconds since the page was opened, places in CSS
   pixels in the window. In short:

       uint64_t l = leech_live_open();
       leech_live_add_font(l, font, font_len);
       leech_live_load(l, html, html_len, url, url_len, 1200, 900);
       for (;;) {
           double next = leech_live_run(l, now());        // does what is due
           // LEECH_ASKS: fetch each, and hand it over with leech_live_answer when it is there
           // LEECH_SAID: the console
           if (leech_live_turn(l) != turn) leech_live_draw(l, leech_live_top(l), 900, pixels, len);
           // wait until `next` or until something happens, and pass that on
       }

   A script that goes on for too long is stopped, and that is said. */
uint64_t leech_live_open(void);
bool leech_live_close(uint64_t handle);
bool leech_live_add_font(uint64_t handle, const uint8_t *data, size_t len);

/* What random numbers start from, `crypto.getRandomValues` too. Without it they are the same every time. Before
   leech_live_load. They are not fit for keys and secrets. */
bool leech_live_seed(uint64_t handle, uint64_t seed);

/* Whether transitions and animations move with the time, as they do unless this says otherwise; then leech_live_run asks to
   be called again every 16 ms while something moves. Without motion the page is told so (`prefers-reduced-motion: reduce`),
   and all that would move stands where it ends. Stays that way for the pages that follow. */
bool leech_live_motion(uint64_t handle, bool on);
/* What time it is when the page is opened, in milliseconds since 1970, for `Date`. Without it that is the start of
   25 December 2025. Before leech_live_load. */
bool leech_live_starts(uint64_t handle, double date);
/* The time zone its clocks are in, by a name of the IANA database such as `Europe/Amsterdam`. Without it that is Greenwich,
   so that a page is the same on every machine. False when there is no such zone. Before leech_live_load; stays that way for
   the pages that follow. */
bool leech_live_zone(uint64_t handle, const uint8_t *name, size_t len);

/* What LEECH_KEPT gave at the last visit to the same site. Before leech_live_load. */
bool leech_live_keep(uint64_t handle, const uint8_t *kept, size_t len);

/* Takes a page, the address it came from, and a window. Its scripts start right away. Fonts stay. */
bool leech_live_load(uint64_t handle, const uint8_t *html, size_t len, const uint8_t *url, size_t url_len, double width, double height);
bool leech_live_resize(uint64_t handle, double width, double height);

/* Does all that is due at this time, and answers when there is something again: -1 when nothing waits but for the host,
   -2 when the handle is of no use. */
double leech_live_run(uint64_t handle, double now);

enum {
    /* [{"id":1,"kind":"file","url":"https://...","method":"GET","headers":"","from":"https://...","body":""}]: what the page wants fetched since
       the last time, `headers` as lines of `name: value` and `body` in base64. `from` is the origin of the window that asks: leech does not
       look whether another site allows it to read the answer (CORS), that is up to the host. Kinds are `file` (a sheet, font or picture),
       `script`, `module`, `frame` (the page in an `<iframe>`) and `fetch`; each wants a leech_live_answer. So does `paste`:
       a script wants to read the clipboard: hand over what is on it with leech_live_hand, then answer with status 200 and
       nothing else, or with status 403 when it may not.
       `socket` (a `WebSocket`) and `stream` (an `EventSource`) want a line that stays open, and hear of it by leech_live_feed; a host that
       has none answers with status 0. For such a line come `send`, with `method` `text` or `bytes` and what to send in `body`, and `shut`, with a
       code in `method`, or none, and the reason in `body`: both with the `id` of the line, and without an answer of their own.
       `go` does not: the page wants to go to that address, with `method` saying how: `get`, `replace`, `reload`, `back`, `open`,
       `download` or `post`. With `copy` the page puts text on the clipboard, which stands in `url`, and as HTML,
       when it has that too, in `body`. Nothing when there is none. */
    LEECH_ASKS = 5,
    /* [{"kind":"log","text":"..."}]: the console since the last time, errors, and what a script used that is not there. */
    LEECH_SAID = 6,
    /* The address of the page, which a script can change, and the page as HTML: plain text, no JSON. */
    LEECH_ADDRESS = 7,
    LEECH_MARKUP = 8,
    /* What the last leech_live_script came to, as plain text. */
    LEECH_RESULT = 9,
    /* {"cursor":"pointer","menu":false,"keyboard":"","enter":""}: what the page would like now, worked out each time. How the pointer
       looks, by the names of CSS; whether the right button or the menu key was pressed and the page has no menu of its own for it; what
       keys someone needs who types on the screen (`text`, `email`, `tel`, `url`, `search`, `decimal`, `numeric`, or `none` when the page has
       its own; empty when nobody types), and what their Enter should say (`go`, `send` .. or empty). */
    LEECH_HINTS = 10,
    /* What the site keeps for the next visit, `localStorage` and `indexedDB`, as one text to put away and to hand back with
       leech_live_keep. Nothing when it keeps nothing. */
    LEECH_KEPT = 11
};

/* As leech_ask, with LEECH_REPORT, LEECH_BOXES and those above. */
uint64_t leech_live_ask(uint64_t handle, uint32_t what, uint8_t *out, size_t len);

/* What came back for an `id`: the status of HTTP, 0 when nothing came; the headers as lines of `name: value`; the bytes; and
   the address it came from in the end. */
bool leech_live_answer(uint64_t handle, uint32_t id, uint32_t status, const uint8_t *headers, size_t headers_len, const uint8_t *body, size_t len, const uint8_t *url, size_t url_len);

/* News of a line that was asked for by a `socket` or `stream`, under its `id`. LEECH_OPEN: with the protocol that was chosen, or for a `stream` with the
   status and then the headers, each on a line of its own. LEECH_TEXT and LEECH_BYTES: a message, or for a `stream` the bytes that came, cut anywhere.
   LEECH_CLOSE: with the code and the reason (`1000 bye`), or nothing when it broke; a page asks for a `stream` again after that by itself. */
enum { LEECH_OPEN = 0, LEECH_TEXT = 1, LEECH_BYTES = 2, LEECH_CLOSE = 3 };
bool leech_live_feed(uint64_t handle, uint32_t id, uint32_t what, const uint8_t *data, size_t len);

enum { LEECH_MOVE = 0, LEECH_DOWN = 1, LEECH_UP = 2, LEECH_LEAVE = 3 };
enum { LEECH_CONTROL = 1, LEECH_SHIFT = 2, LEECH_ALT = 4, LEECH_META = 8 };

/* The pointer; `button` is 0 for the left one, 1 for the middle and 2 for the right. */
bool leech_live_pointer(uint64_t handle, uint32_t kind, double x, double y, uint32_t button, uint32_t mods);
/* A finger on the screen, with any number that stays the same as long as it is there. LEECH_LEAVE when it is taken away from the page. A tap is
   a press of the left button as well, and a finger that moves scrolls, unless the page wants otherwise. */
bool leech_live_touch(uint64_t handle, uint32_t kind, uint32_t id, double x, double y, uint32_t mods);
bool leech_live_wheel(uint64_t handle, double x, double y, double dx, double dy, uint32_t mods);

/* A key goes down or up; `key` and `code` as in KeyboardEvent, `code` may be empty. True when the page did something with it. */
bool leech_live_key(uint64_t handle, bool down, const uint8_t *key, size_t key_len, const uint8_t *code, size_t code_len, uint32_t mods, bool again);
/* Text that did not come from one key: pasted, or put together by an input method. */
bool leech_live_text(uint64_t handle, const uint8_t *text, size_t len);

/* Something for the next leech_live_paste, for the answer to `paste`, or for what leech_live_drag brings: text of a `kind` such as `text/plain` or `text/html`, in UTF-8, or with a `name` a
   file of that kind. Call it once for each. */
bool leech_live_hand(uint64_t handle, const uint8_t *kind, size_t kind_len, const uint8_t *name, size_t name_len, const uint8_t *data, size_t len);
/* Pastes what was handed over, as control and V do; leech_live_key does not do so by itself and answers false for it. The page
   hears of it first. True when something was done with it. */
bool leech_live_paste(uint64_t handle);
/* Something from outside, given with leech_live_hand, is dragged over the page: LEECH_MOVE for every place on the way, then LEECH_UP
   when it is let go or LEECH_LEAVE when it goes away again. Answers with what letting go there does, or has done. What is dragged
   from the page itself goes by leech_live_pointer, and leech_live_draw shows it under the pointer. */
enum { LEECH_NOTHING = 0, LEECH_COPY = 1, LEECH_CARRY = 2, LEECH_LINK = 3 };
uint32_t leech_live_drag(uint64_t handle, uint32_t kind, double x, double y, uint32_t mods);

/* Runs a script as if it stood on the page. What it comes to is in LEECH_RESULT; when it goes wrong that is empty and LEECH_SAID
   has the error. */
bool leech_live_script(uint64_t handle, const uint8_t *src, size_t len);

/* Scrolls the window to `y` and answers how far it went; scripts can scroll too, so ask for the top before drawing. */
double leech_live_scroll(uint64_t handle, double y);
uint32_t leech_live_top(uint64_t handle);
uint32_t leech_live_height(uint64_t handle);

/* A number that is another one when the page may look different. */
uint64_t leech_live_turn(uint64_t handle);
/* As leech_draw. */
bool leech_live_draw(uint64_t handle, uint32_t top, uint32_t rows, uint8_t *out, size_t len);

/* What went wrong inside leech on this thread; 0 when nothing did. */
int32_t leech_last_trap_code(void);
const char *leech_last_trap_msg(void);

/* For a thread that was not made by leech and ends before the process does: call the first before using leech
   on it and the second when done, to give back what leech keeps for the thread. */
int32_t leech_thread_enter(void);
void leech_thread_leave(void);

#ifdef __cplusplus
}
#endif

#endif
