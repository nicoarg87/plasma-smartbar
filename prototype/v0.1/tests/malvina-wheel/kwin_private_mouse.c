// SPDX-License-Identifier: MIT
// CI ONLY: private virtual KWin fixture. Not included in product packaging.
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
static int keyboard_mode;
static void global(void *data, struct wl_registry *registry, uint32_t name,
                   const char *interface, uint32_t version) {
    (void)data;
    const uint32_t required=keyboard_mode?4:3;
    if (!strcmp(interface, org_kde_kwin_fake_input_interface.name) && version >= required)
        input=wl_registry_bind(registry,name,&org_kde_kwin_fake_input_interface,required);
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
static void axis(int amount) {
    org_kde_kwin_fake_input_axis(input,WL_POINTER_AXIS_VERTICAL_SCROLL,wl_fixed_from_int(amount));
}
int main(int argc,char **argv) {
    if (argc==2 && !strcmp(argv[1],"--copilot")) keyboard_mode=1;
    else if (argc==2 && !strcmp(argv[1],"--super")) keyboard_mode=2;
    else if (argc==2 && !strcmp(argv[1],"--meta-space")) keyboard_mode=3;
    else if (argc==2 && !strcmp(argv[1],"--focus-external")) keyboard_mode=4;
    else if (argc==2 && !strcmp(argv[1],"--editor-key")) keyboard_mode=5;
    else if (argc==2 && !strcmp(argv[1],"--malvina-autohide")) keyboard_mode=6;
    else if (argc!=1) return 2;
    // Fail closed outside the named CI compositor and its private runtime.
    const char *socket=getenv("WAYLAND_DISPLAY"), *runtime=getenv("XDG_RUNTIME_DIR"),
               *privateRuntime=getenv("SMARTBAR_TEST_PRIVATE_RUNTIME");
    if (!socket || strcmp(socket,"smartbar-eb23") || !runtime || !privateRuntime ||
        strcmp(runtime,privateRuntime) || getenv("WAYLAND_SOCKET") || getenv("DISPLAY")) {
        fputs("MALVINA_TEST_REFUSED: not private virtual KWin\n",stderr); return 2;
    }
    struct wl_display *display=wl_display_connect(socket);
    if (!display) return 3;
    struct wl_registry *registry=wl_display_get_registry(display);
    wl_registry_add_listener(registry,&listener,NULL);
    if (wl_display_roundtrip(display)<0 || !input) {
        fputs("MALVINA_TEST_NO_PRIVATE_FAKE_INPUT\n",stderr); return 4;
    }
    org_kde_kwin_fake_input_authenticate(input,"SmartBar CI","Private virtual Malvina regression");
    if (!sync_pause(display,100)) return 5;
    if (keyboard_mode==6) {
        // Reveal via actual hover, open the existing magnifier, then move
        // outside while the editor remains open. ESC closes without a
        // pointer movement or browser dispatch. Wait beyond the hide margin.
        move(640,400); if (!sync_pause(display,500)) return 5;
        move(60,22); if (!sync_pause(display,1000)) return 5;
        click(BTN_LEFT); if (!sync_pause(display,800)) return 5;
        move(640,400); if (!sync_pause(display,700)) return 5;
        org_kde_kwin_fake_input_keyboard_key(input,KEY_ESC,WL_KEYBOARD_KEY_STATE_PRESSED);
        if (!sync_pause(display,50)) return 5;
        org_kde_kwin_fake_input_keyboard_key(input,KEY_ESC,WL_KEYBOARD_KEY_STATE_RELEASED);
        if (!sync_pause(display,900)) return 5;
        wl_display_disconnect(display);
        puts("SMARTBAR_MALVINA_AUTOHIDE_PRIVATE_INPUT_SENT=hover_open_exit_escape");
        return 0;
    }
    if (keyboard_mode==5) {
        // Send a harmless letter and erase it; no Enter or external dispatch.
        const uint32_t keys[]={KEY_X,KEY_BACKSPACE};
        for (int i=0;i<2;++i) {
            org_kde_kwin_fake_input_keyboard_key(input,keys[i],WL_KEYBOARD_KEY_STATE_PRESSED);
            if (!sync_pause(display,50)) return 5;
            org_kde_kwin_fake_input_keyboard_key(input,keys[i],WL_KEYBOARD_KEY_STATE_RELEASED);
            if (!sync_pause(display,75)) return 5;
        }
        wl_display_disconnect(display);
        puts("SMARTBAR_EDITOR_TEST_PRIVATE_KEYS_SENT=X_BACKSPACE");
        return 0;
    }
    if (keyboard_mode==4) {
        // Click the private maximized editor, well away from either island.
        // A real text event proves this foreign application owns keyboard focus.
        move(640,400);
        if (!sync_pause(display,150)) return 5;
        click(BTN_LEFT);
        if (!sync_pause(display,200)) return 5;
        org_kde_kwin_fake_input_keyboard_key(input,KEY_A,WL_KEYBOARD_KEY_STATE_PRESSED);
        if (!sync_pause(display,50)) return 5;
        org_kde_kwin_fake_input_keyboard_key(input,KEY_A,WL_KEYBOARD_KEY_STATE_RELEASED);
        if (!sync_pause(display,100)) return 5;
        wl_display_disconnect(display);
        puts("SMARTBAR_EXTERNAL_TEST_PRIVATE_KEYS_SENT=A");
        return 0;
    }
    if (keyboard_mode) {
        // Conventional Copilot scancode sequence, only in this private compositor.
        const uint32_t keys[]={KEY_LEFTMETA,keyboard_mode==3?KEY_SPACE:KEY_LEFTSHIFT,KEY_F23};
        const int count=keyboard_mode==1?3:keyboard_mode==3?2:1;
        for (int i=0;i<count;++i) {
            org_kde_kwin_fake_input_keyboard_key(input,keys[i],WL_KEYBOARD_KEY_STATE_PRESSED);
            if (!sync_pause(display,50)) return 5;
        }
        for (int i=count-1;i>=0;--i) {
            org_kde_kwin_fake_input_keyboard_key(input,keys[i],WL_KEYBOARD_KEY_STATE_RELEASED);
            if (!sync_pause(display,50)) return 5;
        }
        wl_display_disconnect(display);
        puts(keyboard_mode==1?"SMARTBAR_COPILOT_TEST_PRIVATE_KEYS_SENT=Meta+Shift+F23":keyboard_mode==3?"SMARTBAR_META_SPACE_TEST_PRIVATE_KEYS_SENT=Meta+Space":"SMARTBAR_SUPER_TEST_PRIVATE_KEYS_SENT=Meta_only");
        return 0;
    }
    // Hover reveals Malvina. Use the actual magnifier, then tabs and providers.
    move(60,22);
    if (!sync_pause(display,1000)) return 5;
    click(BTN_LEFT);
    if (!sync_pause(display,1000)) return 5;
    move(32,65);
    if (!sync_pause(display,150)) return 5;
    // KWin virtual protocol axis units: 10 maps to one Qt 120-angle detent.
    axis(10); if (!sync_pause(display,150)) return 5;
    axis(10); if (!sync_pause(display,150)) return 5;
    axis(10); if (!sync_pause(display,150)) return 5;
    move(32,108);
    if (!sync_pause(display,150)) return 5;
    axis(-10); if (!sync_pause(display,150)) return 5;
    click(BTN_MIDDLE);
    if (!sync_pause(display,200)) return 5;
    // Second click executes via the existing URL policy. Empty query is
    // intentionally rejected: no browser or network action in this CI.
    click(BTN_MIDDLE);
    if (!sync_pause(display,200)) return 5;
    move(32,65); if (!sync_pause(display,150)) return 5;
    axis(10); if (!sync_pause(display,150)) return 5;
    org_kde_kwin_fake_input_button(input,BTN_MIDDLE,WL_POINTER_BUTTON_STATE_PRESSED);
    if (!sync_pause(display,900)) return 5;
    move(54,65); if (!sync_pause(display,150)) return 5;
    org_kde_kwin_fake_input_button(input,BTN_MIDDLE,WL_POINTER_BUTTON_STATE_RELEASED);
    if (!sync_pause(display,200)) return 5;
    wl_display_disconnect(display);
    puts("MALVINA_TEST_PRIVATE_MOUSE_SENT=5_axes_4_clicks");
    return 0;
}
