#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Real filesystem/process tests; ELF fixture, no Qt/KDE or live preferences."""
import hashlib
import io
import json
import os
from pathlib import Path
import platform
import pty
import select
import signal
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time

SCRIPT=Path(__file__).resolve().parent.parent/"instalar_experimental.py"
P=Path("prototype/v0.1")
A=P/"package/contents/ui/assets"
B=P/"bin/smartbar_input_mask_probe"
S=P/"probar_islas_juntas.sh"
THEMES=(".smartbar-atardecer-provisional.json",".smartbar-runtime-theme-pack.json")
def archive(path, revision, extra=None, corrupt=False, missing_theme=False, missing_import=False, missing_sni=False, missing_sni_action=False):
    files={
        "LICENSE":b"MIT test fixture",
        "docs/LICENCIAS_RECURSOS_GRAFICOS.md":b"CC0 fixture",
        "BUILD_INFO.json":json.dumps({"format":1,"channel":"experimental","revision":revision,"architecture":platform.machine()}).encode(),
        str(B):Path("/bin/true").read_bytes(),
        str(S):b'#!/bin/bash\ntrap "exit 0" TERM INT\nwhile true; do sleep .1; done\n',
        str(P/"preview_soledad_input_mask.qml"):b"fixture",
        str(P/"preview_malvina_input_mask.qml"):b"fixture",
        str(P/"package/metadata.json"):b"{}",
        **{str(A/x):b"fixture" for x in ("so-tropical.png","so-tropical.gif","wallpapers/day.png","wallpapers/sunset.png","wallpapers/night.png","wallpapers/manifest.json")}
    }
    for name in ("FactoryNightTheme.js","FactorySunsetTheme.js","FactoryDayTheme.js"):
        files[str(A/name)]=b".pragma library\nvar preset = null\n"
    if missing_theme: del files[str(A/"FactoryNightTheme.js")]
    files[str(P/"package/contents/ui/SoledadSettings.qml")]=b'import "assets/FactoryNightTheme.js" as Night\n'
    if missing_import: files[str(P/"preview_soledad_input_mask.qml")]=b'import "Missing.qml" as Missing\n'
    if missing_sni:
        files[str(P/"scripts/leer_menu_sni_seguro.cjs")]=b"fixture"
        files[str(P/"scripts/sni_dbusmenu_reader.js")]=b"fixture"
    if missing_sni_action:
        for name in ("leer_menu_sni_seguro.cjs","sni_dbusmenu_reader.js","sni_dbusmenu_layout.js","sni_dbusmenu_action_policy.js","ejecutar_menu_sni_seguro.cjs"):
            files[str(P/"scripts"/name)]=b"fixture"
        files[str(P/"package/contents/ui/StatusNotifierIds.js")]=b"fixture"
    manifest="".join(hashlib.sha256(v).hexdigest()+"  ./"+k+"\n" for k,v in sorted(files.items())).encode()
    if corrupt: files["LICENSE"]=b"corrupted"
    with tarfile.open(path,"w:gz") as t:
        for name,data in {**files,"SHA256SUMS":manifest}.items():
            info=tarfile.TarInfo("./"+name);info.size=len(data);info.mode=0o700 if name in (str(B),str(S)) else 0o600
            t.addfile(info,io.BytesIO(data))
        if extra:
            t.addfile(extra,io.BytesIO(b"") if extra.isfile() else None)

def main():
    with tempfile.TemporaryDirectory(prefix="smartbar-install-test-") as tmp:
        root=Path(tmp)
        home=root/"home";home.mkdir()
        env={**os.environ,"HOME":str(home),"XDG_DATA_HOME":str(home/"data"),"XDG_STATE_HOME":str(home/"state"),"XDG_CONFIG_HOME":str(home/"config"),"XDG_SESSION_TYPE":"wayland","WAYLAND_DISPLAY":"synthetic"}
        managed=home/"data/plasma-smartbar-experimental";manager=managed/"manager.py";selection=managed/"selection.json"
        desktop=home/"config/autostart/plasma-smartbar-experimental.desktop"
        state=home/"state/plasma-smartbar/ensayos";state.mkdir(parents=True,mode=0o700)
        profile=state/"appearance-runtime.json";profile.write_bytes(b'{"demoSoledadOpacity":0.6}')
        kde=home/"config/plasma-org.kde.plasma.desktop-appletsrc";kde.parent.mkdir(parents=True);kde.write_bytes(b"untouched KDE")
        source=root/"old-checkout";assets=source/"package/contents/ui/assets";assets.mkdir(parents=True)
        (assets.parent/"SmartBarContent.qml").write_text("fixture")
        private_bytes=b'{"version":1,"filePath":"file:///home/example/logo.gif"}'
        for name in THEMES:(assets/name).write_bytes(private_bytes)
        a=root/"a.tar.gz";b=root/"b.tar.gz";bad=root/"bad.tar.gz"
        ra="a"*40;rb="b"*40
        archive(a,ra);archive(b,rb);archive(bad,"c"*40,corrupt=True)
        def cmd(*args,ok=True,installed=False):
            result=subprocess.run([sys.executable,str(manager if installed else SCRIPT),*map(str,args)],env=env,capture_output=True,text=True,timeout=10)
            assert (result.returncode==0)==ok,(args,result.returncode,result.stdout,result.stderr)
            return result
        def selected():return json.loads(selection.read_text())
        cmd("install",bad,ok=False)
        for option in ("missing_theme","missing_import","missing_sni","missing_sni_action"):
            archive(bad,"c"*40,**{option:True})
            cmd("install",bad,ok=False)
        assert not selection.exists()
        for malicious in ("../escape","/tmp/smartbar-test-escape","./LICENSE"):
            entry=tarfile.TarInfo(malicious)
            archive(bad,"c"*40,extra=entry)
            cmd("install",bad,ok=False)
        entry=tarfile.TarInfo("./evil-link");entry.type=tarfile.SYMTYPE;entry.linkname="/etc/passwd"
        archive(bad,"c"*40,extra=entry);cmd("install",bad,ok=False)
        assert not selection.exists() and not (root/"escape").exists()
        cmd("install",a,"--source",source)
        assert selected()=={"current":ra,"previous":None} and not desktop.exists()
        assert manager.is_file() and os.access(manager,os.X_OK)
        for name in THEMES:
            local=managed/"private"/name
            link=managed/"releases"/ra/A/name
            assert link.is_symlink() and link.resolve()==local and local.read_bytes()==private_bytes
        cmd("install",a,"--source",source)
        assert selected()=={"current":ra,"previous":None}
        # No mutation when the old test supervisor owns its shared session lock.
        import fcntl
        with (state/".islas-juntas.lock").open("a+") as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            cmd("install",b,ok=False)
            assert selected()["current"]==ra
        cmd("install",b,"--source",source)
        assert selected()=={"current":rb,"previous":ra}
        cmd("rollback",installed=True)
        assert selected()=={"current":ra,"previous":rb}
        # Do not overwrite a foreign autostart file.
        desktop.parent.mkdir();desktop.write_bytes(b"foreign")
        cmd("enable-autostart",ok=False,installed=True)
        assert desktop.read_bytes()==b"foreign"
        desktop.unlink()
        cmd("enable-autostart",installed=True)
        assert "OnlyShowIn=KDE;" in desktop.read_text() and " run\n" in desktop.read_text()
        assert json.loads(cmd("status",installed=True).stdout)["autostart"]
        cmd("disable-autostart",installed=True)
        assert not desktop.exists()
        # Launch from a real controlling PTY, then close that terminal.
        # The installed supervisor must own a separate session and survive.
        record=managed/"running.json"
        terminal,master=pty.fork()
        if terminal==0:
            os.execve(sys.executable,[sys.executable,"-c",
                "import subprocess,sys,time; subprocess.run([sys.executable,sys.argv[1],'run'],check=True); print('PTY_READY',flush=True); time.sleep(60)",
                str(manager)],env)
        try:
            output=b""
            deadline=time.monotonic()+10
            while b"PTY_READY" not in output and time.monotonic()<deadline:
                if select.select([master],[],[],.2)[0]:
                    output+=os.read(master,4096)
            assert b"PTY_READY" in output,output
            identity=json.loads(record.read_text())
            pid=identity["pid"]
            assert os.getsid(pid)==pid
            tail=Path("/proc",str(pid),"stat").read_text().rsplit(")",1)[1].split()
            assert tail[4]=="0","supervisor inherited controlling terminal"
            assert os.readlink("/proc/"+str(pid)+"/fd/0")=="/dev/null"
            os.close(master);master=None
            os.waitpid(terminal,0);terminal=None
            time.sleep(.25)
            assert json.loads(record.read_text())==identity
            assert os.getsid(pid)==pid
            cmd("rollback",ok=False,installed=True)
            cmd("uninstall",ok=False,installed=True)
            cmd("run",ok=False,installed=True)
            cmd("status",installed=True)
            cmd("stop",installed=True)
            assert not record.exists()
            # Explicit diagnostic mode retains the supervised foreground path.
            proc=subprocess.Popen([sys.executable,str(manager),"run","--foreground"],
                env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            try:
                for _ in range(100):
                    if record.exists():break
                    if proc.poll() is not None:raise AssertionError("foreground exited")
                    time.sleep(.03)
                assert record.exists()
                cmd("stop",installed=True)
                assert proc.wait(timeout=5)==0
                assert not record.exists()
            finally:
                if proc.poll() is None:proc.terminate();proc.wait(timeout=5)
        finally:
            if master is not None:os.close(master)
            if terminal is not None:
                try:os.kill(terminal,signal.SIGTERM)
                except ProcessLookupError:pass
                os.waitpid(terminal,0)
            if record.exists():cmd("stop",installed=True)
        print("INSTALL_DETACHED_PTY: real terminal closure, independent session, single instance, explicit stop and foreground diagnostic passed")
        cmd("stop",ok=False,installed=True)
        # A record matching another live process is not sufficient to signal it.
        unrelated=subprocess.Popen(["sleep","10"],env=env)
        try:
            tail=Path("/proc",str(unrelated.pid),"stat").read_text().rsplit(")",1)[1].split()
            record.write_text(json.dumps({"pid":unrelated.pid,"start":tail[19],"boot":Path("/proc/sys/kernel/random/boot_id").read_text().strip()}))
            cmd("stop",ok=False,installed=True)
            assert unrelated.poll() is None
            record.unlink()
        finally:
            unrelated.terminate();unrelated.wait(timeout=5)
        # Corrupted target prevents rollback and is not removed.
        target=managed/"releases"/rb/"LICENSE";original=target.read_bytes()
        target.write_bytes(b"bad")
        cmd("rollback",ok=False,installed=True)
        cmd("uninstall",ok=False,installed=True)
        assert selected()["current"]==ra
        target.write_bytes(original)
        (assets/THEMES[0]).write_bytes(b'{"version":1,"changed":true}')
        cmd("install",a,"--source",source,ok=False)
        assert (managed/"private"/THEMES[0]).read_bytes()==private_bytes
        cmd("enable-autostart",installed=True)
        cmd("uninstall",installed=True)
        assert selected()=={"current":None,"previous":None} and not desktop.exists()
        assert not list((managed/"releases").iterdir())
        assert profile.read_bytes()==b'{"demoSoledadOpacity":0.6}'
        assert kde.read_bytes()==b"untouched KDE"
        assert all((managed/"private"/n).read_bytes()==private_bytes for n in THEMES)
        assert (assets/THEMES[0]).read_bytes()==b'{"version":1,"changed":true}'
        print("INSTALL_EXPERIMENTAL: real isolated filesystem, rejected archive paths/links/hash, install/update/rollback, lock, stop, autostart, uninstall and user data preservation passed")

if __name__=="__main__":main()
