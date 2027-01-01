# SPDX-License-Identifier: MIT
# CI only: native accelerator dispatcher and keyboard from the exact private KWin.
import json,os,pathlib,re,shlex,subprocess,sys,time

session=pathlib.Path(sys.argv[1]).resolve()
fixture=pathlib.Path(sys.argv[2]).resolve()
private=pathlib.Path(sys.argv[3]).resolve()
work=private.parent
assert os.environ.get("WAYLAND_DISPLAY")=="smartbar-eb23"
assert pathlib.Path(os.environ["XDG_RUNTIME_DIR"]).resolve()==private
assert pathlib.Path(os.environ["XDG_CONFIG_HOME"]).resolve()==work/"config"
assert pathlib.Path(os.environ["HOME"]).resolve()==work/"home"
assert session.is_relative_to(work/"state") and fixture.is_relative_to(work/"model")
assert not os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_SOCKET")
editor_bin=pathlib.Path(sys.argv[4]).resolve()
assert editor_bin==work/"control"
so=session/"soledad.log"; mal=session/"malvina.log"
service="org.kde.kglobalaccel"; root="/kglobalaccel"; iface="org.kde.KGlobalAccel"
component_id="org.plasmasmartbar.Islands"
def bus(*args):
    return subprocess.check_output(["busctl","--user","--timeout=4s",*args],text=True)
def since(log,offset): return log.read_text(errors="replace")[offset:]
def off(log): return len(log.read_text(errors="replace"))
def wait(log,offset,pattern,timeout=8):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        m=re.search(pattern,since(log,offset))
        if m:
            print(log.name,m.group(0),flush=True)
            return m
        time.sleep(.1)
    raise AssertionError(f"missing {pattern} in {log.name}: "+since(log,offset)[-1800:])
wait(so,0,r"SmartBar atajos registrados:.*soledad.*")
wait(mal,0,r"SmartBar atajos registrados:.*malvina.*")
component=bus("call",service,root,iface,"getComponent","s",component_id)
component_path=re.search(r'o "([^"]+)"',component).group(1)
ids={"openSoledad":[component_id,"openSoledad","Plasma SmartBar Islands","Abrir launcher de Soledad"],
     "openMalvina":[component_id,"openMalvina","Plasma SmartBar Islands","Abrir buscador de Malvina"],
     "foreignLauncher":["org.smartbar.eb23.foreign","foreignLauncher","Private external launcher","Private launcher fixture"]}
def keys_for(action):
    words=shlex.split(bus("call",service,root,iface,"shortcut","as","4",*ids[action]))
    assert words[0]=="ai" and len(words)==2+int(words[1]),words
    return [int(k) for k in words[2:] if int(k)]
def assign(action,keys):
    # Same daemon operation as KDE configuration; exclusively private test session actions.
    bus("call",service,root,iface,"setForeignShortcut","asai","4",*ids[action],str(len(keys)),*map(str,keys))
    assert set(keys_for(action))==set(keys),(action,keys,keys_for(action))
def invoke(action):
    bus("call",service,component_path,"org.kde.kglobalaccel.Component","invokeShortcut","s",action)
def press(key):
    env=dict(os.environ,SMARTBAR_TEST_PRIVATE_RUNTIME=str(private))
    subprocess.run([str(fixture),key],env=env,timeout=12,check=True)
meta=0x10000000; copilot_f23=0x13000046; copilot_touchpad=0x13000112
orig_so=keys_for("openSoledad");orig_mal=keys_for("openMalvina")
foreign_keys=keys_for("foreignLauncher")
print("KWIN_SHORTCUT_ASSIGNMENTS_WITH_CONFLICT",orig_so,orig_mal,foreign_keys,flush=True)
assert meta not in orig_so and not orig_so,"SmartBar silently stole an occupied key"
assert meta in foreign_keys and len(foreign_keys)==2
assert copilot_f23 in orig_mal and copilot_touchpad in orig_mal
wait(so,0,r'SmartBar atajos estado:.*soledad.*conflict.*Private external launcher')
# No pointer activity in either island has occurred yet. A real unrelated
# Wayland text editor receives an injected letter immediately before each
# opening gesture, proving the compositor's keyboard focus is elsewhere.
editor_log=work/"hotkeys-external.log"
def foreign_focus():
    start=off(editor_log)
    press("--focus-external")
    wait(editor_log,start,r"EXTERNAL_TYPED active=1 focused=1")
def verify_open(key,action,other,cue=False):
    foreign_focus()
    s,m=off(so),off(mal)
    target,offset=(so,s) if action=="Soledad" else (mal,m)
    other_log,other_offset=(mal,m) if action=="Soledad" else (so,s)
    press(key)
    wait(target,offset,rf"SmartBar atajo global recibido:.*{action.lower()}")
    wait(target,offset,rf"SmartBar atajo {action}: true")
    wait(target,offset,rf"SmartBar atajo foco {action}: true")
    assert f"SmartBar atajo {other}: true" not in since(other_log,other_offset)
    if cue:
        wait(mal,m,r"SmartBar atajo Malvina revelación visual: true")
    # Prove that a real ordinary key arrives at the island, not merely
    # a QML focus flag. Erase it without executing a search.
    typed_before=off(target);foreign_before=off(editor_log)
    press("--editor-key")
    wait(target,typed_before,r"wl_keyboard[#@]\d+\.key\([^,\n]+,\s*[^,\n]+,\s*45,\s*1\)")
    wait(target,typed_before,r"wl_keyboard[#@]\d+\.key\([^,\n]+,\s*[^,\n]+,\s*14,\s*1\)")
    assert "EXTERNAL_TYPED" not in since(editor_log,foreign_before),"typing stayed in foreign editor"
    s,m=off(so),off(mal)
    target,offset=(so,s) if action=="Soledad" else (mal,m)
    press(key)
    wait(target,offset,rf"SmartBar atajo {action}: false")
    if cue:
        wait(mal,m,r"SmartBar atajo Malvina revelación visual: false")
    if action=="Malvina":
        wait(mal,m,r"zwlr_layer_surface_v1[#@]\d+\.set_keyboard_interactivity\(0\)")
    print(f"KWIN_FOREIGN_FOCUS_HOTKEY={key}:{action}:open_focus_close",flush=True)
with editor_log.open("w") as out:
    editor=subprocess.Popen([str(editor_bin),"--hotkeys"],env=dict(os.environ,QT_QPA_PLATFORM="wayland"),stdout=out,stderr=subprocess.STDOUT)
    try:
        time.sleep(1)
        assert editor.poll() is None,"foreign editor exited"
        # First prove that the occupied key goes to the other registered
        # launcher, not SmartBar, while a foreign editor has the focus.
        foreign_focus()
        conflict_log=work/"conflict.log";co=off(conflict_log);s0=off(so)
        press("--super")
        wait(conflict_log,co,r"FOREIGN_LAUNCHER_ACTIVATED")
        assert "SmartBar atajo global recibido:" not in since(so,s0)
        # Emulate explicit reassignment in KDE settings, not product stealing.
        remaining=[k for k in foreign_keys if k!=meta]
        assign("foreignLauncher",remaining)
        assign("openSoledad",[meta])
        assert keys_for("foreignLauncher")==remaining
        wait(so,s0,r'SmartBar atajos estado:.*soledad.*assigned')
        print("KWIN_META_CONFLICT=detected no_steal reassigned other_binding_preserved",flush=True)
        orig_so=keys_for("openSoledad")
        verify_open("--super","Soledad","Malvina",True)
        verify_open("--copilot","Malvina","Soledad")
        assert 0x10000020 in orig_mal,"Meta+Space not assigned"
        verify_open("--meta-space","Malvina","Soledad")
        # Swap only the two approved keys; retain unrelated alternative.
        try:
            assign("openSoledad",[])
            assign("openMalvina",[])
            assign("openSoledad",[copilot_f23,copilot_touchpad])
            assign("openMalvina",[meta]+[k for k in orig_mal if k not in [copilot_f23,copilot_touchpad]])
            verify_open("--copilot","Soledad","Malvina",True)
            verify_open("--super","Malvina","Soledad")
        finally:
            assign("openSoledad",[])
            assign("openMalvina",[])
            assign("openSoledad",orig_so)
            assign("openMalvina",orig_mal)
        # Run after all no-pointer shortcut checks. Prove real pointer/ESC
        # reaches the installed island and the visible hover latch clears.
        foreign_focus()
        time.sleep(.5)
        m=off(mal)
        press("--malvina-autohide")
        trace=since(mal,m)
        # Exact visibility signal, not top-level mapped transparent hotspot.
        vis=re.findall(r"SmartBar MALVINA isla visible:\s+(true|false)",trace)
        assert vis==["true","false"],("unexpected island visibility",vis,trace[-2500:])
        rearmed=trace.find("SmartBar MALVINA autoocultamiento rearmado tras popup")
        assert rearmed>=0 and trace.find("SmartBar MALVINA isla visible: false")>rearmed,trace[-2500:]
        assert re.search(r"wl_keyboard[#@]\d+\.key\([^,\n]+,\s*[^,\n]+,\s*1,\s*1\)",trace),"Escape did not reach Malvina"
        time.sleep(.5)
        assert re.findall(r"SmartBar MALVINA isla visible:\s+(true|false)",since(mal,m))==vis
        print("KWIN_MALVINA_AUTOHIDE_AFTER_POPUP=hover_open_exit_escape_hidden_stable",flush=True)
        # Measure the actual installed pair, not the fixture processes or
        # compositor. This is a functional provenance check, no CPU threshold.
        report=json.loads(subprocess.check_output([
            "node","prototype/v0.1/scripts/medir_recursos.cjs",
            "--smartbar","--installed","idle","1000","3"],text=True,timeout=20))
        assert report["targetSelection"]=="unique_installed_smartbar_pair_same_executable"
        assert report["malvinaVisibility"]=={
            "scope":"malvina_logical_visibility_from_private_log_not_compositor",
            "stateAtStart":False,"stateAtEnd":False,"loggedTransitions":0,
            "classification":"hidden"},report["malvinaVisibility"]
        print("KWIN_RESOURCE_MALVINA_VISIBILITY=installed_pair_hidden_log_verified",flush=True)
    finally:
        editor.terminate()
        editor.wait(timeout=10)
print("KWIN_GLOBAL_SHORTCUTS=Super+Copilot+MetaSpace default_and_swapped foreign_focus open_close real_private_keys")
