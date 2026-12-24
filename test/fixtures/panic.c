/* Source of the fixture ELF files; see build.sh. */
volatile int *volatile target;

static inline __attribute__((always_inline)) void store(int v)
{
    *target = v;
}

__attribute__((noinline)) void fault(int v)
{
    store(v + 1);
}

__attribute__((noinline)) int middle(int v)
{
    fault(v * 2);
    return v + 5;
}

__attribute__((noinline)) void tail(int v)
{
    middle(v + 3);
}

__attribute__((noinline)) void entry(void)
{
    target = 0;
    tail(4);
}

void _start(void)
{
    entry();
    for (;;) {
    }
}
