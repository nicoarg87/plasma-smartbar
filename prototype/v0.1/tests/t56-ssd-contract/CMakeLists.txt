# SPDX-License-Identifier: MIT
cmake_minimum_required(VERSION 3.20)
project(smartbar_ssd_contract LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
find_package(Qt6 REQUIRED COMPONENTS Core Qml)
find_package(Python3 REQUIRED COMPONENTS Interpreter)
set(SELECTOR_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../t56-ssd-native")
# Reuse the existing verified encoder of the exact policy source.
execute_process(COMMAND "${Python3_EXECUTABLE}" -c
  "import sys,pathlib; sys.path.insert(0,sys.argv[1]); import apply_experiment; pathlib.Path(sys.argv[2]).write_bytes(apply_experiment.embedded_policy())"
  "${SELECTOR_DIR}" "${CMAKE_CURRENT_BINARY_DIR}/smartbar_t56_so_policy.h"
  COMMAND_ERROR_IS_FATAL ANY)
add_executable(ssd_order_contract main.cpp)
target_include_directories(ssd_order_contract PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}" "${SELECTOR_DIR}" "${CMAKE_CURRENT_BINARY_DIR}")
target_link_libraries(ssd_order_contract PRIVATE Qt6::Core Qt6::Qml)
enable_testing()
add_test(NAME ssd_order_contract COMMAND ssd_order_contract)
add_executable(ssd_pipe_contract pipe_main.cpp)
target_include_directories(ssd_pipe_contract PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}" "${SELECTOR_DIR}" "${CMAKE_CURRENT_BINARY_DIR}")
target_link_libraries(ssd_pipe_contract PRIVATE Qt6::Core Qt6::Qml)
add_test(NAME ssd_pipe_contract COMMAND ssd_pipe_contract "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/pipe_fixture.py")
