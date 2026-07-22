mod attachments;
mod commands;
mod db;
mod r2;
mod sync;
mod unsplash;

use db::AppState;
use std::path::Path;
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_deep_link::DeepLinkExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let manifest_dir = Path::new(env!("CARGO_MANIFEST_DIR"));
  dotenvy::from_path(manifest_dir.join("../.env")).ok();

  let mut builder = tauri::Builder::default();

  #[cfg(desktop)]
  {
    builder = builder
      .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        if let Some(window) = app.get_webview_window("main") {
          let _ = window.unminimize();
          let _ = window.show();
          let _ = window.set_focus();
        }
      }))
      .plugin(tauri_plugin_updater::Builder::new().build())
      .plugin(tauri_plugin_process::init());
  }

  builder
    .plugin(tauri_plugin_shell::init())
    .plugin(tauri_plugin_deep_link::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;

        #[cfg(desktop)]
        app.deep_link().register_all()?;
      }

      let app_data_dir = app.path().app_data_dir()?;
      std::fs::create_dir_all(&app_data_dir)?;
      let conn = db::open_app_connection(&app_data_dir.join("espresso.db"))?;
      app.manage(AppState { db: Mutex::new(conn) });
      app.manage(sync::session::SyncState::new());

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::attachments::save_attachment,
      commands::attachments::cleanup_unused_attachments,
      commands::attachments::search_unsplash_images,
      commands::sync::set_supabase_session,
      commands::sync::run_sync,
      commands::pages::create_page,
      commands::pages::get_page,
      commands::pages::list_pages,
      commands::pages::update_page,
      commands::pages::set_page_icon,
      commands::pages::set_page_banner,
      commands::pages::delete_page,
      commands::pages::move_page,
      commands::pages::sync_page_blocks,
      commands::pages::list_backlinks,
      commands::search::search_pages,
      commands::tags::create_tag,
      commands::tags::list_tags,
      commands::tags::delete_tag,
      commands::tags::add_page_tag,
      commands::tags::remove_page_tag,
      commands::tags::list_page_tags,
      commands::workspaces::create_workspace,
      commands::workspaces::get_workspace,
      commands::workspaces::list_workspaces,
      commands::workspaces::update_workspace,
      commands::workspaces::delete_workspace,
      commands::workspaces::move_workspace,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
