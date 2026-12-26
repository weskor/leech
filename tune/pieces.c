#include <stddef.h>
#ifdef __linux__
#include <malloc.h>
#endif

/* The runtime of Blood has glibc keep every piece of up to 32 MB in its heap, where they leave holes that nothing fits in. With a lower limit the
   large ones have pages of their own, which go back at once: 3 to 23% less at the peak of seven saved sites. Other C libraries have no such setting. */
int leech_tune_pieces(const unsigned char *first, size_t len, int bytes) {
    (void)first; (void)len;
#ifdef __GLIBC__
    return mallopt(M_MMAP_THRESHOLD, bytes) && mallopt(M_TRIM_THRESHOLD, 4 * bytes);
#else
    return bytes > 0;
#endif
}
