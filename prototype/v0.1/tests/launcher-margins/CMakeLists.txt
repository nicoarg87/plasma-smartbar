# SPDX-License-Identifier: MIT
cmake_minimum_required(VERSION 3.20)
project(smartbar_eb25_qmargins LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
find_package(Qt6 6.2 REQUIRED COMPONENTS Core Gui Qml)
add_executable(eb25_measure measure.cpp ../../native_probes/launcher_margin_factory.h)
target_link_libraries(eb25_measure PRIVATE Qt6::Core Qt6::Gui Qt6::Qml)

add_executable(eb27_measure_surfaces measure_surfaces.cpp ../../native_probes/launcher_margin_factory.h)
target_link_libraries(eb27_measure_surfaces PRIVATE Qt6::Core Qt6::Gui Qt6::Qml)
