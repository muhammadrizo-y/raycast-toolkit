use serde::{Deserialize, Serialize};
use std::io::{self, Read};
use windows::core::{Error as WindowsError, HRESULT};
use windows::Win32::Foundation::{ERROR_CANCELLED, HWND};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_INPROC_SERVER,
    COINIT_APARTMENTTHREADED,
};
use windows::Win32::UI::Shell::{
    FileOpenDialog, IFileOpenDialog, FILEOPENDIALOGOPTIONS, FOS_ALLOWMULTISELECT, FOS_FILEMUSTEXIST,
    FOS_FORCEFILESYSTEM, FOS_PATHMUSTEXIST, FOS_PICKFOLDERS, SIGDN_FILESYSPATH,
};
use windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    allow_multiple_selection: bool,
    can_choose_directories: bool,
    can_choose_files: bool,
}

#[derive(Serialize)]
struct Item {
    path: String,
}

#[derive(Serialize)]
struct Response {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    cancelled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    items: Option<Vec<Item>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    code: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message: Option<String>,
}

impl Response {
    fn selection(items: Vec<Item>) -> Self {
        Self {
            ok: true,
            cancelled: Some(false),
            items: Some(items),
            code: None,
            message: None,
        }
    }

    fn cancelled() -> Self {
        Self {
            ok: true,
            cancelled: Some(true),
            items: Some(Vec::new()),
            code: None,
            message: None,
        }
    }

    fn error(code: &str, message: impl Into<String>) -> Self {
        Self {
            ok: false,
            cancelled: None,
            items: None,
            code: Some(code.into()),
            message: Some(message.into()),
        }
    }
}

fn respond(response: &Response) {
    println!(
        "{}",
        serde_json::to_string(response).unwrap_or_else(|_| {
            "{\"ok\":false,\"code\":\"serialization-error\",\"message\":\"Could not serialize the response.\"}".to_string()
        })
    );
}

fn fail(code: &str, message: impl Into<String>) -> ! {
    respond(&Response::error(code, message));
    std::process::exit(1);
}

fn main() {
    let mut input = String::new();
    if let Err(error) = io::stdin().read_to_string(&mut input) {
        fail("invalid-request", error.to_string());
    }

    let request: Request = match serde_json::from_str(&input) {
        Ok(request) => request,
        Err(error) => fail("invalid-request", error.to_string()),
    };

    if !request.can_choose_files && !request.can_choose_directories {
        fail(
            "invalid-options",
            "At least one of canChooseFiles or canChooseDirectories must be true.",
        );
    }

    match pick_items(&request) {
        Ok(PickResult::Selected(items)) => respond(&Response::selection(items)),
        Ok(PickResult::Cancelled) => respond(&Response::cancelled()),
        Err(error) => fail(&error.code, error.message),
    }
}

enum PickResult {
    Selected(Vec<Item>),
    Cancelled,
}

struct PickerError {
    code: &'static str,
    message: String,
}

impl PickerError {
    fn new(code: &'static str, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

fn pick_items(request: &Request) -> Result<PickResult, PickerError> {
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|error| PickerError::new("com-init-failed", error.to_string()))?;

        struct ComGuard;
        impl Drop for ComGuard {
            fn drop(&mut self) {
                unsafe { CoUninitialize() };
            }
        }
        let _com = ComGuard;

        let dialog: IFileOpenDialog =
            CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)
                .map_err(|error| PickerError::new("dialog-create-failed", error.to_string()))?;

        let options = dialog
            .GetOptions()
            .map_err(|error| PickerError::new("dialog-options-failed", error.to_string()))?;
        dialog
            .SetOptions(dialog_options(options, request))
            .map_err(|error| PickerError::new("dialog-options-failed", error.to_string()))?;

        let owner: HWND = GetForegroundWindow();
        match dialog.Show(owner) {
            Ok(()) => collect_selected_items(&dialog),
            Err(error) if is_cancelled(&error) => Ok(PickResult::Cancelled),
            Err(error) => Err(PickerError::new(
                "picker-failed",
                format!("Could not show the file picker: {error}"),
            )),
        }
    }
}

fn dialog_options(
    current: FILEOPENDIALOGOPTIONS,
    request: &Request,
) -> FILEOPENDIALOGOPTIONS {
    let mut flags =
        current.0 | FOS_FORCEFILESYSTEM.0 | FOS_PATHMUSTEXIST.0;

    if request.allow_multiple_selection {
        flags |= FOS_ALLOWMULTISELECT.0;
    } else {
        flags &= !FOS_ALLOWMULTISELECT.0;
    }

    if request.can_choose_files {
        // Windows' common item dialog cannot select files and directories in
        // one operation. Like Raycast's Form.FilePicker, file selection wins
        // and canChooseDirectories is ignored.
        flags &= !FOS_PICKFOLDERS.0;
        flags |= FOS_FILEMUSTEXIST.0;
    } else {
        flags |= FOS_PICKFOLDERS.0;
        flags &= !FOS_FILEMUSTEXIST.0;
    }

    FILEOPENDIALOGOPTIONS(flags)
}

fn is_cancelled(error: &WindowsError) -> bool {
    error.code() == ERROR_CANCELLED.to_hresult() || error.code() == HRESULT::from_win32(1223)
}

unsafe fn collect_selected_items(
    dialog: &IFileOpenDialog,
) -> Result<PickResult, PickerError> {
    let results = dialog
        .GetResults()
        .map_err(|error| PickerError::new("selection-failed", error.to_string()))?;
    let count = results
        .GetCount()
        .map_err(|error| PickerError::new("selection-failed", error.to_string()))?;

    let mut items = Vec::with_capacity(count as usize);
    for index in 0..count {
        let item = results
            .GetItemAt(index)
            .map_err(|error| PickerError::new("selection-failed", error.to_string()))?;
        let display_name = item
            .GetDisplayName(SIGDN_FILESYSPATH)
            .map_err(|error| PickerError::new("selection-failed", error.to_string()))?;
        let path = display_name.to_string();
        CoTaskMemFree(Some(display_name.0.cast()));
        let path = path.map_err(|error| {
            PickerError::new(
                "selection-failed",
                format!("Could not decode a selected path: {error}"),
            )
        })?;
        items.push(Item { path });
    }

    if items.is_empty() {
        Ok(PickResult::Cancelled)
    } else {
        Ok(PickResult::Selected(items))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(
        allow_multiple_selection: bool,
        can_choose_directories: bool,
        can_choose_files: bool,
    ) -> Request {
        Request {
            allow_multiple_selection,
            can_choose_directories,
            can_choose_files,
        }
    }

    #[test]
    fn file_mode_ignores_directories_like_form_file_picker() {
        let options = dialog_options(
            FILEOPENDIALOGOPTIONS(0),
            &request(true, true, true),
        );

        assert_eq!(options.0 & FOS_PICKFOLDERS.0, 0);
        assert_ne!(options.0 & FOS_ALLOWMULTISELECT.0, 0);
        assert_ne!(options.0 & FOS_FILEMUSTEXIST.0, 0);
    }

    #[test]
    fn directory_mode_clears_file_only_options() {
        let options = dialog_options(
            FILEOPENDIALOGOPTIONS(FOS_FILEMUSTEXIST.0 | FOS_PICKFOLDERS.0),
            &request(false, true, false),
        );

        assert_ne!(options.0 & FOS_PICKFOLDERS.0, 0);
        assert_eq!(options.0 & FOS_ALLOWMULTISELECT.0, 0);
        assert_eq!(options.0 & FOS_FILEMUSTEXIST.0, 0);
    }
}
