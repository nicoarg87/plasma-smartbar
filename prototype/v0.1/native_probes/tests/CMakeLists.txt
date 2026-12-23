cmake_minimum_required(VERSION 3.20)
project(smartbar_sni_menu_reader_test LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
find_package(Qt6 6.2 REQUIRED COMPONENTS Core Qml)
enable_testing()
add_executable(test_sni_menu_reader test_sni_menu_reader.cpp
    ../sni_menu_reader.cpp ../sni_menu_reader.h)
target_link_libraries(test_sni_menu_reader PRIVATE Qt6::Core Qt6::Qml)
add_test(NAME sni_menu_reader COMMAND test_sni_menu_reader "${CMAKE_CURRENT_SOURCE_DIR}/../../package/contents/ui/LayerShellSniMenu.qml")
set_tests_properties(sni_menu_reader PROPERTIES TIMEOUT 45)

# Compilar el consumidor real con y sin el módulo opcional D-Bus.
find_package(Qt6 6.2 REQUIRED COMPONENTS DBus)
foreach(suffix IN ITEMS dbus no_dbus)
    add_executable(test_bluetooth_${suffix} test_bluetooth_detection.cpp
        ../native_bluetooth_indicator.cpp ../native_bluetooth_indicator.h ../bluetooth_detection_state.h)
    target_link_libraries(test_bluetooth_${suffix} PRIVATE Qt6::Core)
    if(suffix STREQUAL "dbus")
        target_compile_definitions(test_bluetooth_${suffix} PRIVATE SMARTBAR_HAS_DBUS=1)
        target_link_libraries(test_bluetooth_${suffix} PRIVATE Qt6::DBus)
    endif()
    add_test(NAME bluetooth_${suffix} COMMAND test_bluetooth_${suffix})
    set_tests_properties(bluetooth_${suffix} PROPERTIES TIMEOUT 10)
endforeach()

add_executable(test_bluetooth_private_bus test_bluetooth_private_bus.cpp
    ../native_bluetooth_indicator.cpp ../native_bluetooth_indicator.h ../bluetooth_detection_state.h)
target_compile_definitions(test_bluetooth_private_bus PRIVATE SMARTBAR_HAS_DBUS=1)
target_link_libraries(test_bluetooth_private_bus PRIVATE Qt6::Core Qt6::DBus)
add_test(NAME bluetooth_private_bus COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_dbus.sh" "$<TARGET_FILE:test_bluetooth_private_bus>")
set_tests_properties(bluetooth_private_bus PROPERTIES TIMEOUT 45)

add_executable(test_qt_log_pattern test_qt_log_pattern.cpp)
target_link_libraries(test_qt_log_pattern PRIVATE Qt6::Core)
add_test(NAME qt_log_pattern COMMAND test_qt_log_pattern "${CMAKE_CURRENT_SOURCE_DIR}/../../probar_islas_juntas.sh")
set_tests_properties(qt_log_pattern PROPERTIES TIMEOUT 10)

foreach(suffix IN ITEMS dbus no_dbus)
    add_executable(test_network_${suffix} test_network_detection.cpp
        ../native_network_indicator.cpp ../native_network_indicator.h ../network_detection_state.h)
    target_link_libraries(test_network_${suffix} PRIVATE Qt6::Core)
    if(suffix STREQUAL "dbus")
        target_compile_definitions(test_network_${suffix} PRIVATE SMARTBAR_HAS_DBUS=1)
        target_link_libraries(test_network_${suffix} PRIVATE Qt6::DBus)
    endif()
    add_test(NAME network_${suffix} COMMAND test_network_${suffix})
    set_tests_properties(network_${suffix} PROPERTIES TIMEOUT 10)
endforeach()

add_executable(test_network_private_bus test_network_private_bus.cpp
    ../native_network_indicator.cpp ../native_network_indicator.h ../network_detection_state.h)
target_compile_definitions(test_network_private_bus PRIVATE SMARTBAR_HAS_DBUS=1)
target_link_libraries(test_network_private_bus PRIVATE Qt6::Core Qt6::DBus)
add_test(NAME network_private_bus COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_dbus.sh" "$<TARGET_FILE:test_network_private_bus>")
set_tests_properties(network_private_bus PROPERTIES TIMEOUT 45)

foreach(suffix IN ITEMS dbus no_dbus)
    add_executable(test_clipboard_${suffix} test_clipboard_detection.cpp
        ../native_clipboard_indicator.cpp ../native_clipboard_indicator.h ../clipboard_detection_state.h)
    target_link_libraries(test_clipboard_${suffix} PRIVATE Qt6::Core)
    if(suffix STREQUAL "dbus")
        target_compile_definitions(test_clipboard_${suffix} PRIVATE SMARTBAR_HAS_DBUS=1)
        target_link_libraries(test_clipboard_${suffix} PRIVATE Qt6::DBus)
    endif()
    add_test(NAME clipboard_${suffix} COMMAND test_clipboard_${suffix})
    set_tests_properties(clipboard_${suffix} PROPERTIES TIMEOUT 10)
endforeach()

add_executable(test_clipboard_private_bus test_clipboard_private_bus.cpp
    ../native_clipboard_indicator.cpp ../native_clipboard_indicator.h ../clipboard_detection_state.h)
target_compile_definitions(test_clipboard_private_bus PRIVATE SMARTBAR_HAS_DBUS=1)
target_link_libraries(test_clipboard_private_bus PRIVATE Qt6::Core Qt6::DBus)
add_test(NAME clipboard_private_bus COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_dbus.sh" "$<TARGET_FILE:test_clipboard_private_bus>")
set_tests_properties(clipboard_private_bus PROPERTIES TIMEOUT 45)

find_package(Qt6 6.2 REQUIRED COMPONENTS Gui)
add_executable(test_native_applet_access test_native_applet_access.cpp
    ../native_applet_access.cpp ../native_applet_access.h)
target_link_libraries(test_native_applet_access PRIVATE Qt6::Core Qt6::Gui)
add_library(fixture_applet_no_id MODULE fixture_applet_no_id.cpp)
target_link_libraries(fixture_applet_no_id PRIVATE Qt6::Core)
add_library(fixture_applet_wrong_id MODULE fixture_applet_wrong_id.cpp)
target_link_libraries(fixture_applet_wrong_id PRIVATE Qt6::Core)
add_dependencies(test_native_applet_access fixture_applet_no_id fixture_applet_wrong_id)
add_test(NAME native_applet_access COMMAND test_native_applet_access
    "$<TARGET_FILE:fixture_applet_no_id>" "$<TARGET_FILE:fixture_applet_wrong_id>")
set_tests_properties(native_applet_access PROPERTIES TIMEOUT 15)

add_executable(test_native_applet_launch test_native_applet_launch.cpp
    ../native_applet_access.cpp ../native_applet_access.h)
target_link_libraries(test_native_applet_launch PRIVATE Qt6::Core Qt6::Gui)
add_test(NAME native_applet_launch COMMAND test_native_applet_launch)
set_tests_properties(native_applet_launch PROPERTIES TIMEOUT 20)

# Compile the optional playback provider both with and without libpulse.
find_package(PkgConfig REQUIRED)
pkg_check_modules(TEST_PULSE REQUIRED IMPORTED_TARGET libpulse)
find_package(Qt6 6.2 REQUIRED COMPONENTS Network)
foreach(suffix IN ITEMS pulse no_pulse)
    add_executable(test_audio_${suffix} test_audio_recovery.cpp ../task_audio.h ../task_audio_process_identity.h)
    target_link_libraries(test_audio_${suffix} PRIVATE Qt6::Core Qt6::Network)
    if(suffix STREQUAL "pulse")
        target_compile_definitions(test_audio_${suffix} PRIVATE SMARTBAR_HAS_PULSE=1)
        target_link_libraries(test_audio_${suffix} PRIVATE PkgConfig::TEST_PULSE)
    endif()
    add_test(NAME audio_${suffix} COMMAND test_audio_${suffix})
    set_tests_properties(audio_${suffix} PROPERTIES TIMEOUT 20)
endforeach()

add_executable(test_audio_ready test_audio_ready.cpp ../task_audio.h ../task_audio_process_identity.h)
target_compile_definitions(test_audio_ready PRIVATE SMARTBAR_HAS_PULSE=1)
target_link_libraries(test_audio_ready PRIVATE Qt6::Core PkgConfig::TEST_PULSE)
add_test(NAME audio_ready COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_pulse.sh" "$<TARGET_FILE:test_audio_ready>")
set_tests_properties(audio_ready PROPERTIES TIMEOUT 65)

# T40-EB13: real isolated event loop, no runtime instrumentation.
add_executable(test_audio_idle test_audio_idle.cpp ../task_audio.h ../task_audio_process_identity.h)
target_compile_definitions(test_audio_idle PRIVATE SMARTBAR_HAS_PULSE=1)
target_link_libraries(test_audio_idle PRIVATE Qt6::Core PkgConfig::TEST_PULSE)
add_test(NAME audio_idle_empty COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_pulse.sh" "$<TARGET_FILE:test_audio_idle>" --no-playback)
add_test(NAME audio_idle_playback COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_pulse.sh" "$<TARGET_FILE:test_audio_idle>")
set_tests_properties(audio_idle_empty audio_idle_playback PROPERTIES TIMEOUT 60)

# T39: medir el consumidor SNI real sin usar el watcher del escritorio.
find_package(Qt6 6.2 REQUIRED COMPONENTS Quick)
add_executable(test_sni_refresh_latency test_sni_refresh_latency.cpp
    ../status_notifier_bridge.cpp ../status_notifier_bridge.h)
target_compile_definitions(test_sni_refresh_latency PRIVATE SMARTBAR_HAS_DBUS=1)
target_link_libraries(test_sni_refresh_latency PRIVATE Qt6::Core Qt6::Gui Qt6::Quick Qt6::DBus)
add_test(NAME sni_refresh_latency COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_dbus.sh" "$<TARGET_FILE:test_sni_refresh_latency>")
set_tests_properties(sni_refresh_latency PROPERTIES TIMEOUT 35)

add_executable(test_sni_no_dbus test_sni_no_dbus.cpp
    ../status_notifier_bridge.cpp ../status_notifier_bridge.h)
target_link_libraries(test_sni_no_dbus PRIVATE Qt6::Core Qt6::Gui Qt6::Quick)
add_test(NAME sni_no_dbus COMMAND test_sni_no_dbus)
set_tests_properties(sni_no_dbus PROPERTIES TIMEOUT 10)

# T15/AC05: real Qt file reads in a private temporary directory.
add_executable(test_appearance_profile_read test_appearance_profile_read.cpp ../appearance_profile_read.h)
target_link_libraries(test_appearance_profile_read PRIVATE Qt6::Core)
add_test(NAME appearance_profile_read COMMAND test_appearance_profile_read)
set_tests_properties(appearance_profile_read PROPERTIES TIMEOUT 10)

# T15/AC04: compare the policy with the actual QML producer and compile the full bridge.
add_executable(test_appearance_patch_policy test_appearance_patch_policy.cpp ../appearance_patch_policy.h ../appearance_profile_store.h ../appearance_profile_read.h)
target_link_libraries(test_appearance_patch_policy PRIVATE Qt6::Core Qt6::Gui)
add_test(NAME appearance_patch_policy COMMAND test_appearance_patch_policy
    "${CMAKE_CURRENT_SOURCE_DIR}/../../package/contents/ui/RuntimeAppearance.js"
    "${CMAKE_CURRENT_SOURCE_DIR}/../../package/contents/ui/SmartBarContent.qml"
    "${CMAKE_CURRENT_SOURCE_DIR}/../appearance_patch_policy.h")
set_tests_properties(appearance_patch_policy PROPERTIES TIMEOUT 15)
add_subdirectory(".." "${CMAKE_CURRENT_BINARY_DIR}/full_bridge" EXCLUDE_FROM_ALL)
add_dependencies(test_appearance_patch_policy smartbar_input_mask_probe)

# T47-EB21: compile real battery consumer both with and without optional Qt DBus.
foreach(suffix IN ITEMS dbus no_dbus)
    add_executable(test_battery_${suffix} test_battery_compatibility.cpp
        ../native_battery_indicator.cpp ../native_battery_indicator.h)
    target_link_libraries(test_battery_${suffix} PRIVATE Qt6::Core Qt6::Gui)
    if(suffix STREQUAL "dbus")
        target_compile_definitions(test_battery_${suffix} PRIVATE SMARTBAR_HAS_DBUS=1)
        target_link_libraries(test_battery_${suffix} PRIVATE Qt6::DBus)
        add_test(NAME battery_${suffix} COMMAND bash "${CMAKE_CURRENT_SOURCE_DIR}/run_private_dbus.sh" "$<TARGET_FILE:test_battery_${suffix}>")
    else()
        add_test(NAME battery_${suffix} COMMAND test_battery_${suffix})
    endif()
    set_tests_properties(battery_${suffix} PROPERTIES TIMEOUT 45 ENVIRONMENT "QT_QPA_PLATFORM=offscreen")
endforeach()
