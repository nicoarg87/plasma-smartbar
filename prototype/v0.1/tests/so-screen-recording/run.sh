#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Private virtual output only; no user session or screenshot is accessed.
set -euo pipefail
ulimit -c 0
mode=${1:-full}
[[ "$mode" == full || "$mode" == --preflight ]] || exit 2
if [[ "$mode" == --preflight ]] && command -v plasma-smartbar >/dev/null; then
  echo 'SO_CAPTURE_PREFLIGHT_REFUSED: product already installed'; exit 2
fi
if [[ -n "${DISPLAY:-}" || -n "${WAYLAND_DISPLAY:-}" || -n "${WAYLAND_SOCKET:-}" || "$(id -u)" = 0 ]]; then
  echo 'SO_CAPTURE_TEST_REFUSED: must be an unprivileged isolated CI session'
  exit 2
fi
unset DISPLAY WAYLAND_DISPLAY WAYLAND_SOCKET QML_IMPORT_PATH QML2_IMPORT_PATH QT_PLUGIN_PATH QT_WAYLAND_SHELL_INTEGRATION KWIN_WAYLAND_NO_PERMISSION_CHECKS
work=$(mktemp -d)
compositor="" control="" manager="" session="" groupfixture="" pipewire_pid="" wireplumber_pid=""
cleanup() {
  rc=$?
  trap - EXIT
  if [[ -n "$manager" ]] && kill -0 "$manager" 2>/dev/null; then
    plasma-smartbar stop || kill -TERM "$manager" 2>/dev/null || true
    wait "$manager" 2>/dev/null || true
  fi
  for pid in "$groupfixture" "$control" "$compositor" "$wireplumber_pid" "$pipewire_pid"; do
    if [[ -n "$pid" ]]; then kill -TERM "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  done
  if (( rc != 0 )); then
    for file in "$work/kwin.log" "$work/control.log" "$work/manager.log" "$work/groups.log" "$work/pipewire.log" "$work/wireplumber.log" "$work/spectacle.log"; do
      [[ ! -f "$file" ]] || { echo "=== ${file##*/} ==="; tail -n 35 "$file"; }
      if [[ "$file" == "$work/spectacle.log" && -f "$file" ]]; then grep -Ei "error|failed|cancel|not available|no screen|encoder|screencast.*(failed|created|stream_output)" "$file" | head -n 60 || true; fi
      if [[ "$file" == "$work/kwin.log" && -f "$file" ]]; then grep -E 'OpenGL|EGL|QPainter|screenshot|screencast|compositing' "$file" | head -n 40 || true; fi
    done
    if [[ -n "$session" ]]; then
      for island in soledad malvina; do
        file="$session/$island.log"
        if [[ -f "$file" ]]; then
          echo "=== $island diagnostic ==="
          grep -Ei 'QQmlApplicationEngine|not installed|is unavailable|QML no creó|region|región|SmartBar MALVINA|critical:|ReferenceError|TypeError|failed|Error:' "$file" | tail -n 80 || true
          grep -E 'org_kde_plasma_window_management|org_kde_plasma_window.*(app_id|title)|get_layer_surface|layer_surface_v1.*configure|wl_surface.*attach' "$file" | head -n 30 || true
          tail -n 12 "$file"
        fi
      done
    fi
  fi
  rm -rf -- "$work"
  exit "$rc"
}
trap cleanup EXIT
export HOME="$work/home" XDG_CONFIG_HOME="$work/config" XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state" XDG_CACHE_HOME="$work/cache" XDG_RUNTIME_DIR="$work/runtime"
export XDG_CURRENT_DESKTOP=KDE XDG_SESSION_DESKTOP=KDE XDG_SESSION_TYPE=wayland KDE_FULL_SESSION=true KDE_SESSION_VERSION=6
export LIBGL_ALWAYS_SOFTWARE=1
export XDG_VIDEOS_DIR="$work/home/Videos"
mkdir -m 700 "$HOME" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_STATE_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR"
# A virtual compositor is not a Plasma login: provide a generic
# private menu ONLY if the distro has no menu. No test declaration
# of any interface or executable: installation owns registration.
export XDG_MENU_PREFIX=plasma-
if [[ ! -f /etc/xdg/menus/plasma-applications.menu ]]; then
  mkdir -m 700 -p "$XDG_CONFIG_HOME/menus"
  cat > "$XDG_CONFIG_HOME/menus/plasma-applications.menu" <<'MENU'
<!DOCTYPE Menu PUBLIC "-//freedesktop//DTD Menu 1.0//EN" "http://www.freedesktop.org/standards/menu-spec/menu-1.0.dtd">
<Menu><Name>Applications</Name><DefaultAppDirs/><Include><All/></Include></Menu>
MENU
fi
mkdir "$work/model" "$XDG_DATA_HOME/applications"
proto="$(find /usr/share -path '*/plasma-wayland-protocols/*' -name fake-input.xml -print -quit)"
test -f "$proto"
wayland-scanner client-header "$proto" "$work/model/fake-input-client-protocol.h"
wayland-scanner private-code "$proto" "$work/model/fake-input-protocol.c"
cc -std=c11 -Wall -Wextra -I"$work/model" prototype/v0.1/tests/so-screen-recording/private_mouse.c "$work/model/fake-input-protocol.c" $(pkg-config --cflags --libs wayland-client) -o "$work/model/capture-mouse"
printf '[Desktop Entry]\nType=Application\nName=SmartBar private capture test\nExec="%s"\nNoDisplay=true\nX-KDE-Wayland-Interfaces=org_kde_kwin_fake_input\n' "$work/model/capture-mouse" > "$XDG_DATA_HOME/applications/org.plasmasmartbar.PrivateCaptureTest.desktop"
kbuildsycoca6 --noincremental
pipewire > "$work/pipewire.log" 2>&1 &
pipewire_pid=$!
for _ in $(seq 1 100); do
  if [[ -S "$XDG_RUNTIME_DIR/pipewire-0" ]] && timeout 2s pw-cli info 0 >/dev/null 2>&1; then break; fi
  kill -0 "$pipewire_pid"
  sleep .1
done
timeout 2s pw-cli info 0
wireplumber > "$work/wireplumber.log" 2>&1 &
wireplumber_pid=$!
# Same unprivileged executable copy as EB22; never change installed
# capabilities nor run the compositor with elevated privileges.
install -m 0755 "$(command -v kwin_wayland)" "$work/kwin_wayland"
QT_LOGGING_RULES="kwin_core.debug=true;KWIN_UTILS.debug=true;kwin_screencast.debug=true" QT_QPA_PLATFORM=offscreen "$work/kwin_wayland" --virtual --socket smartbar-capture-ci > "$work/kwin.log" 2>&1 &
compositor=$!
export WAYLAND_DISPLAY=smartbar-capture-ci
for _ in $(seq 1 150); do
  if [[ -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]] && timeout 2s wayland-info > "$work/globals" 2>/dev/null; then break; fi
  kill -0 "$compositor"
  sleep .1
done
test -s "$work/globals"
grep -F 'zwlr_layer_shell_v1' "$work/globals"
echo KWIN_VIRTUAL_CLIENT=connected
# Spectacle requires the real screenshot effect; do not spoof its DBus service.
for _ in $(seq 1 40); do
  if timeout 2s busctl --user call org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus NameHasOwner s org.kde.KWin.ScreenShot2 | grep -Fx 'b true'; then break; fi
  kill -0 "$compositor"
  sleep .25
done
timeout 2s busctl --user call org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus NameHasOwner s org.kde.KWin.ScreenShot2 | grep -Fx 'b true'
echo SO_CAPTURE_SCREENSHOT_SERVICE=owned
# KWin 6.8 restricts these globals for sandboxed clients, not every
# unsandboxed local client (wayland_server.cpp: KWinDisplay::allowInterface).
# This is observed upstream behavior, not a permission bypass.
if grep -q "org_kde_plasma_window_management" "$work/globals"; then
  echo KWIN_WINDOW_MANAGEMENT_GENERIC=advertised_by_compositor
else
  echo KWIN_WINDOW_MANAGEMENT_GENERIC=not_advertised
fi
# A real unrelated Wayland toplevel supplies a window to the KDE
# task model. Not a fake TasksModel, not a Plasma panel, not a fallback.
cat > "$work/control.cpp" <<'CPP'
#include <QApplication>
#include <QLabel>
#include <QTimer>
#include <QWindow>
#include <QScreen>
#include <cstdio>
int main(int argc,char **argv) {
    QApplication app(argc,argv);
    app.setDesktopFileName(QStringLiteral("org.smartbar.eb23.control"));
    QLabel window(QStringLiteral("Ventana de control EB23"));
    window.setWindowTitle(QStringLiteral("SmartBar EB23 control"));
    window.resize(320,180);
    // Spectacle Screen requests queryWindowInfo: guarantee the click lands
    // on a real window, not an arbitrary blank desktop coordinate.
    window.showMaximized();
    QLabel second(QStringLiteral("Segunda ventana de control"));
    second.setWindowTitle(QStringLiteral("SmartBar EB23 control 2"));
    second.resize(320,180);
    second.show();
    QTimer timer;
    QObject::connect(&timer,&QTimer::timeout,&app,[&]{
        if(window.windowHandle() && window.windowHandle()->isExposed() &&
           second.windowHandle() && second.windowHandle()->isExposed() &&
           window.isMaximized() && window.windowHandle()->screen() &&
           window.width() >= window.windowHandle()->screen()->geometry().width() - 32 &&
           window.height() >= window.windowHandle()->screen()->geometry().height() - 32) {
            const auto rect = window.windowHandle()->screen()->geometry();
            std::printf("CONTROL_EXPOSED select=%d,%d\n",rect.center().x(),rect.center().y());
            std::fflush(stdout); timer.stop();
        }
    });
    timer.start(100);
    return app.exec();
}
CPP
g++ -std=c++17 -fPIC "$work/control.cpp" $(pkg-config --cflags --libs Qt6Widgets) -o "$work/control"
QT_QPA_PLATFORM=wayland "$work/control" > "$work/control.log" 2>&1 &
control=$!
for _ in $(seq 1 100); do
  grep -q CONTROL_EXPOSED "$work/control.log" && break
  kill -0 "$control"
  sleep .1
done
grep -F CONTROL_EXPOSED "$work/control.log"
selection=$(sed -n 's/^CONTROL_EXPOSED select=\([0-9][0-9]*\),\([0-9][0-9]*\)$/\1 \2/p' "$work/control.log")
read -r SO_CAPTURE_SELECT_X SO_CAPTURE_SELECT_Y <<< "$selection"
test -n "$SO_CAPTURE_SELECT_X" && test -n "$SO_CAPTURE_SELECT_Y"
export SO_CAPTURE_SELECT_X SO_CAPTURE_SELECT_Y
export SMARTBAR_TEST_PRIVATE_RUNTIME="$work/runtime" QT_QPA_PLATFORM=wayland SO_CAPTURE_WORK="$work"
if [[ "$mode" == --preflight ]]; then
  python3 prototype/v0.1/tests/so-screen-recording/check.py /dev/null "$work/model/capture-mouse" --preflight
  exit 0
fi
plasma-smartbar install
root="$XDG_DATA_HOME/plasma-smartbar-experimental"
binary="$root/releases/$GITHUB_SHA/prototype/v0.1/bin/smartbar_input_mask_probe"
desktop="$XDG_DATA_HOME/applications/org.plasmasmartbar.ExperimentalWindowManagement.desktop"
test -x "$binary"
test -f "$desktop"
grep -Fx "Exec=\"$binary\"" "$desktop"
grep -Fx 'X-KDE-Wayland-Interfaces=org_kde_plasma_window_management' "$desktop"
test "$(grep -c '^X-KDE-.*Interfaces=' "$desktop")" = 1
echo KWIN_PRODUCT_DECLARATION=exact_executable_window_management_only
# Valid isolated sentinels. Disable automatic wallpaper schedule for
# this test profile only; do not override product defaults/code.
panel="$XDG_CONFIG_HOME/plasma-org.kde.plasma.desktop-appletsrc"
printf '[Containments][1]\nplugin=org.kde.panel\n' > "$panel"
cp "$panel" "$work/panel-original"
logroot="$XDG_STATE_HOME/plasma-smartbar/ensayos"
mkdir -m 700 -p "$logroot" "$XDG_CONFIG_HOME/PlasmaSmartBar"
appearance="$logroot/appearance-runtime.json"
printf '{"demoSoledadOpacity":0.6,"demoMalvinaOpacity":0.6}\n' > "$appearance"
cp "$appearance" "$work/appearance-original"
printf '[plasma-smartbar-v01-runtime-themes]\nautomaticEnabled=false\n[plasma-smartbar-v01-fixed-input-positions]\ngeneralSoledadOffsetV1=127\n' > "$XDG_CONFIG_HOME/PlasmaSmartBar/LayerShellProbe.conf"
test -x "$binary"
test ! -e "$XDG_CONFIG_HOME/autostart/plasma-smartbar-experimental.desktop"
# Keep the actual manager process as our child; its stop verb uses
# identity/pidfd. Software Quick rendering on virtual Wayland only.
QT_LOGGING_RULES="default.debug=true;default.info=true;qml.debug=true;qml.info=true" QT_QUICK_BACKEND=software WAYLAND_DEBUG=client plasma-smartbar run --foreground > "$work/manager.log" 2>&1 &
manager=$!
for _ in $(seq 1 100); do
  if [[ -s "$logroot/ultima_sesion.txt" ]]; then session=$(cat "$logroot/ultima_sesion.txt"); break; fi
  kill -0 "$manager"
  sleep .1
done
test -d "$session"
export EB23_SESSION="$session" EB23_MANAGER="$manager" EB23_ROOT="$root" EB23_WORK="$work"
cat > "$work/check.py" <<'PY'
import hashlib,json,os,pathlib,re,sys,time
P=pathlib.Path
session=P(os.environ["EB23_SESSION"])
root=P(os.environ["EB23_ROOT"])
work=P(os.environ["EB23_WORK"])
manager=int(os.environ["EB23_MANAGER"])
exe=root/"releases"/os.environ["GITHUB_SHA"]/"prototype/v0.1/bin/smartbar_input_mask_probe"
def proc(pid):
    tail=(P("/proc")/str(pid)/"stat").read_text().rsplit(")",1)[1].split()
    return tail[0],tail[19]
def identity(target):
    pid=target["pid"]
    try:
        state,start=proc(pid)
        return state!="Z" and start==target["start"]
    except (FileNotFoundError,ProcessLookupError):
        return False
def mapped(text):
    # Require layer-shell role, server configure, acknowledgement and buffer
    # on the SAME wl_surface, not merely a loaded plugin or client socket.
    for role,surface in re.findall(r"zwlr_layer_shell_v1[#@]\d+\.get_layer_surface\(new id zwlr_layer_surface_v1[#@](\d+), wl_surface[#@](\d+)",text):
        if all(re.search(pattern,text) for pattern in [
            rf"zwlr_layer_surface_v1[#@]{role}\.configure\(",
            rf"zwlr_layer_surface_v1[#@]{role}\.ack_configure\(",
            rf"wl_surface[#@]{surface}\.attach\(wl_buffer[#@]",
            rf"wl_surface[#@]{surface}\.commit\("]):
            return True
    return False
if sys.argv[1]=="stopped":
    targets=json.loads((work/"targets.json").read_text())
    assert all(not identity(t) for t in targets),"child survived directed stop"
    assert not (root/"running.json").exists(),"manager record remained"
    assert (session/"fin-supervisor.txt").read_text().strip()=="finished-v1"
    assert not (session/"fallo-local.txt").exists()
    print("KWIN_PAIR_STOP=2/2 gone record=removed clean=1")
    sys.exit(0)
stable=0
why="no launch record"
deadline=time.monotonic()+35
while time.monotonic()<deadline:
    try:
        assert proc(manager)[0]!="Z","manager exited"
        record=json.loads((session/"resource-launch.json").read_text())
        targets=record["targets"]
        assert sorted(t["label"] for t in targets)==["malvina","soledad"]
        assert len({t["pid"] for t in targets})==2
        assert record["artifactSha256"]==hashlib.sha256(exe.read_bytes()).hexdigest()
        assert json.loads((root/"running.json").read_text())["pid"]==manager
        for t in targets:
            pid=t["pid"]; name=t["label"]
            assert identity(t),name+" exited"
            p=P("/proc")/str(pid)
            assert (p/"exe").resolve()==exe,name+" wrong executable"
            assert (p/"fd/1").resolve()==session/(name+".log"),name+" wrong log"
            cmd=(p/"cmdline").read_bytes().split(b"\0")
            assert str(exe.parent.parent/("preview_"+name+"_input_mask.qml")).encode() in cmd
            data=(session/(name+".log")).read_text(errors="replace")
            assert re.search(r"wl_region[#@]\d+\.add\(\d+,\s*0,\s*\d+,\s*44\)",data) and re.search(r"wl_surface[#@]\d+\.set_input_region\(wl_region[#@]",data),name+" bounded region not ready"
            assert re.search(r'bind\(\d+, "org_kde_plasma_window_management"',data),name+" KDE window-management protocol not bound"
            assert mapped(data),name+" layer-shell buffer not mapped"
        stable+=1
        if stable>=5:
            (work/"targets.json").write_text(json.dumps(targets))
            print("KWIN_PAIR_READY=2/2 roots=2/2 layer_shell_buffers=2/2 stable_samples=5")
            break
    except (OSError,ValueError,AssertionError,KeyError) as err:
        why=str(err); stable=0
    time.sleep(1)
else:
    raise SystemExit("KWIN_PAIR_NOT_READY: "+why)
PY
python3 "$work/check.py" ready
export SMARTBAR_TEST_PRIVATE_RUNTIME="$work/runtime"
export QT_QPA_PLATFORM=wayland
export SO_CAPTURE_WORK="$work"
python3 prototype/v0.1/tests/so-screen-recording/check.py "$session/soledad.log" "$work/model/capture-mouse"
# Check supervisor holds the lock; stop via real manager.
if flock -n "$logroot/.islas-juntas.lock" true; then echo 'lock not held'; exit 1; fi
plasma-smartbar stop
rc=0
wait "$manager" || rc=$?
manager=""
test "$rc" = 143
python3 "$work/check.py" stopped
flock -n "$logroot/.islas-juntas.lock" true
kill -0 "$compositor" "$control"
timeout 3s wayland-info > /dev/null
cmp "$panel" "$work/panel-original"
cmp "$appearance" "$work/appearance-original"
grep -Fx 'generalSoledadOffsetV1=127' "$XDG_CONFIG_HOME/PlasmaSmartBar/LayerShellProbe.conf"
grep -Fx 'automaticEnabled=false' "$XDG_CONFIG_HOME/PlasmaSmartBar/LayerShellProbe.conf"
test ! -e "$XDG_CONFIG_HOME/autostart/plasma-smartbar-experimental.desktop"
plasma-smartbar uninstall
test ! -e "$desktop"
cmp "$panel" "$work/panel-original"
cmp "$appearance" "$work/appearance-original"
echo KWIN_SO_CAPTURE_ISOLATION=pass
