# SPDX-License-Identifier: MIT
# CI only, exact installed pair and the existing private virtual KWin.
import os, pathlib, re, subprocess, sys, time

session=pathlib.Path(sys.argv[1])
fixture=sys.argv[2]
private=sys.argv[3]
so=session/"soledad.log"
mal=session/"malvina.log"

def bus(*args):
    return subprocess.check_output(["busctl","--user","--timeout=4s",*args],text=True)

def since(log, offset):
    return log.read_text(errors="replace")[offset:]

def wait(log, offset, pattern, timeout=8):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        m=re.search(pattern,since(log,offset))
        if m: return m
        time.sleep(.1)
    raise AssertionError(f"missing {pattern} in {log.name}: "+since(log,offset)[-1800:])

wait(so,0,r"SmartBar atajos registrados:.*soledad")
wait(mal,0,r"SmartBar atajos registrados:.*malvina")
component=bus("call","org.kde.kglobalaccel","/kglobalaccel","org.kde.KGlobalAccel","getComponent","s","org.plasmasmartbar.Islands")
path=re.search(r'o "([^"]+)"',component).group(1)
def invoke(action):
    bus("call","org.kde.kglobalaccel",path,"org.kde.kglobalaccel.Component","invokeShortcut","s",action)
def off(log): return len(log.read_text(errors="replace"))
# The earlier wheel test may leave Malvina open. Normalize using the real action.
initial=off(mal)
invoke("openMalvina")
if wait(mal,initial,r"SmartBar atajo Malvina: (true|false)").group(1)=="true":
    initial=off(mal);invoke("openMalvina")
    wait(mal,initial,r"SmartBar atajo Malvina: false")
s,m=off(so),off(mal)
invoke("openSoledad")
wait(so,s,r"SmartBar atajo Soledad: true")
wait(so,s,r"SmartBar atajo foco Soledad: true")
wait(mal,m,r"SmartBar atajo Malvina revelación visual: true")
s,m=off(so),off(mal)
invoke("openSoledad")
wait(so,s,r"SmartBar atajo Soledad: false")
wait(mal,m,r"SmartBar atajo Malvina revelación visual: false")
# Test a real compositor-routed conventional Copilot key combination.
s,m=off(so),off(mal)
env=dict(os.environ,SMARTBAR_TEST_PRIVATE_RUNTIME=private)
subprocess.run([fixture,"--copilot"],env=env,timeout=12,check=True)
wait(mal,m,r"SmartBar atajo Malvina: true")
wait(mal,m,r"SmartBar atajo foco Malvina: true")
assert "SmartBar atajo Soledad: true" not in since(so,s),"Copilot opened wrong island"
m=off(mal)
invoke("openMalvina")
wait(mal,m,r"SmartBar atajo Malvina: false")
print("KWIN_GLOBAL_SHORTCUTS=Soledad_daemon_dispatch+focus Malvina_Copilot_private_keys+focus cue_on_off")
