#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Local experimental release manager. Never edits Plasma configuration."""
import argparse
import contextlib
import fcntl
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import platform
import re
import select
import shutil
import signal
import stat
import subprocess
import sys
import tarfile
import tempfile
import time

os.umask(0o077)
P = Path("prototype/v0.1")
ASSETS = P / "package/contents/ui/assets"
THEME_MODULES = ("FactoryNightTheme.js", "FactorySunsetTheme.js", "FactoryDayTheme.js")
PRIVATE = (".smartbar-atardecer-provisional.json", ".smartbar-runtime-theme-pack.json")
CATALOG = P / "package/contents/ui/.smartbar-app-catalog-preview.json"
BIN = P / "bin/smartbar_input_mask_probe"
SUPERVISOR = P / "probar_islas_juntas.sh"
REV = re.compile(r"[0-9a-f]{40}")
MAX_TOTAL = 256 * 1024 * 1024
MAX_FILES = 4096
WINDOW_DESKTOP = "org.plasmasmartbar.ExperimentalWindowManagement.desktop"

def fail(message):
    raise ValueError(message)

def xdg(name, default):
    value = os.environ.get(name)
    p = Path(value) if value else Path.home() / default
    if not p.is_absolute():
        fail("Ruta XDG no absoluta")
    return p

def private_dir(p):
    p.mkdir(parents=True, exist_ok=True, mode=0o700)
    s = p.lstat()
    if not stat.S_ISDIR(s.st_mode) or s.st_uid != os.getuid() or s.st_mode & 0o077:
        fail("Directorio privado no seguro: " + str(p))
    return p

def regular(p, limit=MAX_TOTAL):
    s = p.lstat()
    if not stat.S_ISREG(s.st_mode) or s.st_uid != os.getuid() or s.st_size > limit:
        fail("Archivo no regular, ajeno o excedido: " + str(p))
    return p

def present(p):
    return p.exists() or p.is_symlink()

def read(p, limit=MAX_TOTAL):
    return regular(p, limit).read_bytes()

def atomic(p, data, mode=0o600):
    if present(p):
        regular(p)
    fd, tmp = tempfile.mkstemp(prefix=".write-", dir=p.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
            os.fchmod(f.fileno(), mode)
        os.replace(tmp, p)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

@contextlib.contextmanager
def lock(p):
    fd = os.open(p, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    try:
        s = os.fstat(fd)
        if not stat.S_ISREG(s.st_mode) or s.st_uid != os.getuid():
            fail("Bloqueo no regular")
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            fail("SmartBar está en uso; cerrá la sesión antes de esta operación.")
        yield
    finally:
        os.close(fd)

def safe_name(name):
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts or not re.fullmatch(r"[A-Za-z0-9_./+-]+", name):
        fail("Ruta no admitida en el paquete")
    return Path(*p.parts)

def extract(archive, dest):
    regular(archive, MAX_TOTAL)
    total = count = 0
    seen = set()
    with tarfile.open(archive, "r:gz") as t:
        for m in t:
            count += 1
            if count > MAX_FILES:
                fail("Demasiadas entradas")
            rel = safe_name(m.name)
            if rel in seen:
                fail("Entrada duplicada")
            seen.add(rel)
            target = dest / rel
            if m.isdir():
                target.mkdir(parents=True, exist_ok=True, mode=0o700)
                continue
            if not m.isfile() or m.size < 0 or m.mode & 0o7000:
                fail("Entrada no regular en paquete")
            total += m.size
            if total > MAX_TOTAL:
                fail("Paquete descomprimido excedido")
            target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            with t.extractfile(m) as src, target.open("xb") as out:
                shutil.copyfileobj(src, out, 1024 * 1024)
            if target.stat().st_size != m.size:
                fail("Archivo incompleto")
            target.chmod(0o700 if m.mode & 0o111 else 0o600)

def allowed(rel):
    s = rel.as_posix()
    if s in ("LICENSE", "BUILD_INFO.json", "README-PILOTO.txt", "docs/LICENCIAS_RECURSOS_GRAFICOS.md"):
        return True
    if rel in (BIN, SUPERVISOR, P/"preview_soledad_input_mask.qml", P/"preview_malvina_input_mask.qml", P/"catalogo_aplicaciones.py"):
        return True
    if rel.is_relative_to(ASSETS):
        return rel.relative_to(ASSETS).as_posix() in (*THEME_MODULES,"so-tropical.png","so-tropical.gif","wallpapers/day.png","wallpapers/sunset.png","wallpapers/night.png","wallpapers/manifest.json")
    if rel.is_relative_to(P/"package"):
        return not any(x.startswith(".") for x in rel.parts) and (rel.suffix in (".qml",".js",".json",".xml") or rel.name=="qmldir")
    if rel.is_relative_to(P/"wallpaper-fade"):
        return rel.relative_to(P/"wallpaper-fade").as_posix() in ("metadata.json","contents/config/main.xml","contents/ui/main.qml","contents/ui/FadeSurface.qml")
    if rel.is_relative_to(P/"scripts"):
        return len(rel.parts)==4 and not rel.name.startswith(".") and rel.suffix in (".cjs",".js",".qml",".sh")
    return False

def verify_local_imports(root, expected):
    # Check local imports in the actual packaged QML/JS, not the source checkout.
    # Module imports supplied by Qt/KDE still require the native runtime.
    for rel in expected:
        if rel.suffix not in (".qml", ".js"):
            continue
        source=read(root/rel, 2*1024*1024).decode("utf-8")
        for name in re.findall(r'(?m)^\s*\.?import\s+["\']([^"\'\n]+)["\']', source):
            target=(root/rel.parent/name).resolve()
            if not target.is_relative_to(root.resolve()):
                fail("Import local fuera del paquete: "+name)
            path=target.relative_to(root.resolve())
            if path in expected:
                continue
            if any(p.is_relative_to(path) and p!=path for p in expected) and target.is_dir():
                continue
            fail("Import local ausente: "+str(rel)+" -> "+name)

def verify_sni_reader_dependencies(expected):
    scripts=P/"scripts"
    reader={scripts/name for name in ("leer_menu_sni_seguro.cjs","sni_dbusmenu_reader.js")}
    if reader.intersection(expected):
        required=reader | {scripts/"sni_dbusmenu_layout.js",scripts/"sni_dbusmenu_action_policy.js",P/"package/contents/ui/StatusNotifierIds.js"}
        if not required.issubset(expected):
            fail("Paquete incompleto: dependencias del lector SNI ausentes")
    action={scripts/name for name in ("ejecutar_menu_sni_seguro.cjs","sni_dbusmenu_dispatch.js","sni_dbusmenu_revalidation.js")}
    if action.intersection(expected) and not (action | reader | {scripts/"sni_dbusmenu_layout.js",scripts/"sni_dbusmenu_action_policy.js",P/"package/contents/ui/StatusNotifierIds.js"}).issubset(expected):
        fail("Paquete incompleto: dependencias de la selección SNI ausentes")

def verify(root, private=None, *, removing=False, new_install=False):
    st = root.lstat()
    if not stat.S_ISDIR(st.st_mode) or st.st_uid != os.getuid() or st.st_mode & 0o077:
        fail("Directorio de revisión no seguro")
    manifest = read(root/"SHA256SUMS", 1024*1024).decode("ascii")
    expected = {}
    for line in manifest.splitlines():
        m = re.fullmatch(r"([0-9a-f]{64})  (\./[A-Za-z0-9_./+-]+)", line)
        if not m:
            fail("Manifiesto inválido")
        rel = safe_name(m[2])
        if rel in expected or not allowed(rel):
            fail("Recurso no admitido en manifiesto")
        expected[rel] = m[1]
    required = {BIN,SUPERVISOR,P/"preview_soledad_input_mask.qml",P/"preview_malvina_input_mask.qml",P/"package/metadata.json",Path("LICENSE"),Path("BUILD_INFO.json"),Path("docs/LICENCIAS_RECURSOS_GRAFICOS.md")}
    required.update(ASSETS/x for x in ("so-tropical.png","so-tropical.gif","wallpapers/day.png","wallpapers/sunset.png","wallpapers/night.png","wallpapers/manifest.json"))
    if not required.issubset(expected):
        fail("Paquete incompleto")
    actual = set()
    for directory, dirs, files in os.walk(root, followlinks=False):
        for d in dirs:
            if (Path(directory)/d).is_symlink():
                fail("Directorio enlazado no permitido")
        for name in files:
            file = Path(directory)/name
            rel = file.relative_to(root)
            if rel == Path("SHA256SUMS"):
                continue
            if private is not None and rel in {ASSETS/x for x in PRIVATE}:
                if not file.is_symlink() or os.readlink(file) != str(private/name):
                    fail("Referencia privada alterada")
                continue
            if private is not None and rel == CATALOG:
                regular(file)
                continue
            if rel not in expected or hashlib.sha256(read(file)).hexdigest() != expected[rel]:
                fail("Integridad del paquete incorrecta: " + str(rel))
            actual.add(rel)
    if actual != set(expected):
        fail("Faltan archivos del manifiesto")
    if not removing:
        if not {ASSETS/x for x in THEME_MODULES}.issubset(expected):
            fail("Faltan módulos de temas requeridos")
        verify_local_imports(root, expected)
        if new_install:
            verify_sni_reader_dependencies(expected)
    if private is not None:
        for name in PRIVATE:
            link = root/ASSETS/name
            if not link.is_symlink() or os.readlink(link) != str(private/name):
                fail("Referencia privada ausente o alterada")
    info = json.loads(read(root/"BUILD_INFO.json", 65536))
    if not isinstance(info,dict) or info.get("format")!=1 or info.get("channel")!="experimental" or not REV.fullmatch(str(info.get("revision",""))) or info.get("architecture")!=platform.machine():
        fail("Versión o arquitectura incompatible")
    if not os.access(root/BIN, os.X_OK) or read(root/BIN)[:4] != b"\x7fELF":
        fail("Ejecutable ELF no disponible")
    return info["revision"]

def import_private(source, private):
    if source is None:
        return
    source = source.resolve(strict=True)
    if not (source/"package/contents/ui/SmartBarContent.qml").is_file():
        fail("Origen de temas no corresponde a prototype/v0.1")
    pending = []
    for name in PRIVATE:
        src = source/"package/contents/ui/assets"/name
        if not present(src):
            continue
        raw = read(src, 200000)
        obj = json.loads(raw)
        if not isinstance(obj, dict) or obj.get("version") != 1:
            fail("Tema local inválido; original conservado")
        dst = private/name
        if present(dst):
            if read(dst,200000)!=raw:
                fail("Tema privado ya existe y difiere; no se sobrescribe: "+name)
        else:
            pending.append((dst,raw))
    for dst, raw in pending:
        atomic(dst,raw)

def state_read(path):
    if not present(path):
        return {"current":None,"previous":None}
    obj=json.loads(read(path,4096))
    if not isinstance(obj,dict) or set(obj)!={"current","previous"} or any(v is not None and (not isinstance(v,str) or not REV.fullmatch(v)) for v in obj.values()):
        fail("Estado de instalación inválido")
    return obj

def state_write(path, current, previous):
    atomic(path, (json.dumps({"current":current,"previous":previous})+"\n").encode())

def desktop_arg(value):
    # A quoted argument permits spaces. Reject ambiguous Desktop Entry escapes.
    if any(ord(c)<32 or c in '\\"$`%' for c in value):
        fail("Ruta no apta para una entrada Desktop Entry")
    return '"' + value + '"'

def desktop_bytes(manager):
    return ("[Desktop Entry]\nType=Application\nName=Plasma SmartBar Islands (experimental)\n"
            +"Exec="+desktop_arg(sys.executable)+" "+desktop_arg(str(manager))+" run\n"
            +"Terminal=false\nOnlyShowIn=KDE;\nX-SmartBar-Managed=true\n").encode()

def owned_desktop(path, manager):
    if present(path) and read(path,16384)!=desktop_bytes(manager):
        fail("Autoinicio existente no gestionado; no se modifica")
    return present(path)


def window_desktop_bytes(releases, revision):
    # KWin matches the process executable, not the Python/shell launcher.
    # Canonicalize the installation root; each revision has its own ELF.
    executable = str(releases.resolve()/revision/BIN)
    return ("[Desktop Entry]\nType=Application\nName=Plasma SmartBar Islands (window management)\n"
            +"Exec="+desktop_arg(executable)+"\nNoDisplay=true\n"
            +"X-KDE-Wayland-Interfaces=org_kde_plasma_window_management\n"
            +"X-SmartBar-Managed=true\n").encode()

def check_window_directory(path):
    if present(path.parent):
        s=path.parent.lstat()
        if not stat.S_ISDIR(s.st_mode) or s.st_uid!=os.getuid() or s.st_mode & 0o022:
            fail("Directorio de aplicaciones no seguro; se conserva: "+str(path.parent))

def window_registration(path, releases, revisions, *, check_system=False):
    check_window_directory(path)
    if check_system:
        # Never shadow a distributor's or another application's exact ID.
        for directory in (os.environ.get("XDG_DATA_DIRS") or "/usr/local/share:/usr/share").split(":"):
            base=Path(directory)
            if base.is_absolute():
                other=base/"applications"/WINDOW_DESKTOP
                if os.path.abspath(other)!=os.path.abspath(path) and present(other):
                    fail("Registro KDE existente fuera de SmartBar; no se modifica: "+str(other))
    if not present(path):
        return None
    raw=read(path,16384)
    if not any(raw==window_desktop_bytes(releases, revision) for revision in revisions if revision):
        fail("Registro KDE existente no gestionado; no se modifica: "+str(path))
    return raw

def refresh_window_registry():
    # Normal per-user KDE service index, never a change to KWin policy.
    # An unavailable index is a compatibility warning, not proof of access.
    tool=shutil.which("kbuildsycoca6")
    if not tool:
        print("SmartBar: índice KDE no disponible; la interfaz de ventanas puede no estar disponible.",file=sys.stderr)
        return
    try:
        result=subprocess.run([tool,"--noincremental"],stdout=subprocess.DEVNULL,
                              stderr=subprocess.PIPE,timeout=8,check=False)
        if result.returncode:
            print("SmartBar: no se actualizó el índice KDE; comprobar disponibilidad de ventanas.",file=sys.stderr)
    except (OSError,subprocess.TimeoutExpired):
        print("SmartBar: no se pudo actualizar el índice KDE.",file=sys.stderr)

def transition_registration(path, releases, state, current, previous, target, next_previous):
    # Called only while both installation locks are held. Restore the prior
    # entry on a synchronous selection-write failure. On abrupt interruption,
    # a repeat of the same install can recover an exact staged revision.
    before=window_registration(path,releases,(current,previous,target),check_system=target is not None)
    after=window_desktop_bytes(releases,target) if target is not None else None
    changed=before!=after
    if changed:
        if after is not None:
            path.parent.mkdir(parents=True,exist_ok=True)
            check_window_directory(path)
            atomic(path,after,0o644)
        else:
            path.unlink()
    try:
        if (target,next_previous)!=(current,previous):
            state_write(state,target,next_previous)
    except (ValueError,OSError):
        if changed:
            if before is None:
                path.unlink()
            else:
                atomic(path,before,0o644)
        raise
    if changed or target is not None:
        refresh_window_registry()


def process_identity(pid):
    raw = Path("/proc") / str(pid) / "stat"
    tail = raw.read_text().rsplit(")",1)[1].split()
    return {"pid":pid,"start":tail[19],"boot":Path("/proc/sys/kernel/random/boot_id").read_text().strip()}

def stop_release(record, manager):
    if not present(record):
        fail("No hay sesión instalada identificada")
    identity=json.loads(read(record,4096))
    if not isinstance(identity,dict):
        fail("Registro de sesión inválido")
    pid=identity.get("pid")
    if type(pid) is not int or pid<=1 or not hasattr(os,"pidfd_open") or not hasattr(signal,"pidfd_send_signal"):
        fail("No se puede identificar la sesión con seguridad")
    with contextlib.ExitStack() as stack:
        fd=os.pidfd_open(pid)
        stack.callback(os.close,fd)
        proc=Path("/proc")/str(pid)
        args=(proc/"cmdline").read_bytes().split(b"\0")
        if process_identity(pid)!=identity or proc.stat().st_uid!=os.getuid() or not (args[-3:]==[os.fsencode(manager),b"run",b""] or args[-4:]==[os.fsencode(manager),b"run",b"--foreground",b""]):
            fail("Identidad de sesión no coincide con el gestor instalado; no se envía señal")
        signal.pidfd_send_signal(fd,signal.SIGTERM)
        poll=select.poll()
        poll.register(fd,select.POLLIN)
        if not poll.poll(15000):
            fail("SmartBar no terminó dentro del plazo; no se fuerza el cierre")
    print("Sesión instalada de SmartBar finalizada")

def start_detached(manager, record):
    # Start a separate session, without the terminal or its stdio.
    # The child, not the caller, owns the lifecycle lock and session record.
    with tempfile.NamedTemporaryFile(prefix="arranque-",suffix=".log",
                                     dir=manager.parent,delete=False) as log:
        proc=subprocess.Popen([sys.executable,str(manager),"run","--foreground"],
            stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,
            start_new_session=True,close_fds=True)
        log_path=log.name
    deadline=time.monotonic()+15
    while time.monotonic()<deadline:
        if proc.poll() is not None:
            fail("No se inició SmartBar; diagnóstico local: "+log_path)
        try:
            identity=json.loads(read(record,4096))
            if identity==process_identity(proc.pid):
                print("Supervisor SmartBar independiente iniciado (PID "+str(proc.pid)+").")
                print("Diagnóstico local: "+log_path)
                return 0
        except (FileNotFoundError,ProcessLookupError):
            pass
        time.sleep(.05)
    # Do not leave an unacknowledged startup running.
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=15)
        except subprocess.TimeoutExpired:
            fail("Arranque sin confirmar; no se fuerza el cierre. Diagnóstico: "+log_path)
    fail("Arranque sin confirmar; diagnóstico local: "+log_path)

def run_release(root, revision, private, record):
    if verify(root,private)!=revision:
        fail("Revisión instalada no coincide")
    if os.environ.get("XDG_SESSION_TYPE")!="wayland" or not os.environ.get("WAYLAND_DISPLAY"):
        fail("Se requiere KDE/Wayland")
    for tool in ("bash","flock","node","python3"):
        if not shutil.which(tool):
            fail("Falta dependencia: "+tool)
    proc=subprocess.Popen(["bash",str(root/SUPERVISOR),"--prebuilt"])
    def forward(sig,_frame):
        if proc.poll() is None:
            proc.send_signal(sig)
    old={sig:signal.signal(sig,forward) for sig in (signal.SIGINT,signal.SIGTERM)}
    try:
        atomic(record,(json.dumps(process_identity(os.getpid()))+"\n").encode())
        return proc.wait()
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait()
        if present(record):
            record.unlink()
        for sig,handler in old.items():
            signal.signal(sig,handler)

def fade_active(session):
    backup=session/"wallpaper-playa24hs-original.json"
    if not present(backup):
        return False
    data=json.loads(read(backup,200000))
    return isinstance(data,dict) and bool(data.get("fadeNativeImage"))

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="action",required=True)
    install=sub.add_parser("install")
    install.add_argument("archive",type=Path)
    install.add_argument("--source",type=Path,help="prototype/v0.1 del ensayo actual; copia solo dos JSON privados")
    for action in ("status","run","stop","rollback","enable-autostart","disable-autostart","uninstall"):
        command=sub.add_parser(action)
        if action=="run":
            command.add_argument("--foreground",action="store_true",help="supervisión explícita de diagnóstico; por defecto se inicia sin terminal")
    args=parser.parse_args()
    if os.getuid()==0:
        fail("No ejecutar como root")
    root=private_dir(xdg("XDG_DATA_HOME",".local/share")/"plasma-smartbar-experimental")
    releases=private_dir(root/"releases")
    private=private_dir(root/"private")
    manager=root/"manager.py"
    state=root/"selection.json"
    desktop=xdg("XDG_CONFIG_HOME",".config")/"autostart/plasma-smartbar-experimental.desktop"
    registration=root.parent/"applications"/WINDOW_DESKTOP
    record=root/"running.json"
    if args.action=="stop":
        stop_release(record,manager)
        return 0
    if args.action=="status":
        print(json.dumps({**state_read(state),"autostart":owned_desktop(desktop,manager),"privateThemes":sum(present(private/n) for n in PRIVATE)}))
        return 0
    if args.action=="run" and not args.foreground:
        if sys.argv[0]!=str(manager):
            fail("Ejecutá el gestor instalado por su ruta absoluta: "+str(manager))
        return start_detached(manager,record)
    with lock(root/"lifecycle.lock"):
        selected=state_read(state)
        current,previous=selected["current"],selected["previous"]
        if args.action=="run":
            if sys.argv[0]!=str(manager):
                fail("Ejecutá el gestor instalado por su ruta absoluta: "+str(manager))
            if current is None:
                fail("No hay versión activa")
            if window_registration(registration,releases,(current,),check_system=True) is None:
                fail("Registro KDE ausente; reinstalá la revisión activa para restaurarlo")
            return run_release(releases/current,current,private,record)
        session=private_dir(xdg("XDG_STATE_HOME",".local/state")/"plasma-smartbar"/"ensayos")
        with lock(session/".islas-juntas.lock"):
            if args.action=="install":
                with tempfile.TemporaryDirectory(prefix=".stage-",dir=root) as temp:
                    staging=Path(temp)
                    extract(args.archive,staging)
                    revision=verify(staging,new_install=True)
                    # Refuse a collision before importing user themes or writing files.
                    window_registration(registration,releases,(current,previous,revision),check_system=True)
                    window_desktop_bytes(releases,revision)
                    destination=releases/revision
                    if present(destination):
                        if verify(destination,private)!=revision or read(destination/"SHA256SUMS")!=read(staging/"SHA256SUMS"):
                            fail("Revisión ya instalada con otro contenido; no se sobrescribe")
                    import_private(args.source,private)
                    if not present(destination):
                        for name in PRIVATE:
                            (staging/ASSETS/name).symlink_to(private/name)
                        verify(staging,private)
                        os.rename(staging,destination)
                    atomic(manager,Path(__file__).read_bytes(),0o700)
                    transition_registration(registration,releases,state,current,previous,revision,
                                            current if revision!=current else previous)
                    print("Instalado (sin autoinicio ni arranque): "+revision)
            elif args.action=="rollback":
                if current is None or previous is None or verify(releases/previous,private)!=previous:
                    fail("No hay revisión anterior verificada")
                if fade_active(session) and not (releases/previous/P/"scripts/wallpaper_fade_package.cjs").is_file():
                    fail("Desactivá primero el fundido con wallpaper_playa_kde.cjs disable-fade; la revisión anterior no lo admite")
                transition_registration(registration,releases,state,current,previous,previous,current)
                print("Revisión activa: "+previous)
            elif args.action=="enable-autostart":
                if current is None or verify(releases/current,private)!=current:
                    fail("No hay versión activa verificada")
                regular(manager)
                desktop.parent.mkdir(parents=True,exist_ok=True)
                if not owned_desktop(desktop,manager):
                    atomic(desktop,desktop_bytes(manager))
                print("Autoinicio habilitado para el próximo ingreso a KDE")
            elif args.action=="disable-autostart":
                if owned_desktop(desktop,manager):
                    desktop.unlink()
                print("Autoinicio deshabilitado")
            elif args.action=="uninstall":
                if fade_active(session):
                    fail("Desactivá primero el fundido con wallpaper_playa_kde.cjs disable-fade y restaurá el fondo original")
                # Verify everything before removing any managed executable.
                candidates=list(releases.iterdir())
                for p in candidates:
                    if not REV.fullmatch(p.name) or p.is_symlink() or verify(p,private,removing=True)!=p.name:
                        fail("Contenido no reconocido; se conserva")
                window_registration(registration,releases,(current,previous))
                if owned_desktop(desktop,manager):
                    desktop.unlink()
                transition_registration(registration,releases,state,current,previous,None,None)
                for p in candidates:
                    shutil.rmtree(p)
                print("Aplicación retirada; preferencias, temas privados y logs conservados")
    return 0

if __name__=="__main__":
    try:
        sys.exit(main())
    except (ValueError,OSError,tarfile.TarError) as error:
        print("SmartBar: "+str(error),file=sys.stderr)
        sys.exit(2)
