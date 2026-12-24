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
   more; what a system gives extra threads by itself can be as little as 128 KB. */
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

/* Takes a page, in UTF-8, and a window in CSS pixels, from 1 to 100000 each way. It replaces the page before it
   and its files. */
bool leech_load(uint64_t handle, const uint8_t *html, size_t len, double width, double height);
bool leech_resize(uint64_t handle, double width, double height);

/* The bytes of a file by the name the page uses, see LEECH_FILES: a style sheet, a font of the page, or a picture (PNG,
   JPEG, GIF, WebP, BMP, QOI, SVG). With no bytes at all it says that there is no such file. False when they are nothing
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
    LEECH_STYLES = 4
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
