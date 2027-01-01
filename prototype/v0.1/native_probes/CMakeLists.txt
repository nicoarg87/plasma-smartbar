cmake_minimum_required(VERSION 3.20)
project(smartbar_input_mask_probe LANGUAGES CXX)

# SOLO herramienta descartable de diagnóstico. No es el build del panel.
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
find_package(Qt6 6.2 REQUIRED COMPONENTS Core Gui Qml Quick)

add_executable(smartbar_input_mask_probe soledad_input_mask_main.cpp)
target_link_libraries(smartbar_input_mask_probe PRIVATE
    Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick)

# Lector opcional de SNI: excluido de la compilación de las islas.
# Solo se solicita cuando se construye explícitamente el target.
find_package(Qt6 6.2 QUIET COMPONENTS DBus)
# El observador es parte del puente de prueba, pero solo usa D-Bus
# cuando la instalación Qt6 provee ese módulo. Sin D-Bus sigue la demo.
target_sources(smartbar_input_mask_probe PRIVATE
    launcher_margin_factory.h
    malvina_visibility_trace.h
    global_island_shortcuts.h
    task_audio.h
    task_audio_process_identity.h
    local_file_actions.h
    local_file_open_with.h
    local_file_search.cpp
    local_file_search.h
    native_applet_access.cpp
    native_applet_access.h
    native_clipboard_indicator.cpp
    native_clipboard_indicator.h
    native_bluetooth_indicator.cpp
    native_bluetooth_indicator.h
    native_battery_indicator.cpp
    native_battery_indicator.h
    native_network_indicator.cpp
    native_network_indicator.h
    status_notifier_bridge.cpp
    status_notifier_bridge.h
    sni_menu_reader.cpp
    sni_menu_reader.h)
# Optional: desktop MIME associations for explicit Open With; no GTK UI dependency.
find_package(PkgConfig QUIET)
if(PkgConfig_FOUND)
    pkg_check_modules(SMARTBAR_PULSE QUIET IMPORTED_TARGET libpulse)
    if(TARGET PkgConfig::SMARTBAR_PULSE)
        target_link_libraries(smartbar_input_mask_probe PRIVATE PkgConfig::SMARTBAR_PULSE)
        target_compile_definitions(smartbar_input_mask_probe PRIVATE SMARTBAR_HAS_PULSE=1)
    endif()
    pkg_check_modules(SMARTBAR_GIO QUIET IMPORTED_TARGET gio-2.0)
    if(TARGET PkgConfig::SMARTBAR_GIO)
        target_link_libraries(smartbar_input_mask_probe PRIVATE PkgConfig::SMARTBAR_GIO)
        target_compile_definitions(smartbar_input_mask_probe PRIVATE SMARTBAR_HAS_GIO=1)
    endif()
endif()
find_package(KF6GlobalAccel QUIET)
if(TARGET KF6::GlobalAccel AND TARGET Qt6::DBus)
    target_compile_definitions(smartbar_input_mask_probe PRIVATE SMARTBAR_HAS_GLOBALACCEL=1)
    target_link_libraries(smartbar_input_mask_probe PRIVATE KF6::GlobalAccel)
elseif("$ENV{SMARTBAR_REQUIRE_GLOBALACCEL}" STREQUAL "1")
    message(FATAL_ERROR "El paquete nativo requiere KF6GlobalAccel y Qt6 DBus")
endif()
if(TARGET Qt6::DBus)
    target_compile_definitions(smartbar_input_mask_probe PRIVATE SMARTBAR_HAS_DBUS=1)
    target_link_libraries(smartbar_input_mask_probe PRIVATE Qt6::DBus)
    add_executable(smartbar_sni_readonly_probe EXCLUDE_FROM_ALL
        status_notifier_readonly.cpp)
    target_link_libraries(smartbar_sni_readonly_probe PRIVATE
        Qt6::Core Qt6::DBus)
endif()

# Native battery policy verification, without reading real hardware or launching KDE.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/tests/test_native_battery_indicator.cpp")
    add_executable(smartbar_battery_test EXCLUDE_FROM_ALL
        tests/test_native_battery_indicator.cpp native_battery_indicator.cpp native_battery_indicator.h)
    target_link_libraries(smartbar_battery_test PRIVATE Qt6::Core Qt6::Gui)
endif()

# Native local image-store verification; excluded from the distributed payload.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/tests/test_provider_icon_store.cpp")
    add_executable(smartbar_provider_icon_store_test EXCLUDE_FROM_ALL tests/test_provider_icon_store.cpp)
    target_link_libraries(smartbar_provider_icon_store_test PRIVATE Qt6::Core Qt6::Gui)
endif()

# Real Qt-to-QML transport regression, no KDE session or remote actions.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/tests/test_sni_menu_reader.cpp")
    add_executable(smartbar_sni_menu_test EXCLUDE_FROM_ALL
        tests/test_sni_menu_reader.cpp sni_menu_reader.cpp sni_menu_reader.h)
    target_link_libraries(smartbar_sni_menu_test PRIVATE Qt6::Core Qt6::Qml)
endif()

# Private visibility-record regression: no KDE, no window; Qt logging disabled.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/tests/test_malvina_visibility_trace.cpp")
    add_executable(smartbar_malvina_visibility_test EXCLUDE_FROM_ALL
        tests/test_malvina_visibility_trace.cpp malvina_visibility_trace.h)
    target_link_libraries(smartbar_malvina_visibility_test PRIVATE Qt6::Core Qt6::Qml)
endif()
