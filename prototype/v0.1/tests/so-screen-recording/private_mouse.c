// SPDX-License-Identifier: MIT
// CI ONLY: private screen recording fixture. Not included in product packaging.
// Uses the distribution's protocol header; it is not a runtime SmartBar dependency.
#define _POSIX_C_SOURCE 200809L
#include <wayland-client.h>
#include <linux/input-event-codes.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include <time.h>
#include "fake-input-client-protocol.h"

static struct org_kde_kwin_fake_input *input;
static void global(void *data, struct wl_registry *registry, uint32_t name,
                   const char *interface, uint32_t version) {
    (void)data;
    if (!strcmp(interface, org_kde_kwin_fake_input_interface.name) && version >= 3)
        input=wl_registry_bind(registry,name,&org_kde_kwin_fake_input_interface,3);
}
static void removed(void *data, struct wl_registry *registry, uint32_t name) {
    (void)data; (void)registry; (void)name;
}
static const struct wl_registry_listener listener={global,removed};
static void pause_ms(long ms) {
    struct timespec t={ms/1000,(ms%1000)*1000000};
    nanosleep(&t,NULL);
}
static int sync_pause(struct wl_display *display,long ms) {
    if (wl_display_roundtrip(display)<0) return 0;
    pause_ms(ms);
    return 1;
}
static void move(int x,int y) {
    org_kde_kwin_fake_input_pointer_motion_absolute(input,wl_fixed_from_int(x),wl_fixed_from_int(y));
}
static void click(uint32_t b) {
    org_kde_kwin_fake_input_button(input,b,WL_POINTER_BUTTON_STATE_PRESSED);
    org_kde_kwin_fake_input_button(input,b,WL_POINTER_BUTTON_STATE_RELEASED);
}
int main(int argc,char **argv) {
    const char *socket=getenv("WAYLAND_DISPLAY"), *runtime=getenv("XDG_RUNTIME_DIR"),
               *privateRuntime=getenv("SMARTBAR_TEST_PRIVATE_RUNTIME");
    if (!socket || strcmp(socket,"smartbar-capture-ci") || !runtime || !privateRuntime ||
        strcmp(runtime,privateRuntime) || getenv("WAYLAND_SOCKET") || getenv("DISPLAY") || argc!=3) {
        fputs("SO_CAPTURE_TEST_REFUSED\n",stderr); return 2;
    }
    char *endx,*endy;
    long x=strtol(argv[1],&endx,10),y=strtol(argv[2],&endy,10);
    if (*endx || *endy || x<0 || x>8192 || y<0 || y>8192) return 2;
    struct wl_display *display=wl_display_connect(socket);
    if (!display) return 3;
    struct wl_registry *registry=wl_display_get_registry(display);
    wl_registry_add_listener(registry,&listener,NULL);
    if (wl_display_roundtrip(display)<0 || !input) return 4;
    org_kde_kwin_fake_input_authenticate(input,"SmartBar CI","Private virtual screen recording regression");
    if (!sync_pause(display,100)) return 5;
    move((int)x,(int)y);
    if (!sync_pause(display,200)) return 5;
    click(BTN_LEFT);
    if (!sync_pause(display,300)) return 5;
    wl_display_disconnect(display);
    return 0;
}
