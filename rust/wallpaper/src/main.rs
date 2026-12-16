use serde::{Deserialize, Serialize};
use std::io::{self, Read};
use std::path::Path;
use windows::core::{HSTRING, PCWSTR};
use windows::Win32::Foundation::POINT;
use windows::Win32::Graphics::Gdi::{
    GetMonitorInfoW, MonitorFromPoint, MONITORINFOEXW, MONITOR_DEFAULTTONEAREST,
};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_APARTMENTTHREADED,
};
use windows::Win32::System::SystemInformation::OSVERSIONINFOW;
use windows::Win32::UI::Shell::{DesktopWallpaper, IDesktopWallpaper};
use windows::Win32::UI::WindowsAndMessaging::GetCursorPos;
use winvd::get_desktops;

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
struct Request {
    command: String,
    path: String,
    target: String,
}

#[derive(Serialize)]
struct Response {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    code: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message: Option<String>,
}

fn respond(response: Response) {
    println!("{}", serde_json::to_string(&response).unwrap_or_else(|_| {
        "{\"ok\":false,\"code\":\"serialization-error\",\"message\":\"Could not serialize the response.\"}".to_string()
    }));
}

fn main() {
    let mut input = String::new();
    if let Err(error) = io::stdin().read_to_string(&mut input) {
        respond(Response {
            ok: false,
            code: Some("invalid-request".into()),
            message: Some(error.to_string()),
        });
        std::process::exit(1);
    }

    let request: Request = match serde_json::from_str(&input) {
        Ok(request) => request,
        Err(error) => {
            respond(Response {
                ok: false,
                code: Some("invalid-request".into()),
                message: Some(error.to_string()),
            });
            std::process::exit(1);
        }
    };

    if request.command != "set-wallpaper" {
        respond(Response {
            ok: false,
            code: Some("invalid-command".into()),
            message: Some(format!("Unknown command: {}", request.command)),
        });
        std::process::exit(1);
    }

    if request.path.trim().is_empty() {
        respond(Response {
            ok: false,
            code: Some("empty-path".into()),
            message: Some("A wallpaper path is required.".into()),
        });
        std::process::exit(1);
    }

    if !Path::new(&request.path).is_file() {
        respond(Response {
            ok: false,
            code: Some("file-not-found".into()),
            message: Some(format!("Wallpaper file not found: {}", request.path)),
        });
        std::process::exit(1);
    }

    if request.target != "current" && request.target != "every" {
        respond(Response {
            ok: false,
            code: Some("invalid-target".into()),
            message: Some("Wallpaper target must be current or every.".into()),
        });
        std::process::exit(1);
    }

    match set_wallpaper(&request.path, &request.target) {
        Ok(()) => respond(Response {
            ok: true,
            code: None,
            message: None,
        }),
        Err(error) => {
            respond(Response {
                ok: false,
                code: Some(error.code),
                message: Some(error.message),
            });
            std::process::exit(1);
        }
    }
}

struct WallpaperError {
    code: String,
    message: String,
}

const WINDOWS_11_BUILD: u32 = 22_000;
const VIRTUAL_DESKTOP_WALLPAPER_BUILD: u32 = 26_100;

fn set_wallpaper(path: &str, target: &str) -> Result<(), WallpaperError> {
    let build = windows_build()?;

    if build >= VIRTUAL_DESKTOP_WALLPAPER_BUILD {
        return set_wallpaper_for_virtual_desktops(path, target, build);
    }

    if target == "every" && build >= WINDOWS_11_BUILD {
        return Err(virtual_desktop_unsupported(build));
    }

    set_wallpaper_on_monitors(path, target)
}

fn virtual_desktop_unsupported(build: u32) -> WallpaperError {
    WallpaperError {
        code: "virtual-desktop-unsupported".into(),
        message: format!(
            "Per-virtual-desktop wallpaper support requires Windows 11 24H2 (build 26100.2605 or later). This system is build {build}."
        ),
    }
}

fn set_wallpaper_for_virtual_desktops(
    path: &str,
    target: &str,
    build: u32,
) -> Result<(), WallpaperError> {
    let desktops = get_desktops().map_err(|error| virtual_desktop_access_error(build, error))?;

    if target == "current" {
        if desktops.len() <= 1 {
            // With a single desktop there is no per-desktop state to keep in
            // sync, so preserve per-monitor targeting.
            return set_wallpaper_on_monitors(path, target);
        }

        let desktop = winvd::get_current_desktop()
            .map_err(|error| virtual_desktop_access_error(build, error))?;
        return desktop.set_wallpaper(path).map_err(|error| WallpaperError {
            code: "virtual-desktop-failed".into(),
            message: format!(
                "Could not set wallpaper for the active Windows virtual desktop: {error:?}"
            ),
        });
    }

    if desktops.is_empty() {
        return Err(WallpaperError {
            code: "virtual-desktop-failed".into(),
            message: "Windows returned no virtual desktops.".into(),
        });
    }

    for (index, desktop) in desktops.iter().enumerate() {
        desktop
            .set_wallpaper(path)
            .map_err(|error| WallpaperError {
                code: "virtual-desktop-failed".into(),
                message: format!(
                    "Could not set wallpaper for Windows virtual desktop {}: {error:?}",
                    index + 1
                ),
            })?;
    }

    Ok(())
}

fn virtual_desktop_access_error(build: u32, error: winvd::Error) -> WallpaperError {
    WallpaperError {
        code: "virtual-desktop-unsupported".into(),
        message: format!(
            "Could not access Windows virtual desktop wallpaper support on build {build}. Windows 11 24H2 (build 26100.2605 or later) is required: {error:?}"
        ),
    }
}

fn set_wallpaper_on_monitors(path: &str, target: &str) -> Result<(), WallpaperError> {
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|error| WallpaperError {
                code: "com-init-failed".into(),
                message: format!("Could not initialize COM: {error}"),
            })?;

        struct ComGuard;
        impl Drop for ComGuard {
            fn drop(&mut self) {
                unsafe { CoUninitialize() };
            }
        }
        let _com = ComGuard;

        let desktop: IDesktopWallpaper = CoCreateInstance(&DesktopWallpaper, None, CLSCTX_ALL)
            .map_err(|error| WallpaperError {
                code: "com-create-failed".into(),
                message: format!("Could not create IDesktopWallpaper: {error}"),
            })?;

        let monitor_id = if target == "current" {
            Some(current_monitor_id().map_err(|error| WallpaperError {
                code: "monitor-not-found".into(),
                message: error,
            })?)
        } else {
            None
        };

        let wall_path = HSTRING::from(path);
        let result = match monitor_id {
            Some(id) => {
                let device_id = HSTRING::from(id);
                desktop.SetWallpaper(PCWSTR(device_id.as_ptr()), PCWSTR(wall_path.as_ptr()))
            }
            None => desktop.SetWallpaper(PCWSTR::null(), PCWSTR(wall_path.as_ptr())),
        };

        result.map_err(|error| WallpaperError {
            code: "set-failed".into(),
            message: format!("Could not set wallpaper: {error}"),
        })
    }
}

fn windows_build() -> Result<u32, WallpaperError> {
    let mut version = OSVERSIONINFOW::default();
    version.dwOSVersionInfoSize = std::mem::size_of::<OSVERSIONINFOW>() as u32;

    let status = unsafe { RtlGetVersion(&mut version) };
    if status < 0 {
        return Err(WallpaperError {
            code: "set-failed".into(),
            message: format!(
                "Could not determine Windows version (NTSTATUS 0x{:08X}).",
                status as u32
            ),
        });
    }

    Ok(version.dwBuildNumber)
}

#[link(name = "ntdll")]
extern "system" {
    fn RtlGetVersion(version: *mut OSVERSIONINFOW) -> i32;
}

unsafe fn current_monitor_id() -> Result<String, String> {
    let mut point = POINT::default();
    if GetCursorPos(&mut point).is_err() {
        return Err("Could not read the pointer position.".into());
    }

    let monitor = MonitorFromPoint(point, MONITOR_DEFAULTTONEAREST);
    if monitor.0.is_null() {
        return Err("Could not identify the monitor under the pointer.".into());
    }

    let mut info = MONITORINFOEXW::default();
    info.monitorInfo.cbSize = std::mem::size_of::<MONITORINFOEXW>() as u32;
    if !GetMonitorInfoW(monitor, &mut info.monitorInfo).as_bool() {
        return Err("Could not read information for the monitor under the pointer.".into());
    }

    let mut display = DisplayDeviceW {
        cb: 0,
        device_name: [0; 32],
        device_string: [0; 128],
        state_flags: 0,
        device_id: [0; 128],
        device_key: [0; 128],
    };
    display.cb = std::mem::size_of::<DisplayDeviceW>() as u32;
    let device_name = PCWSTR(info.szDevice.as_ptr());
    if enum_display_devices_w(device_name, 0, &mut display, EDD_GET_DEVICE_INTERFACE_NAME) == 0 {
        return Err("Could not identify the monitor device ID.".into());
    }

    let device_id = String::from_utf16_lossy(
        &display
            .device_id
            .iter()
            .take_while(|&&code| code != 0)
            .copied()
            .collect::<Vec<u16>>(),
    );
    if device_id.is_empty() {
        return Err("Could not identify the monitor device ID.".into());
    }

    Ok(device_id)
}

const EDD_GET_DEVICE_INTERFACE_NAME: u32 = 1;

#[repr(C)]
struct DisplayDeviceW {
    cb: u32,
    device_name: [u16; 32],
    device_string: [u16; 128],
    state_flags: u32,
    device_id: [u16; 128],
    device_key: [u16; 128],
}

#[link(name = "user32")]
extern "system" {
    fn EnumDisplayDevicesW(
        lp_device: PCWSTR,
        i_dev_num: u32,
        lp_display_device: *mut DisplayDeviceW,
        dw_flags: u32,
    ) -> i32;
}

fn enum_display_devices_w(
    lp_device: PCWSTR,
    i_dev_num: u32,
    lp_display_device: *mut DisplayDeviceW,
    dw_flags: u32,
) -> i32 {
    unsafe { EnumDisplayDevicesW(lp_device, i_dev_num, lp_display_device, dw_flags) }
}
