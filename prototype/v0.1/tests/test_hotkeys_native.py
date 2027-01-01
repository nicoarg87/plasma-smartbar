# SPDX-License-Identifier: MIT
# CI only: native accelerator dispatcher and keyboard from the exact private KWin.
import os,pathlib,re,shlex,subprocess,sys,time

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
     "openMalvina":[component_id,"openMalvina","Plasma SmartBar Islands","Abrir buscador de Malvina"]}
def keys_for(action):
    words=shlex.split(bus("call",service,root,iface,"shortcut","as","4",*ids[action]))
    assert words[0]=="ai" and len(words)==2+int(words[1]),words
    return [int(k) for k in words[2:] if int(k)]
def assign(action,keys):
    # Same daemon operation as KDE configuration; exclusively private fixture actions.
    bus("call",service,root,iface,"setForeignShortcut","asai","4",*ids[action],str(len(keys)),*map(str,keys))
    assert set(keys_for(action))==set(keys),(action,keys,keys_for(action))
def invoke(action):
    bus("call",service,component_path,"org.kde.kglobalaccel.Component","invokeShortcut","s",action)
def press(key):
    env=dict(os.environ,SMARTBAR_TEST_PRIVATE_RUNTIME=str(private))
    subprocess.run([str(fixture),key],env=env,timeout=12,check=True)
meta=0x10000000; copilot_f23=0x13000046; copilot_touchpad=0x13000112
orig_so=keys_for("openSoledad");orig_mal=keys_for("openMalvina")
print("KWIN_SHORTCUT_ASSIGNMENTS",orig_so,orig_mal,flush=True)
assert meta in orig_so and copilot_f23 in orig_mal and copilot_touchpad in orig_mal
# Earlier wheel test can leave Malvina open. Normalize via the actual service.
initial=off(mal)
invoke("openMalvina")
if wait(mal,initial,r"SmartBar atajo Malvina: (true|false)").group(1)=="true":
    initial=off(mal);invoke("openMalvina")
    wait(mal,initial,r"SmartBar atajo Malvina: false")
# Actual isolated keyboard: Meta alone -> Soledad; no focus theft from visual cue.
s,m=off(so),off(mal)
press("--super")
wait(so,s,r"SmartBar atajo Soledad: true")
wait(so,s,r"SmartBar atajo foco Soledad: true")
wait(mal,m,r"SmartBar atajo Malvina revelación visual: true")
s,m=off(so),off(mal)
invoke("openSoledad")
wait(so,s,r"SmartBar atajo Soledad: false")
wait(mal,m,r"SmartBar atajo Malvina revelación visual: false")
# Conventional Copilot evdev code: KDE receives the layout-resolved keysym.
s,m=off(so),off(mal)
press("--copilot")
wait(mal,m,r"SmartBar atajo Malvina: true")
wait(mal,m,r"SmartBar atajo foco Malvina: true")
assert "SmartBar atajo Soledad: true" not in since(so,s),"Copilot opened wrong island"
m=off(mal);invoke("openMalvina")
wait(mal,m,r"SmartBar atajo Malvina: false")
# Swap only the two approved keys (retain unrelated Malvina alternative).
try:
    assign("openSoledad",[])
    assign("openMalvina",[])
    assign("openSoledad",[copilot_f23,copilot_touchpad])
    assign("openMalvina",[meta]+[k for k in orig_mal if k not in [copilot_f23,copilot_touchpad]])
    s,m=off(so),off(mal)
    press("--copilot")
    wait(so,s,r"SmartBar atajo Soledad: true")
    wait(so,s,r"SmartBar atajo foco Soledad: true")
    assert "SmartBar atajo Malvina: true" not in since(mal,m)
    s=off(so);invoke("openSoledad");wait(so,s,r"SmartBar atajo Soledad: false")
    s,m=off(so),off(mal)
    press("--super")
    wait(mal,m,r"SmartBar atajo Malvina: true")
    wait(mal,m,r"SmartBar atajo foco Malvina: true")
    assert "SmartBar atajo Soledad: true" not in since(so,s)
    m=off(mal);invoke("openMalvina");wait(mal,m,r"SmartBar atajo Malvina: false")
finally:
    assign("openSoledad",[])
    assign("openMalvina",[])
    assign("openSoledad",orig_so)
    assign("openMalvina",orig_mal)
print("KWIN_GLOBAL_SHORTCUTS=Super+Copilot default_and_swapped focus cue_on_off real_private_keys")
