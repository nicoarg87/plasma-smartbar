// SPDX-License-Identifier: MIT
// Three genuine xdg toplevels in ONE private client/PID: two share an
// absolute desktop-file ID, one has a different ID. No input or activation.
#define _POSIX_C_SOURCE 200809L
#include <wayland-client.h>
#include "xdg-shell-client-protocol.h"
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

struct fixture {
    struct wl_display *display;
    struct wl_compositor *compositor;
    struct wl_shm *shm;
    struct xdg_wm_base *shell;
    int mapped;
    int running;
};
struct sample {
    struct fixture *fixture;
    struct wl_surface *surface;
    struct xdg_surface *xdg;
    struct xdg_toplevel *toplevel;
    struct wl_buffer *buffer;
    int mapped;
};

static void ping(void *data, struct xdg_wm_base *shell, uint32_t serial)
{
    (void)data;
    xdg_wm_base_pong(shell, serial);
}
static const struct xdg_wm_base_listener shell_listener = { .ping = ping };

static void global(void *data, struct wl_registry *registry, uint32_t name, const char *interface, uint32_t version)
{
    struct fixture *f = data;
    (void)version;
    if (strcmp(interface, wl_compositor_interface.name) == 0)
        f->compositor = wl_registry_bind(registry, name, &wl_compositor_interface, 1);
    else if (strcmp(interface, wl_shm_interface.name) == 0)
        f->shm = wl_registry_bind(registry, name, &wl_shm_interface, 1);
    else if (strcmp(interface, xdg_wm_base_interface.name) == 0) {
        f->shell = wl_registry_bind(registry, name, &xdg_wm_base_interface, 1);
        xdg_wm_base_add_listener(f->shell, &shell_listener, f);
    }
}
static void removed(void *data, struct wl_registry *registry, uint32_t name)
{ (void)data; (void)registry; (void)name; }
static const struct wl_registry_listener registry_listener = { .global = global, .global_remove = removed };

enum { WIDTH = 240, HEIGHT = 120, STRIDE = WIDTH * 4, BYTES = STRIDE * HEIGHT };
static struct wl_buffer *buffer(struct fixture *f)
{
    char path[] = "/tmp/t56-group-buffer-XXXXXX";
    int fd = mkstemp(path);
    if (fd < 0) return NULL;
    unlink(path);
    if (ftruncate(fd, BYTES) != 0) { close(fd); return NULL; }
    uint32_t *pixels = mmap(NULL, BYTES, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    if (pixels == MAP_FAILED) { close(fd); return NULL; }
    for (int i = 0; i < WIDTH * HEIGHT; ++i) pixels[i] = 0xff1d556e;
    struct wl_shm_pool *pool = wl_shm_create_pool(f->shm, fd, BYTES);
    struct wl_buffer *result = wl_shm_pool_create_buffer(pool, 0, WIDTH, HEIGHT, STRIDE, WL_SHM_FORMAT_XRGB8888);
    wl_shm_pool_destroy(pool);
    munmap(pixels, BYTES);
    close(fd);
    return result;
}

static void configured(void *data, struct xdg_surface *xdg, uint32_t serial)
{
    struct sample *w = data;
    xdg_surface_ack_configure(xdg, serial);
    if (w->mapped) return;
    wl_surface_attach(w->surface, w->buffer, 0, 0);
    wl_surface_damage(w->surface, 0, 0, WIDTH, HEIGHT);
    wl_surface_commit(w->surface);
    w->mapped = 1;
    if (++w->fixture->mapped == 3) {
        wl_display_flush(w->fixture->display);
        puts("T56_GROUP_FIXTURE=3 same_pid two_app_ids");
        fflush(stdout);
    }
}
static const struct xdg_surface_listener surface_listener = { .configure = configured };
static void toplevel_configured(void *data, struct xdg_toplevel *toplevel, int32_t width, int32_t height, struct wl_array *states)
{ (void)data; (void)toplevel; (void)width; (void)height; (void)states; }
static void closed(void *data, struct xdg_toplevel *toplevel)
{ (void)toplevel; ((struct sample *)data)->fixture->running = 0; }
static const struct xdg_toplevel_listener toplevel_listener = { .configure = toplevel_configured, .close = closed };

int main(int argc, char **argv)
{
    if (argc != 3 || argv[1][0] != '/' || argv[2][0] != '/' || strcmp(argv[1], argv[2]) == 0 ||
        access(argv[1], R_OK) != 0 || access(argv[2], R_OK) != 0) return 2;
    struct fixture f = { .display = wl_display_connect(NULL), .running = 1 };
    if (!f.display) return 3;
    struct wl_registry *registry = wl_display_get_registry(f.display);
    wl_registry_add_listener(registry, &registry_listener, &f);
    if (wl_display_roundtrip(f.display) < 0 || !f.compositor || !f.shm || !f.shell) return 4;
    struct sample windows[3] = {0};
    const char *titles[] = { "T56 Alpha one", "T56 Alpha two", "T56 Beta" };
    for (int i = 0; i < 3; ++i) {
        struct sample *w = &windows[i];
        w->fixture = &f;
        w->buffer = buffer(&f);
        if (!w->buffer) return 5;
        w->surface = wl_compositor_create_surface(f.compositor);
        w->xdg = xdg_wm_base_get_xdg_surface(f.shell, w->surface);
        xdg_surface_add_listener(w->xdg, &surface_listener, w);
        w->toplevel = xdg_surface_get_toplevel(w->xdg);
        xdg_toplevel_add_listener(w->toplevel, &toplevel_listener, w);
        xdg_toplevel_set_app_id(w->toplevel, i == 2 ? argv[2] : argv[1]);
        xdg_toplevel_set_title(w->toplevel, titles[i]);
        wl_surface_commit(w->surface);
    }
    while (f.running && wl_display_dispatch(f.display) >= 0) {}
    wl_display_disconnect(f.display);
    return 0;
}
