#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""One-off read-only native EB19 acquisition; use from verified checkout."""
import hashlib, json, pathlib, subprocess, sys, os, time

REVISIONS = {
    "926480148be1e373141ca2b4f3aa1eec547d2e36",
    "6364fc2681cf55eb612e97e6c7de4e170e1b11d7",
    "b6e736b26197b999f54c5f0780d49b408714a413",
    "94e9b37cdcfc37397dc5c0d922c00127e0553077",
}

def verify(repo, release, revision):
    root=pathlib.Path(release)
    if root.is_symlink() or not root.is_dir():
        raise SystemExit("Directorio instalado invalido")
    manifest=(root / "SHA256SUMS").read_text(encoding="ascii")
    for line in manifest.splitlines():
        digest, name=line.split("  ",1)
        if len(digest)!=64 or not name.startswith("./") or ".." in pathlib.PurePosixPath(name).parts or (root/name).is_symlink() or not (root/name).is_file():
            raise SystemExit("Entrada de manifiesto invalida")
    if json.loads((root / "BUILD_INFO.json").read_text())["revision"] != revision:
        raise SystemExit("Revision de paquete incorrecta")
    subprocess.run(["sha256sum", "-c", "--strict", "--status", "SHA256SUMS"], cwd=root, check=True)
    raw = subprocess.check_output(["git", "-C", repo, "ls-tree", "-rz", revision, "--", "prototype/v0.1/package", "prototype/v0.1/preview_soledad_input_mask.qml", "prototype/v0.1/preview_malvina_input_mask.qml"])
    count = 0
    for row in raw.split(b"\0"):
        if not row:
            continue
        metadata, filename = row.split(b"\t", 1)
        rel = filename.decode("utf-8")
        if not rel.endswith((".qml", ".js")) or any(p.startswith(".") for p in rel.split("/")):
            continue
        if "/assets/" in rel and pathlib.Path(rel).name not in ("FactoryNightTheme.js", "FactorySunsetTheme.js", "FactoryDayTheme.js"):
            continue
        file = root / rel
        if file.is_symlink() or not file.is_file():
            raise SystemExit("Fuente QML/JS ausente o no regular")
        data = file.read_bytes()
        actual = hashlib.sha1(("blob " + str(len(data)) + "\0").encode() + data).hexdigest()
        if metadata.split()[1] != b"blob" or actual != metadata.split()[2].decode():
            raise SystemExit("Fuente QML/JS no coincide con Git")
        count += 1
    if count < 2:
        raise SystemExit("Inventario QML/JS insuficiente")
    return {"revision":revision,"qmlJsExact":count,"manifestSha256":hashlib.sha256((root / "SHA256SUMS").read_bytes()).hexdigest(),"manifestVerified":True,"binarySha256":hashlib.sha256((root / "prototype/v0.1/bin/smartbar_input_mask_probe").read_bytes()).hexdigest()}

def selected(root):
    revision=json.loads((root / "selection.json").read_text())["current"]
    if not isinstance(revision,str) or revision not in REVISIONS:
        raise SystemExit("La seleccion instalada no es un corte EB19 verificado")
    return revision

def main():
    repo=pathlib.Path(__file__).resolve().parents[4]
    root=pathlib.Path(os.environ.get("XDG_DATA_HOME") or pathlib.Path.home()/".local/share")/"plasma-smartbar-experimental"
    if os.environ.get("XDG_SESSION_TYPE")!="wayland" or not os.environ.get("WAYLAND_DISPLAY"):
        raise SystemExit("Se requiere la sesion Wayland real del mantenedor")
    revision=selected(root)
    release=root/"releases"/revision
    print("EB19: 30 s de estabilizacion y despues unas 61 muestras de 1 s; no interactuar.",file=sys.stderr,flush=True)
    time.sleep(30)
    before=verify(repo,release,revision)
    report=json.loads(subprocess.check_output(["node",str(repo/"prototype/v0.1/scripts/medir_recursos.cjs"),"--smartbar","--installed","--detail","--graphics-energy","idle","1000","61"],text=True))
    after=verify(repo,release,revision)
    if before!=after or selected(root)!=revision:
        raise SystemExit("Integridad o seleccion cambiaron durante la medicion")
    if report.get("targetSelection")!="unique_installed_smartbar_pair_same_executable" or report["provenance"]["installedSelectionRevision"]!=revision or report["provenance"]["executableSha256"]!=before["binarySha256"] or report.get("requestedIntervalMs")!=1000 or sorted((p["label"],p["samples"]) for p in report["processes"])!=[("malvina",61),("soledad",61)]:
        raise SystemExit("Muestra o procedencia instalada no coincide")
    report["eb19Integrity"]={**before,"scope":"installed_manifest_and_tracked_qml_js_at_boundaries_not_loaded_source","warmupSeconds":30}
    print(json.dumps(report,indent=2))

if __name__=="__main__":
    try:
        main()
    except (OSError,ValueError,KeyError,subprocess.CalledProcessError) as e:
        print("EB19: no se pudo acreditar integridad o medicion ("+type(e).__name__+"); no se emite muestra parcial.",file=sys.stderr)
        sys.exit(2)
