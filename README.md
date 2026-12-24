# leech

An embeddable HTML and CSS renderer written in [Blood](https://blood-lang.org). Early, but it draws
whole pages: HTML and CSS in, a PNG or JSON out, and a line for everything it could not do.
`check` with a window size also names text that is cut off, sticks out or is hard to read, and the
declarations behind it with their lines.
Pictures are read from beside the page; nothing is fetched from the network.
[AGENTS.md](AGENTS.md) has the plan and the
current state, [docs/findings.md](docs/findings.md) what was measured and learned so far.

    blood build -o leech
    ./leech check bench/pages/08-container.html
    ./leech render bench/pages/08-container.html out.png 1200 700 bench/fonts
    ./leech check bench/pages/07-grid.html 1200 900 bench/fonts
    ./leech inspect bench/pages/08-container.html 1200 700 bench/fonts
    ./leech style bench/pages/08-container.html 1200 700
    ./leech text bench/fonts/Inter-SemiBold.otf "Hello" out.png
