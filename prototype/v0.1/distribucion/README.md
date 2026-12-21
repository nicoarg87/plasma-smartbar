# Paquetes nativos experimentales

El mismo paquete de ejecución T48/T49, sin modificar el programa, se distribuye como Debian 13 amd64 (`.deb`) y Arch/CachyOS x86_64 (`.pkg.tar.zst`). Sólo se construye para el sistema anfitrión correspondiente. No usar binarios Ubuntu en Debian/Arch ni asumir equivalencia de bibliotecas Arch/CachyOS.

El gestor del sistema instala archivos de distribución y el comando `plasma-smartbar`. La activación explícita por usuario copia el archivo íntegro en un temporal privado y utiliza el gestor T49 (mismas preferencias, versiones y rollback). No hay scripts de instalación root que toquen HOME, panel o autoinicio.

## Construcción local

Desde la rama experimental oficial actualizada, con Fish:

```fish
mkdir -p ~/smartbar-paquetes
and bash prototype/v0.1/distribucion/empaquetar_nativo.sh arch ~/smartbar-paquetes HEAD
```

En Debian 13 usar `deb` en vez de `arch`. Requiere las dependencias de construcción existentes (git, cmake, C++17, Qt6 base/declarative, Node, Pulse/GIO disponibles; binutils) más dpkg-dev/dpkg-deb o base-devel/makepkg. No ejecuta instalación de dependencias ni actualización por cuenta propia.

Instalar el archivo resultante con `sudo pacman -U /ruta/archivo.pkg.tar.zst` en Arch/CachyOS o `sudo apt install /ruta/archivo.deb` en Debian. Detener la sesión anterior si existe (gestor T49), luego:

```fish
plasma-smartbar install
and plasma-smartbar run
```

Para actualizar: `plasma-smartbar stop`, instalar paquete del sistema, `plasma-smartbar install` y `plasma-smartbar run`. Para retirar: detener y desinstalar la copia del usuario mediante `plasma-smartbar uninstall`, luego retirar paquete del sistema con APT/Pacman. Si se retira sólo el paquete del sistema la copia privada no se borra. Las configuraciones no se eliminan.

Los artefactos de ensayo están en el [workflow nativo](https://github.com/nicoarg87/plasma-smartbar/actions/workflows/native-packages.yml). Por decisión del mantenedor, se suspende la publicación automática en Releases hasta completar el saneamiento y verificar la preparación de la beta. Los ensayos en contenedores no certifican estabilidad, rendimiento ni compatibilidad gráfica nativa. Arch se construye en Arch Linux; para máxima compatibilidad con tu instalación CachyOS utilizar el constructor local.
