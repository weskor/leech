/* A host in C: draws a page with its files from disk, and checks what leech.h promises.

       ./host PAGE.html WIDTH HEIGHT OUT.ppm FONT... */
#include "leech.h"
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MUST(x) do { if (!(x)) { fprintf(stderr, "host.c:%d: %s\n", __LINE__, #x); exit(1); } } while (0)

typedef struct { uint8_t *at; size_t len; } Bytes;

static Bytes read_file(const char *path) {
    Bytes b = {0};
    FILE *f = fopen(path, "rb");
    if (!f) return b;
    fseek(f, 0, SEEK_END);
    b.len = (size_t)ftell(f);
    rewind(f);
    b.at = malloc(b.len + 1);
    if (fread(b.at, 1, b.len, f) != b.len) b.len = 0;
    fclose(f);
    return b;
}

/* An answer as a string of C. */
static char *ask(uint64_t l, uint32_t what) {
    uint64_t n = leech_ask(l, what, NULL, 0);
    char *out = malloc(n + 1);
    MUST(leech_ask(l, what, (uint8_t *)out, n) == n);
    out[n] = 0;
    return out;
}

static bool load(uint64_t l, const char *html, double w, double h) { return leech_load(l, (const uint8_t *)html, strlen(html), w, h); }

/* Hands over the files the page asks for, and asks again, as a style sheet can want more. A real host would read the
   JSON with a proper parser. */
static void add_files(uint64_t l, const char *page) {
    const char *slash = strrchr(page, '/');
    for (;;) {
        char *list = ask(l, LEECH_FILES), path[4096];
        bool any = false;
        for (char *p = strchr(list, '"'); p; p = strchr(p, '"')) {
            char *end = strchr(++p, '"');
            snprintf(path, sizeof path, "%.*s%.*s", slash ? (int)(slash - page + 1) : 0, page, (int)(end - p), p);
            Bytes b = read_file(path);
            any = true;
            if (!b.at || !leech_add_file(l, (uint8_t *)p, (size_t)(end - p), b.at, b.len)) {
                fprintf(stderr, "%s is not there, or nothing leech reads\n", path);
                MUST(leech_add_file(l, (uint8_t *)p, (size_t)(end - p), NULL, 0));
            }
            free(b.at);
            p = end + 1;
        }
        free(list);
        if (!any) return;
    }
}

static void check_promises(Bytes font) {
    uint64_t l = leech_open();
    uint8_t px[8 * 8 * 4], one[4];
    MUST(l && leech_version() == 1);
    /* Nothing is loaded yet. */
    MUST(!leech_draw(l, 0, 8, px, sizeof px) && !leech_height(l) && !leech_ask(l, LEECH_REPORT, NULL, 0) && !leech_resize(l, 8, 8));
    MUST(!load(l, "<p>x", 0, 8) && !load(l, "<p>x", 8, 1e9) && !load(l, "<p>x", 0.0 / 0.0, 8));
    MUST(!leech_load(l, (const uint8_t *)"<meta charset=koi8-r>\xc1", 22, 8, 8));
    MUST(!leech_add_font(l, (const uint8_t *)"not a font", 10) && !leech_add_font(l, NULL, 0));
    MUST(leech_add_font(l, font.at, font.len));

    MUST(load(l, "<style>body{margin:0;background:#f00}p{margin:4px 0 0;height:20px;background:#00f}</style><p>", 8, 8));
    MUST(leech_draw(l, 0, 8, px, sizeof px));
    MUST(!memcmp(px, "\xff\0\0\xff", 4) && !memcmp(px + 7 * 8 * 4, "\0\0\xff\xff", 4));
    MUST(leech_height(l) == 24);
    /* Scrolling takes fixed boxes along, and stops where the page ends. */
    MUST(load(l, "<style>body{margin:0;height:40px;background:#f00}b{position:fixed;top:2px;width:8px;height:2px;background:#0f0}</style><b></b>", 8, 8));
    MUST(leech_scroll(l, 20) == 20 && leech_draw(l, 20, 8, px, sizeof px) && !memcmp(px, "\xff\0\0\xff", 4) && !memcmp(px + 2 * 8 * 4, "\0\xff\0\xff", 4));
    MUST(leech_scroll(l, 1e9) == 32 && leech_scroll(l, -5) == 0 && leech_height(l) == 40);
    MUST(load(l, "<style>body{margin:0;background:#f00}p{margin:4px 0 0;height:20px;background:#00f}</style><p>", 8, 8));
    /* From further down, and only with a buffer of the right size. */
    MUST(leech_draw(l, 20, 8, px, sizeof px) && !memcmp(px, "\0\0\xff\xff", 4));
    MUST(!leech_draw(l, 0, 7, px, sizeof px) && !leech_draw(l, 0, 0xffffffffu, px, sizeof px));
    /* Too small a buffer is left alone. */
    one[0] = 7;
    MUST(leech_ask(l, LEECH_BOXES, one, 1) > 1 && one[0] == 7);
    MUST(!leech_ask(l, 99, NULL, 0));

    /* A window of another size, another page, and pictures. */
    MUST(load(l, "<style>body{margin:0}@media(width>50px){p{color:red;frobnicate:2}}</style><p>x<img src=a.svg style='display:block'>", 40, 40));
    char *a = ask(l, LEECH_REPORT);
    MUST(leech_resize(l, 60, 40));
    char *b = ask(l, LEECH_REPORT), *p = ask(l, LEECH_FILES);
    MUST(!strstr(a, "frobnicate") && strstr(b, "frobnicate") && !strcmp(p, "[\"a.svg\"]\n"));
    free(a), free(b), free(p);
    uint32_t low = leech_height(l);
    const char *svg = "<svg xmlns='http://www.w3.org/2000/svg' width='10' height='90'></svg>";
    MUST(!leech_add_file(l, (const uint8_t *)"a.svg", 5, (const uint8_t *)"zzz", 3));
    MUST(leech_add_file(l, (const uint8_t *)"a.svg", 5, (const uint8_t *)svg, strlen(svg)));
    MUST(leech_height(l) > low);

    /* A style sheet, what that asks for, and a name there is nothing for. */
    MUST(load(l, "<link rel=stylesheet href=s/a.css><p>", 40, 40) && (p = ask(l, LEECH_FILES), !strcmp(p, "[\"s/a.css\"]\n")));
    free(p);
    const char *css = "@import 'b.css'; p{height:90px;background:url(c.svg)}";
    MUST(leech_add_file(l, (const uint8_t *)"s/a.css", 7, (const uint8_t *)css, strlen(css)) && (p = ask(l, LEECH_FILES), !strcmp(p, "[\"s/b.css\",\"s/c.svg\"]\n")));
    free(p);
    MUST(leech_add_file(l, (const uint8_t *)"s/b.css", 7, NULL, 0) && leech_height(l) > 90 && (p = ask(l, LEECH_FILES), !strcmp(p, "[\"s/c.svg\"]\n")));
    free(p);

    /* Handles that are closed or made up. */
    MUST(leech_close(l) && !leech_close(l) && !leech_height(l) && !load(l, "x", 8, 8));
    MUST(!leech_height(0) && !leech_close(12345) && !leech_height(0x1234567812345678u));
    MUST(leech_last_trap_code() == 0);
}

static char *live_ask(uint64_t l, uint32_t what) {
    uint64_t n = leech_live_ask(l, what, NULL, 0);
    char *out = malloc(n + 1);
    MUST(leech_live_ask(l, what, (uint8_t *)out, n) == n);
    out[n] = 0;
    return out;
}

/* Whether an answer has this in it. */
static bool says(uint64_t l, uint32_t what, const char *part) { char *s = live_ask(l, what); bool yes = strstr(s, part) != NULL; free(s); return yes; }

#define TEXT(s) (const uint8_t *)(s), strlen(s)

/* A page with scripts, worked by a host whose clock is just a number. */
static void check_live(Bytes font) {
    uint64_t l = leech_live_open();
    const char *page = "<!doctype html><style>body{margin:0}button{display:block;width:40px;height:20px}</style><button id=b>0</button><input id=i>"
        "<script>let n=0;b.onclick=()=>{b.textContent=++n;fetch('d.txt',{method:'POST',body:'hi'}).then(r=>r.text()).then(t=>console.log(t+Math.random()))};"
        "setTimeout(()=>{document.body.style.background='#f00'},50)</script>";
    MUST(l && leech_live_add_font(l, font.at, font.len) && leech_live_seed(l, 7) && leech_live_starts(l, 1.7e12) && leech_live_load(l, TEXT(page), TEXT("https://a.test/x/"), 80, 60));
    uint8_t px[80 * 60 * 4];
    double next = leech_live_run(l, 0);
    uint64_t turn = leech_live_turn(l);
    MUST(next > 0 && next <= 50 && leech_live_draw(l, 0, 60, px, sizeof px) && px[sizeof px - 3] == 255);
    while (next >= 0) next = leech_live_run(l, next);
    MUST(leech_live_turn(l) != turn && leech_live_draw(l, leech_live_top(l), 60, px, sizeof px) && !memcmp(px + sizeof px - 4, "\xff\0\0\xff", 4));
    MUST(leech_live_pointer(l, LEECH_MOVE, 5, 5, 0, 0) && leech_live_pointer(l, LEECH_DOWN, 5, 5, 0, 0) && leech_live_pointer(l, LEECH_UP, 5, 5, 0, 0));
    leech_live_run(l, 60);
    /* Asked twice, for its length and then for itself, it is still there. */
    char *asks = live_ask(l, LEECH_ASKS);
    MUST(strstr(asks, "\"kind\":\"fetch\"") && strstr(asks, "https://a.test/x/d.txt") && strstr(asks, "\"POST\"") && strstr(asks, "\"aGk=\""));
    uint32_t id = (uint32_t)atoi(strstr(asks, "\"id\":") + 5);
    free(asks);
    MUST(leech_live_answer(l, id, 200, TEXT("content-type: text/plain"), TEXT("yes"), TEXT("https://a.test/x/d.txt")));
    leech_live_run(l, 70);
    MUST(says(l, LEECH_SAID, "yes") && !leech_live_ask(l, LEECH_SAID, NULL, 0));
    /* A line that stays open. */
    MUST(leech_live_script(l, TEXT("w = new WebSocket('/s', 'chat'); w.onmessage = e => w.send(e.data + w.protocol); w.onclose = e => console.log('shut', e.code, e.reason); 0")));
    asks = live_ask(l, LEECH_ASKS);
    MUST(strstr(asks, "\"kind\":\"socket\"") && strstr(asks, "wss://a.test/s") && strstr(asks, "sec-websocket-protocol: chat"));
    id = (uint32_t)atoi(strstr(asks, "\"id\":") + 5);
    free(asks);
    MUST(leech_live_feed(l, id, LEECH_OPEN, TEXT("chat")) && leech_live_feed(l, id, LEECH_TEXT, TEXT("hi ")) && !leech_live_feed(l, id, 9, TEXT("")));
    leech_live_run(l, 71);
    MUST(says(l, LEECH_ASKS, "\"send\"") && leech_live_feed(l, id, LEECH_CLOSE, TEXT("1000 bye")));
    leech_live_run(l, 72);
    MUST(says(l, LEECH_SAID, "shut 1000 bye"));
    MUST(leech_live_script(l, TEXT("i.focus(); n")) && says(l, LEECH_RESULT, "1"));
    MUST(leech_live_key(l, true, TEXT("a"), TEXT("KeyA"), 0, false) && leech_live_text(l, TEXT("bc")) && leech_live_script(l, TEXT("i.value")) && says(l, LEECH_RESULT, "abc"));
    MUST(says(l, LEECH_HINTS, "\"keyboard\":\"text\"") && leech_live_script(l, TEXT("window.fingers = 0; addEventListener('touchstart', () => fingers++); fingers")));
    MUST(leech_live_touch(l, LEECH_DOWN, 3, 5, 5, 0) && leech_live_touch(l, LEECH_UP, 3, 5, 5, 0) && !leech_live_touch(l, 9, 3, 5, 5, 0) && leech_live_script(l, TEXT("fingers")) && says(l, LEECH_RESULT, "1"));
    MUST(leech_live_script(l, TEXT("ondragover = e => e.preventDefault(); ondrop = e => { window.got = e.dataTransfer.files[0].name + e.dataTransfer.files[0].size }")));
    MUST(leech_live_hand(l, TEXT("text/plain"), TEXT("a.txt"), TEXT("four")) && leech_live_drag(l, LEECH_MOVE, 40, 50, 0) == LEECH_COPY);
    MUST(leech_live_drag(l, LEECH_MOVE, 41, 50, 0) == LEECH_COPY && leech_live_drag(l, LEECH_UP, 41, 50, 0) == LEECH_COPY && leech_live_script(l, TEXT("got")) && says(l, LEECH_RESULT, "a.txt4"));
    MUST(leech_live_script(l, TEXT("history.pushState(0, '', 'y'); b.style.height = '900px'; oops()")) && says(l, LEECH_SAID, "ReferenceError") && !leech_live_ask(l, LEECH_RESULT, NULL, 0));
    MUST(says(l, LEECH_ADDRESS, "https://a.test/x/") && says(l, LEECH_MARKUP, "<button") && says(l, LEECH_BOXES, "button") && leech_live_height(l) > 60);
    MUST(!leech_live_ask(l, LEECH_KEPT, NULL, 0) && leech_live_script(l, TEXT("localStorage.a = 1; 0")) && says(l, LEECH_KEPT, "[\"a\",\"1\"]"));
    uint64_t again = leech_live_open();
    MUST(leech_live_zone(again, TEXT("europe/amsterdam")) && !leech_live_zone(again, TEXT("Europe/Nowhere")) && leech_live_starts(again, 1782864000000.0));
    MUST(leech_live_keep(again, TEXT("{\"leech\":1,\"sites\":{\"https://a.test\":{\"local\":[[\"a\",\"1\"]]}}}")) && leech_live_load(again, TEXT("<p>"), TEXT("https://a.test/"), 80, 60));
    MUST(leech_live_script(again, TEXT("localStorage.a + 1")) && says(again, LEECH_RESULT, "11"));
    MUST(leech_live_script(again, TEXT("new Date().getHours() + ' ' + new Date()")) && says(again, LEECH_RESULT, "2 Wed Jul 01 2026 02:00:00 GMT+0200 (Central European Summer Time)") && leech_live_close(again));
    MUST(leech_live_resize(l, 90, 60) && !leech_live_draw(l, 0, 60, px, sizeof px));
    MUST(leech_live_wheel(l, 60, 50, 0, 30, 0) && leech_live_top(l) == 30 && leech_live_scroll(l, 10) == 10);
    /* What moves is halfway in the middle, and at its end at once when the host wants no motion. */
    MUST(leech_live_script(l, TEXT("b.style.cssText='transition:margin-left 1s linear'; b.offsetTop; b.style.marginLeft='10px'")));
    double from = leech_live_run(l, 100);
    MUST(from >= 100 && from <= 116);
    leech_live_run(l, from);
    MUST(leech_live_run(l, from + 500) <= from + 516 && leech_live_script(l, TEXT("Math.round(parseFloat(getComputedStyle(b).marginLeft))")) && says(l, LEECH_RESULT, "5"));
    MUST(leech_live_motion(l, false) && leech_live_script(l, TEXT("b.style.marginLeft='30px'; getComputedStyle(b).marginLeft + matchMedia('(prefers-reduced-motion)').matches")));
    leech_live_run(l, from + 516);
    MUST(leech_live_script(l, TEXT("getComputedStyle(b).marginLeft + matchMedia('(prefers-reduced-motion)').matches")) && says(l, LEECH_RESULT, "30pxtrue"));
    /* The two kinds of handles do not go together. */
    MUST(!leech_height(l) && !leech_close(l) && leech_live_close(l) && !leech_live_close(l) && leech_live_run(l, 1) == -2);
    MUST(leech_last_trap_code() == 0);
}

typedef struct { Bytes html, font; uint8_t *want; int w, h; bool same; } Job;

static void *draw_again(void *arg) {
    Job *j = arg;
    leech_thread_enter();
    size_t n = (size_t)j->w * (size_t)j->h * 4;
    uint8_t *px = malloc(n);
    uint64_t l = leech_open();
    j->same = leech_add_font(l, j->font.at, j->font.len) && leech_load(l, j->html.at, j->html.len, j->w, j->h);
    /* In strips, as a host that scrolls would. */
    for (int y = 0; y < j->h; y += 100) {
        int rows = j->h - y < 100 ? j->h - y : 100;
        j->same = j->same && leech_draw(l, (uint32_t)y, (uint32_t)rows, px + (size_t)y * (size_t)j->w * 4, (size_t)rows * (size_t)j->w * 4);
    }
    j->same = j->same && leech_close(l) && !memcmp(px, j->want, n);
    free(px);
    leech_thread_leave();
    return NULL;
}

int main(int argc, char **argv) {
    if (argc < 6) { fprintf(stderr, "usage: host PAGE.html WIDTH HEIGHT OUT.ppm FONT...\n"); return 2; }
    int w = atoi(argv[2]), h = atoi(argv[3]);
    Bytes html = read_file(argv[1]), font = read_file(argv[5]);
    MUST(html.at && font.at && w > 0 && h > 0);
    size_t n = (size_t)w * (size_t)h * 4;
    uint8_t *px = malloc(n);

    uint64_t l = leech_open();
    for (int i = 5; i < argc; i++) { Bytes f = read_file(argv[i]); MUST(leech_add_font(l, f.at, f.len)); free(f.at); }
    MUST(leech_load(l, html.at, html.len, w, h));
    add_files(l, argv[1]);
    MUST(leech_draw(l, 0, (uint32_t)h, px, n));
    FILE *out = fopen(argv[4], "wb");
    MUST(out);
    fprintf(out, "P6\n%d %d\n255\n", w, h);
    for (size_t i = 0; i < n; i += 4) { MUST(px[i + 3] == 255); fwrite(px + i, 1, 3, out); }
    fclose(out);
    char *report = ask(l, LEECH_REPORT);
    printf("%s", report);
    free(report);
    leech_close(l);

    check_promises(font);
    check_live(font);

    /* The same page on eight threads at once, each with a handle of its own, comes out the same. */
    const char *plain = "<style>body{font:16px Inter;background:linear-gradient(#fff,#ccd)}p{box-shadow:0 2px 9px #0008;padding:9px;opacity:.9}</style><p>One<p>Two -> 3<p>Four";
    Bytes src = {(uint8_t *)plain, strlen(plain)};
    uint8_t *want = malloc(300 * 250 * 4);
    l = leech_open();
    MUST(leech_add_font(l, font.at, font.len) && load(l, plain, 300, 250) && leech_draw(l, 0, 250, want, 300 * 250 * 4) && leech_close(l));
    pthread_t t[8];
    Job jobs[8];
    for (int i = 0; i < 8; i++) { jobs[i] = (Job){src, font, want, 300, 250, false}; MUST(!pthread_create(&t[i], NULL, draw_again, &jobs[i])); }
    for (int i = 0; i < 8; i++) { pthread_join(t[i], NULL); MUST(jobs[i].same); }
    free(want), free(px), free(html.at), free(font.at);
    return 0;
}
