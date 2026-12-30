# fleam

An embeddable HTML and CSS renderer written in [Blood](https://blood-lang.org). Early, but it draws
whole pages: HTML and CSS in, a PNG or JSON out, and a line for everything it could not do.
`check` with a window size also names text that is cut off, sticks out or is hard to read, and the
declarations behind it with their lines.
Pictures are read from beside the page. Nothing is fetched from the network, but for `fleam open`, which has `curl` do it.
[AGENTS.md](AGENTS.md) is the guide to the project and leads to
the notes of every part, [docs/findings.md](docs/findings.md) what was measured and learned so far.

To use it from another program, build the library; [cabi/fleam.h](cabi/fleam.h) says what it does and
[cabi/host.c](cabi/host.c) and [cabi/host.mjs](cabi/host.mjs) are small hosts in C and JavaScript.

    blood build cabi --emit cdylib --rt-prefix fleam -o libfleam.so
    blood build cabi --emit staticlib --rt-prefix fleam -o libfleam.a
    sh bench/still.sh libfleam.so    # without scripts, some 5 MB smaller
    BLOOD_CPU=-mno-simd128 blood build cabi --target wasm32-unknown-unknown --emit cdylib --rt-prefix fleam -o fleam.wasm

To try a page by hand, with its scripts, in any browser: every pixel is drawn by fleam, which gets the pointer and the keys passed on.

    BLOOD_CPU=-mno-simd128 blood build cabi --target wasm32-unknown-unknown --emit cdylib --rt-prefix fleam -o cabi/fleam.wasm
    python3 -m http.server 8000    # then open http://localhost:8000/cabi/try.html, with ?page=/path/to/page.html for another page

The command line, of which [docs/agents.md](docs/agents.md) tells more, also for agents:

    blood build -o fleam
    ./fleam open https://example.com names "click @22" "draw page.png"
    ./fleam check bench/pages/08-container.html
    ./fleam render bench/pages/08-container.html out.png 1200 700 bench/fonts
    ./fleam check bench/pages/07-grid.html 1200 900 bench/fonts
    ./fleam inspect bench/pages/08-container.html 1200 700 bench/fonts
    ./fleam style bench/pages/08-container.html 1200 700
    ./fleam text bench/fonts/Inter-SemiBold.otf "Hello" out.png

`sh bench/release.sh` builds a somewhat faster one, by what a first build is seen to do on the pages in `bench`. That needs `llvm-profdata`.

## License

Apache License 2.0, see [LICENSE](LICENSE). What is in it of others: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
