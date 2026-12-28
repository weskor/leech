/* A host in C: draws a page with its files from disk, and checks what fleam.h promises.

       ./host PAGE.html WIDTH HEIGHT OUT.ppm FONT... */
#include "fleam.h"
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
    uint64_t n = fleam_ask(l, what, NULL, 0);
    char *out = malloc(n + 1);
    MUST(fleam_ask(l, what, (uint8_t *)out, n) == n);
    out[n] = 0;
    return out;
}

static bool load(uint64_t l, const char *html, double w, double h) { return fleam_load(l, (const uint8_t *)html, strlen(html), w, h); }

/* Hands over the files the page asks for, and asks again, as a style sheet can want more. A real host would read the
   JSON with a proper parser. */
static void add_files(uint64_t l, const char *page) {
    const char *slash = strrchr(page, '/');
    for (;;) {
        char *list = ask(l, FLEAM_FILES), path[4096];
        bool any = false;
        for (char *p = strchr(list, '"'); p; p = strchr(p, '"')) {
            char *end = strchr(++p, '"');
            snprintf(path, sizeof path, "%.*s%.*s", slash ? (int)(slash - page + 1) : 0, page, (int)(end - p), p);
            Bytes b = read_file(path);
            any = true;
            if (!b.at || !fleam_add_file(l, (uint8_t *)p, (size_t)(end - p), b.at, b.len)) {
                fprintf(stderr, "%s is not there, or nothing fleam reads\n", path);
                MUST(fleam_add_file(l, (uint8_t *)p, (size_t)(end - p), NULL, 0));
            }
            free(b.at);
            p = end + 1;
        }
        free(list);
        if (!any) return;
    }
}

static void check_promises(Bytes font) {
    uint64_t l = fleam_open();
    uint8_t px[8 * 8 * 4], one[4];
    MUST(l && fleam_version() == 1);
    /* Nothing is loaded yet. */
    MUST(!fleam_draw(l, 0, 8, px, sizeof px) && !fleam_height(l) && !fleam_ask(l, FLEAM_REPORT, NULL, 0) && !fleam_resize(l, 8, 8));
    MUST(!load(l, "<p>x", 0, 8) && !load(l, "<p>x", 8, 1e9) && !load(l, "<p>x", 0.0 / 0.0, 8));
    /* An encoding that the page names is read; a name that nobody knows is passed over. */
    MUST(fleam_load(l, (const uint8_t *)"<meta charset=big5>\xa4\xa4", 21, 8, 8));
    MUST(fleam_load(l, (const uint8_t *)"<meta charset=no-such-one>\xc3\xa9", 28, 8, 8));
    MUST(!fleam_add_font(l, (const uint8_t *)"not a font", 10) && !fleam_add_font(l, NULL, 0));
    MUST(fleam_add_font(l, font.at, font.len));
    {
        uint8_t names[512];
        uint64_t n = fleam_font_names(font.at, font.len, NULL, 0);
        MUST(n > 2 && n <= sizeof names && fleam_font_names(font.at, font.len, names, sizeof names) == n && memcmp(names, "[{\"family\":\"", 12) == 0);
        MUST(!fleam_add_font_at(l, font.at, font.len, 1) && fleam_add_font_at(l, font.at, font.len, 0));
        uint8_t lacking[16];
        MUST(load(l, "<p>\xe4\xb8\xad", 8, 8) && fleam_lacks(l, lacking, sizeof lacking) == 3 && !memcmp(lacking, "\xe4\xb8\xad", 3));
    }

    MUST(load(l, "<style>body{margin:0;background:#f00}p{margin:4px 0 0;height:20px;background:#00f}</style><p>", 8, 8));
    MUST(fleam_draw(l, 0, 8, px, sizeof px));
    MUST(!memcmp(px, "\xff\0\0\xff", 4) && !memcmp(px + 7 * 8 * 4, "\0\0\xff\xff", 4));
    MUST(fleam_height(l) == 24);
    /* Scrolling takes fixed boxes along, and stops where the page ends. */
    MUST(load(l, "<style>body{margin:0;height:40px;background:#f00}b{position:fixed;top:2px;width:8px;height:2px;background:#0f0}</style><b></b>", 8, 8));
    MUST(fleam_scroll(l, 20) == 20 && fleam_draw(l, 20, 8, px, sizeof px) && !memcmp(px, "\xff\0\0\xff", 4) && !memcmp(px + 2 * 8 * 4, "\0\xff\0\xff", 4));
    MUST(fleam_scroll(l, 1e9) == 32 && fleam_scroll(l, -5) == 0 && fleam_height(l) == 40);
    MUST(load(l, "<style>body{margin:0;background:#f00}p{margin:4px 0 0;height:20px;background:#00f}</style><p>", 8, 8));
    /* From further down, and only with a buffer of the right size. */
    MUST(fleam_draw(l, 20, 8, px, sizeof px) && !memcmp(px, "\0\0\xff\xff", 4));
    MUST(!fleam_draw(l, 0, 7, px, sizeof px) && !fleam_draw(l, 0, 0xffffffffu, px, sizeof px));
    /* Too small a buffer is left alone. */
    one[0] = 7;
    MUST(fleam_ask(l, FLEAM_BOXES, one, 1) > 1 && one[0] == 7);
    MUST(!fleam_ask(l, 99, NULL, 0));

    /* A window of another size, another page, and pictures. */
    MUST(load(l, "<style>body{margin:0}@media(width>50px){p{color:red;frobnicate:2}}</style><p>x<img src=a.svg style='display:block'>", 40, 40));
    char *a = ask(l, FLEAM_REPORT);
    MUST(fleam_resize(l, 60, 40));
    char *b = ask(l, FLEAM_REPORT), *p = ask(l, FLEAM_FILES);
    MUST(!strstr(a, "frobnicate") && strstr(b, "frobnicate") && !strcmp(p, "[\"a.svg\"]\n"));
    free(a), free(b), free(p);
    uint32_t low = fleam_height(l);
    const char *svg = "<svg xmlns='http://www.w3.org/2000/svg' width='10' height='90'></svg>";
    MUST(!fleam_add_file(l, (const uint8_t *)"a.svg", 5, (const uint8_t *)"zzz", 3));
    MUST(fleam_add_file(l, (const uint8_t *)"a.svg", 5, (const uint8_t *)svg, strlen(svg)));
    MUST(fleam_height(l) > low);

    /* A style sheet, what that asks for, and a name there is nothing for. */
    MUST(load(l, "<link rel=stylesheet href=s/a.css><p>", 40, 40) && (p = ask(l, FLEAM_FILES), !strcmp(p, "[\"s/a.css\"]\n")));
    free(p);
    const char *css = "@import 'b.css'; p{height:90px;background:url(c.svg)}";
    MUST(fleam_add_file(l, (const uint8_t *)"s/a.css", 7, (const uint8_t *)css, strlen(css)) && (p = ask(l, FLEAM_FILES), !strcmp(p, "[\"s/b.css\",\"s/c.svg\"]\n")));
    free(p);
    MUST(fleam_add_file(l, (const uint8_t *)"s/b.css", 7, NULL, 0) && fleam_height(l) > 90 && (p = ask(l, FLEAM_FILES), !strcmp(p, "[\"s/c.svg\"]\n")));
    free(p);

    /* Handles that are closed or made up. */
    MUST(fleam_close(l) && !fleam_close(l) && !fleam_height(l) && !load(l, "x", 8, 8));
    MUST(!fleam_height(0) && !fleam_close(12345) && !fleam_height(0x1234567812345678u));
    MUST(fleam_last_trap_code() == 0);
}

static char *live_ask(uint64_t l, uint32_t what) {
    uint64_t n = fleam_live_ask(l, what, NULL, 0);
    char *out = malloc(n + 1);
    MUST(fleam_live_ask(l, what, (uint8_t *)out, n) == n);
    out[n] = 0;
    return out;
}

/* Whether an answer has this in it. */
static bool says(uint64_t l, uint32_t what, const char *part) { char *s = live_ask(l, what); bool yes = strstr(s, part) != NULL; free(s); return yes; }

#define TEXT(s) (const uint8_t *)(s), strlen(s)

/* A page with scripts, worked by a host whose clock is just a number. */
static void check_live(Bytes font) {
    uint64_t l = fleam_live_open();
    const char *page = "<!doctype html><style>body{margin:0}button{display:block;width:40px;height:20px}</style><button id=b>0</button><input id=i>"
        "<script>let n=0;b.onclick=()=>{b.textContent=++n;fetch('d.txt',{method:'POST',body:'hi'}).then(r=>r.text()).then(t=>console.log(t+Math.random()))};"
        "setTimeout(()=>{document.body.style.background='#f00'},50)</script>";
    MUST(l && fleam_live_add_font(l, font.at, font.len) && fleam_live_seed(l, 7) && !fleam_live_chance(l, (const uint8_t *)"short", 5) && fleam_live_chance(l, (const uint8_t *)"thirty-two bytes, for a test only", 33) && fleam_live_starts(l, 1.7e12) && fleam_live_load(l, TEXT(page), TEXT("https://a.test/x/"), 80, 60));
    uint8_t px[80 * 60 * 4];
    double next = fleam_live_run(l, 0);
    uint64_t turn = fleam_live_turn(l);
    MUST(next > 0 && next <= 50 && fleam_live_draw(l, 0, 60, px, sizeof px) && px[sizeof px - 3] == 255);
    while (next >= 0) next = fleam_live_run(l, next);
    MUST(fleam_live_turn(l) != turn && fleam_live_draw(l, fleam_live_top(l), 60, px, sizeof px) && !memcmp(px + sizeof px - 4, "\xff\0\0\xff", 4));
    /* A picture that is kept is brought up to date: all of it at first, then nothing as long as nothing changes. */
    uint8_t kept[sizeof px];
    uint64_t pic = fleam_live_redraw(l, 0, fleam_live_top(l), 60, kept, sizeof kept);
    MUST(pic && says(l, FLEAM_REDRAWN, "\"areas\":[[0,0,80,60]]") && !memcmp(kept, px, sizeof px));
    pic = fleam_live_redraw(l, pic, fleam_live_top(l), 60, kept, sizeof kept);
    MUST(pic && says(l, FLEAM_REDRAWN, "\"moved\":0,\"areas\":[]") && !memcmp(kept, px, sizeof px) && !fleam_live_redraw(l, pic, 0, 60, kept, 7));
    MUST(fleam_live_pointer(l, FLEAM_MOVE, 5, 5, 0, 0) && fleam_live_pointer(l, FLEAM_DOWN, 5, 5, 0, 0) && fleam_live_pointer(l, FLEAM_UP, 5, 5, 0, 0));
    fleam_live_run(l, 60);
    /* Asked twice, for its length and then for itself, it is still there. */
    char *asks = live_ask(l, FLEAM_ASKS);
    MUST(strstr(asks, "\"kind\":\"fetch\"") && strstr(asks, "https://a.test/x/d.txt") && strstr(asks, "\"POST\"") && strstr(asks, "\"aGk=\""));
    uint32_t id = (uint32_t)atoi(strstr(asks, "\"id\":") + 5);
    free(asks);
    MUST(fleam_live_answer(l, id, 200, TEXT("content-type: text/plain"), TEXT("yes"), TEXT("https://a.test/x/d.txt")));
    fleam_live_run(l, 70);
    MUST(says(l, FLEAM_SAID, "yes") && !fleam_live_ask(l, FLEAM_SAID, NULL, 0));
    /* A line that stays open. */
    MUST(fleam_live_script(l, TEXT("w = new WebSocket('/s', 'chat'); w.onmessage = e => w.send(e.data + w.protocol); w.onclose = e => console.log('shut', e.code, e.reason); 0")));
    asks = live_ask(l, FLEAM_ASKS);
    MUST(strstr(asks, "\"kind\":\"socket\"") && strstr(asks, "wss://a.test/s") && strstr(asks, "sec-websocket-protocol: chat"));
    id = (uint32_t)atoi(strstr(asks, "\"id\":") + 5);
    free(asks);
    MUST(fleam_live_feed(l, id, FLEAM_OPEN, TEXT("chat")) && fleam_live_feed(l, id, FLEAM_TEXT, TEXT("hi ")) && !fleam_live_feed(l, id, 9, TEXT("")));
    fleam_live_run(l, 71);
    MUST(says(l, FLEAM_ASKS, "\"send\"") && fleam_live_feed(l, id, FLEAM_CLOSE, TEXT("1000 bye")));
    fleam_live_run(l, 72);
    MUST(says(l, FLEAM_SAID, "shut 1000 bye"));
    MUST(fleam_live_script(l, TEXT("i.focus(); n")) && says(l, FLEAM_RESULT, "1"));
    MUST(fleam_live_key(l, true, TEXT("a"), TEXT("KeyA"), 0, false) && fleam_live_text(l, TEXT("bc")) && fleam_live_script(l, TEXT("i.value")) && says(l, FLEAM_RESULT, "abc"));
    MUST(says(l, FLEAM_HINTS, "\"keyboard\":\"text\"") && fleam_live_script(l, TEXT("window.fingers = 0; addEventListener('touchstart', () => fingers++); fingers")));
    MUST(fleam_live_touch(l, FLEAM_DOWN, 3, 5, 5, 0) && fleam_live_touch(l, FLEAM_UP, 3, 5, 5, 0) && !fleam_live_touch(l, 9, 3, 5, 5, 0) && fleam_live_script(l, TEXT("fingers")) && says(l, FLEAM_RESULT, "1"));
    MUST(fleam_live_script(l, TEXT("ondragover = e => e.preventDefault(); ondrop = e => { window.got = e.dataTransfer.files[0].name + e.dataTransfer.files[0].size }")));
    MUST(fleam_live_hand(l, TEXT("text/plain"), TEXT("a.txt"), TEXT("four")) && fleam_live_drag(l, FLEAM_MOVE, 40, 50, 0) == FLEAM_COPY);
    MUST(fleam_live_drag(l, FLEAM_MOVE, 41, 50, 0) == FLEAM_COPY && fleam_live_drag(l, FLEAM_UP, 41, 50, 0) == FLEAM_COPY && fleam_live_script(l, TEXT("got")) && says(l, FLEAM_RESULT, "a.txt4"));
    MUST(fleam_live_script(l, TEXT("history.pushState(0, '', 'y'); b.style.height = '900px'; oops()")) && says(l, FLEAM_SAID, "ReferenceError") && !fleam_live_ask(l, FLEAM_RESULT, NULL, 0));
    MUST(says(l, FLEAM_ADDRESS, "https://a.test/x/") && says(l, FLEAM_MARKUP, "<button") && says(l, FLEAM_BOXES, "button") && fleam_live_height(l) > 60);
    MUST(!fleam_live_ask(l, FLEAM_KEPT, NULL, 0) && fleam_live_script(l, TEXT("localStorage.a = 1; 0")) && says(l, FLEAM_KEPT, "[\"a\",\"1\"]"));
    uint64_t again = fleam_live_open();
    MUST(fleam_live_zone(again, TEXT("europe/amsterdam")) && !fleam_live_zone(again, TEXT("Europe/Nowhere")) && fleam_live_starts(again, 1782864000000.0));
    MUST(fleam_live_keep(again, TEXT("{\"fleam\":1,\"sites\":{\"https://a.test\":{\"local\":[[\"a\",\"1\"]]}}}")) && fleam_live_load(again, TEXT("<p>"), TEXT("https://a.test/"), 80, 60));
    MUST(fleam_live_script(again, TEXT("localStorage.a + 1")) && says(again, FLEAM_RESULT, "11"));
    MUST(fleam_live_script(again, TEXT("new Date().getHours() + ' ' + new Date()")) && says(again, FLEAM_RESULT, "2 Wed Jul 01 2026 02:00:00 GMT+0200 (Central European Summer Time)") && fleam_live_close(again));
    MUST(fleam_live_resize(l, 90, 60) && !fleam_live_draw(l, 0, 60, px, sizeof px));
    MUST(fleam_live_wheel(l, 60, 50, 0, 30, 0) && fleam_live_top(l) == 30 && fleam_live_scroll(l, 10) == 10);
    /* What moves is halfway in the middle, and at its end at once when the host wants no motion. */
    MUST(fleam_live_script(l, TEXT("b.style.cssText='transition:margin-left 1s linear'; b.offsetTop; b.style.marginLeft='10px'")));
    double from = fleam_live_run(l, 100);
    MUST(from >= 100 && from <= 116);
    fleam_live_run(l, from);
    MUST(fleam_live_run(l, from + 500) <= from + 516 && fleam_live_script(l, TEXT("Math.round(parseFloat(getComputedStyle(b).marginLeft))")) && says(l, FLEAM_RESULT, "5"));
    MUST(fleam_live_motion(l, false) && fleam_live_script(l, TEXT("b.style.marginLeft='30px'; getComputedStyle(b).marginLeft + matchMedia('(prefers-reduced-motion)').matches")));
    fleam_live_run(l, from + 516);
    MUST(fleam_live_script(l, TEXT("getComputedStyle(b).marginLeft + matchMedia('(prefers-reduced-motion)').matches")) && says(l, FLEAM_RESULT, "30pxtrue"));
    /* The two kinds of handles do not go together. */
    /* A window that a script opened: its page is asked for, it can be looked at, and it closes. */
    MUST(fleam_live_popups(l, 1, true, true) && fleam_live_script(l, TEXT("w = open('two.html', 'two'); w.opener === window && open('three.html') === null")) && says(l, FLEAM_RESULT, "true"));
    fleam_live_run(l, from + 520);
    asks = live_ask(l, FLEAM_ASKS);
    MUST(strstr(asks, "\"method\":\"window\"") && strstr(asks, "\"window\":1") && strstr(asks, "\"method\":\"open\"") && strstr(asks, "\"kind\":\"page\""));
    { char *at = strstr(asks, "\"kind\":\"page\""); while (strncmp(at, "{\"id\":", 6)) at--; id = (uint32_t)strtoul(at + 6, NULL, 10); }
    free(asks);
    MUST(fleam_live_answer(l, id, 200, TEXT("content-type: text/html"), TEXT("<title>Two</title><p>two"), TEXT("https://a.test/x/two.html")));
    fleam_live_run(l, from + 530);
    MUST(says(l, FLEAM_WINDOWS, "\"name\":\"two\"") && says(l, FLEAM_WINDOWS, "\"title\":\"Two\"") && fleam_live_look(l, 1) && !fleam_live_look(l, 7) && says(l, FLEAM_ADDRESS, "two.html"));
    MUST(fleam_live_shut(l, 1) && !fleam_live_shut(l, 0) && says(l, FLEAM_ADDRESS, "/x/y") && fleam_live_script(l, TEXT("w.closed")) && says(l, FLEAM_RESULT, "true"));
    MUST(fleam_live_script(l, TEXT("onbeforeunload = e => e.preventDefault(); onpagehide = () => { localStorage.bye = 1 }; 0")) && !fleam_live_may_leave(l) && fleam_live_leave(l) && says(l, FLEAM_KEPT, "bye"));

    MUST(!fleam_height(l) && !fleam_close(l) && fleam_live_close(l) && !fleam_live_close(l) && fleam_live_run(l, 1) == -2);
    MUST(fleam_last_trap_code() == 0);
}

typedef struct { Bytes html, font; uint8_t *want; int w, h; bool same; } Job;

static void *draw_again(void *arg) {
    Job *j = arg;
    fleam_thread_enter();
    size_t n = (size_t)j->w * (size_t)j->h * 4;
    uint8_t *px = malloc(n);
    uint64_t l = fleam_open();
    j->same = fleam_add_font(l, j->font.at, j->font.len) && fleam_load(l, j->html.at, j->html.len, j->w, j->h);
    /* In strips, as a host that scrolls would. */
    for (int y = 0; y < j->h; y += 100) {
        int rows = j->h - y < 100 ? j->h - y : 100;
        j->same = j->same && fleam_draw(l, (uint32_t)y, (uint32_t)rows, px + (size_t)y * (size_t)j->w * 4, (size_t)rows * (size_t)j->w * 4);
    }
    j->same = j->same && fleam_close(l) && !memcmp(px, j->want, n);
    free(px);
    fleam_thread_leave();
    return NULL;
}

int main(int argc, char **argv) {
    if (argc < 6) { fprintf(stderr, "usage: host PAGE.html WIDTH HEIGHT OUT.ppm FONT...\n"); return 2; }
    int w = atoi(argv[2]), h = atoi(argv[3]);
    Bytes html = read_file(argv[1]), font = read_file(argv[5]);
    MUST(html.at && font.at && w > 0 && h > 0);
    size_t n = (size_t)w * (size_t)h * 4;
    uint8_t *px = malloc(n);

    uint64_t l = fleam_open();
    for (int i = 5; i < argc; i++) { Bytes f = read_file(argv[i]); MUST(fleam_add_font(l, f.at, f.len)); free(f.at); }
    MUST(fleam_load(l, html.at, html.len, w, h));
    add_files(l, argv[1]);
    MUST(fleam_draw(l, 0, (uint32_t)h, px, n));
    FILE *out = fopen(argv[4], "wb");
    MUST(out);
    fprintf(out, "P6\n%d %d\n255\n", w, h);
    for (size_t i = 0; i < n; i += 4) { MUST(px[i + 3] == 255); fwrite(px + i, 1, 3, out); }
    fclose(out);
    char *report = ask(l, FLEAM_REPORT);
    printf("%s", report);
    free(report);
    fleam_close(l);

    check_promises(font);
    check_live(font);

    /* The same page on eight threads at once, each with a handle of its own, comes out the same. */
    const char *plain = "<style>body{font:16px Inter;background:linear-gradient(#fff,#ccd)}p{box-shadow:0 2px 9px #0008;padding:9px;opacity:.9}</style><p>One<p>Two -> 3<p>Four";
    Bytes src = {(uint8_t *)plain, strlen(plain)};
    uint8_t *want = malloc(300 * 250 * 4);
    l = fleam_open();
    MUST(fleam_add_font(l, font.at, font.len) && load(l, plain, 300, 250) && fleam_draw(l, 0, 250, want, 300 * 250 * 4) && fleam_close(l));
    pthread_t t[8];
    Job jobs[8];
    for (int i = 0; i < 8; i++) { jobs[i] = (Job){src, font, want, 300, 250, false}; MUST(!pthread_create(&t[i], NULL, draw_again, &jobs[i])); }
    for (int i = 0; i < 8; i++) { pthread_join(t[i], NULL); MUST(jobs[i].same); }
    free(want), free(px), free(html.at), free(font.at);
    return 0;
}
