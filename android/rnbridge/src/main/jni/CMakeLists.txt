cmake_minimum_required(VERSION 3.22.1)

# Because we are inside rnbridge, we must set REACT_ANDROID_DIR relative to the project root
set(REACT_ANDROID_DIR ${CMAKE_CURRENT_SOURCE_DIR}/../../../../../node_modules/react-native/ReactAndroid)

project(appmodules)
include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

if(EXISTS ${CMAKE_CURRENT_SOURCE_DIR}/Android-autolinking.cmake)
    include(${CMAKE_CURRENT_SOURCE_DIR}/Android-autolinking.cmake)
    target_link_libraries(${CMAKE_PROJECT_NAME} ${AUTOLINKED_LIBRARIES})
    foreach(autolinked_library ${AUTOLINKED_LIBRARIES})
        target_link_libraries(${autolinked_library} common_flags)
    endforeach()
endif()
