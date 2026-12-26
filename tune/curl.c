#include <stddef.h>
#include <errno.h>
#include <fcntl.h>
#include <spawn.h>
#include <stdio.h>
#include <sys/wait.h>

extern char **environ;

/* Runs `curl` with the settings in ROOM/ask and what it says in ROOM/said, and waits for it. Its exit status, or -1 when it could not be started. The
   library of Blood can start programs too, but brings all its threads along for that: 200 KB. */
int leech_tune_curl(const unsigned char *room, size_t len) {
    char ask[4200], said[4200];
    if (len == 0 || len > 4000) return -1;
    snprintf(ask, sizeof ask, "%.*s/ask", (int)len, (const char *)room);
    snprintf(said, sizeof said, "%.*s/said", (int)len, (const char *)room);
    char *args[] = {"curl", "-q", "--parallel", "--parallel-max", "8", "-K", ask, NULL};
    posix_spawn_file_actions_t acts;
    if (posix_spawn_file_actions_init(&acts)) return -1;
    pid_t child;
    int bad = posix_spawn_file_actions_addopen(&acts, 0, "/dev/null", O_RDONLY, 0)
        || posix_spawn_file_actions_addopen(&acts, 1, said, O_WRONLY | O_CREAT | O_TRUNC, 0600)
        || posix_spawn_file_actions_addopen(&acts, 2, "/dev/null", O_WRONLY, 0)
        || posix_spawnp(&child, "curl", &acts, NULL, args, environ);
    posix_spawn_file_actions_destroy(&acts);
    if (bad) return -1;
    int how;
    while (waitpid(child, &how, 0) < 0) if (errno != EINTR) return -1;
    return WIFEXITED(how) ? WEXITSTATUS(how) : 128;
}
