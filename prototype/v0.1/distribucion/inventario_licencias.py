#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Inventario de dependencias directas INSTALADAS en el contenedor de ensayo.
Lectura local, sin red, instalación, acceso al escritorio ni certificación jurídica.
No forma parte del paquete de ejecución. Las declaraciones de terceros proceden
de sus metadatos de distribución, no de la licencia MIT de SmartBar.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

SMARTBAR = "plasma-smartbar-experimental"
NAME = r"[a-zA-Z0-9][a-zA-Z0-9.+_-]*"
DEBIAN_DEP = re.compile(r"^(" + NAME + r"(?::[a-zA-Z0-9-]+)?)(?:\s*\([^)]+\))?$")
ARCH_DEP = re.compile(r"^(" + NAME + r")(?:[<>=]+[^\s]+)?$")


def run(*args):
    return subprocess.check_output(args, text=True, env={**os.environ, "LC_ALL": "C"})


def debian_dependencies(value):
    # An alternative or virtual provider must be resolved explicitly, never guessed.
    names = []
    for term in value.split(","):
        match = DEBIAN_DEP.fullmatch(term.strip())
        if not match:
            raise ValueError("Dependencia Debian no resuelta: " + term)
        names.append(match.group(1))
    return sorted(set(names))


def arch_dependencies(value):
    if value.strip() == "None":
        return []
    names = []
    for term in value.split():
        match = ARCH_DEP.fullmatch(term)
        if not match:
            raise ValueError("Dependencia Arch no resuelta: " + term)
        names.append(match.group(1))
    return sorted(set(names))


def parse_arch_info(text):
    fields = {}
    current = None
    for line in text.splitlines():
        match = re.match(r"^([^:\s][^:]*?)\s*:\s*(.*)$", line)
        if match:
            current = match.group(1).strip()
            fields[current] = match.group(2)
        elif current and line[:1].isspace():
            fields[current] += " " + line.strip()
    return fields


def notice(path, debian=False):
    if not path.is_file():
        return {"path": str(path), "status": "missing"}
    data = path.read_bytes()
    info = {"path": str(path), "status": "present", "sha256": hashlib.sha256(data).hexdigest()}
    if debian:
        # Debian DEP-5 labels are verbatim labels, not normalized SPDX expressions.
        labels = sorted(set(re.findall(r"^License:[ \t]*([^\r\n]+)", data.decode("utf-8", "replace"), re.M)))
        info["license_labels"] = labels
        info["format"] = "DEP-5" if data.startswith(b"Format:") else "non-DEP-5"
    return info


def debian_package(name):
    fields = run("dpkg-query", "-W", "-f=${binary:Package}\t${Version}\t${db:Status-Status}\t${Depends}\n", name).rstrip("\n").split("\t")
    if len(fields) != 4 or fields[2] != "installed":
        raise ValueError("Paquete Debian no instalado/ambiguo: " + name)
    binary, version, _, depends = fields
    return {"name": binary, "version": version, "declared_dependencies": depends,
            "notice": notice(Path("/usr/share/doc") / binary.split(":")[0] / "copyright", debian=True)}


def arch_package(name):
    fields = parse_arch_info(run("pacman", "-Qi", name))
    if fields.get("Name") != name or not fields.get("Version") or not fields.get("Licenses"):
        raise ValueError("Metadatos Arch no completos: " + name)
    paths = []
    for line in run("pacman", "-Ql", name).splitlines():
        owner, _, file = line.partition(" ")
        if owner == name and file.startswith("/usr/share/licenses/") and not file.endswith("/"):
            paths.append(notice(Path(file)))
    return {"name": name, "version": fields["Version"], "declared_dependencies": fields["Depends On"],
            "license_metadata": fields["Licenses"], "notices": paths}


def inventory(platform, package=SMARTBAR):
    if platform == "debian":
        reader, parser = debian_package, debian_dependencies
    elif platform == "arch":
        reader, parser = arch_package, arch_dependencies
    else:
        raise ValueError("Distribución no admitida")
    own = reader(package)
    dependencies = [reader(name) for name in parser(own["declared_dependencies"])]
    if not dependencies:
        raise ValueError("Inventario directo vacío")
    if platform == "debian":
        missing = [row["name"] for row in dependencies if row["notice"]["status"] != "present"]
        if own["notice"]["status"] != "present":
            missing.append(own["name"])
    else:
        missing = [row["name"] for row in dependencies if row["license_metadata"] == "None"]
        if own["license_metadata"] == "None":
            missing.append(own["name"])
        if package == SMARTBAR and not {"MIT", "CC0-1.0"}.issubset(own["license_metadata"].split()):
            raise ValueError("Metadatos de licencia del producto no coinciden con política aprobada")
    return {"schema_version": 1, "distribution": platform, "product": own,
            "scope": "direct installed package dependencies; not transitive; not legal certification",
            "source": "native package manager and local license notices",
            "dependencies": dependencies, "missing_license_evidence": missing}


def self_test():
    assert debian_dependencies("bash (>= 5.1), libc6:amd64 (>= 2.38), bash") == ["bash", "libc6:amd64"]
    assert arch_dependencies("bash qt6-base>=6.8 bash") == ["bash", "qt6-base"]
    assert arch_dependencies("None") == []
    fields = parse_arch_info("Name : qt6-base\nVersion : 6.12.1-2\nLicenses : LGPL-3.0-only\n               GPL-2.0-only\nDepends On : glibc\n")
    assert fields == {"Name": "qt6-base", "Version": "6.12.1-2", "Licenses": "LGPL-3.0-only GPL-2.0-only", "Depends On": "glibc"}
    for parse, term in [(debian_dependencies, "foo | bar"), (debian_dependencies, ""), (arch_dependencies, "foo|bar")]:
        try:
            parse(term)
        except ValueError:
            continue
        raise AssertionError("Dependencia no resoluble aceptada: " + term)
    print("T46_LICENSE_INVENTORY_SELF_TEST=pass")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("distribution", choices=["debian", "arch"], nargs="?")
    cli.add_argument("--self-test", action="store_true")
    args = cli.parse_args()
    if args.self_test:
        self_test()
    else:
        if not args.distribution:
            cli.error("indicá distribución")
        report = inventory(args.distribution)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        # Falta de metadatos es un resultado de auditoría, no un cierre.
        if report["missing_license_evidence"]:
            raise SystemExit(1)
