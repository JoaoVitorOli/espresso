mod commands;
mod db;

use db::AppState;
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      let app_data_dir = app.path().app_data_dir()?;
      std::fs::create_dir_all(&app_data_dir)?;
      let conn = db::open_app_connection(&app_data_dir.join("espresso.db"))?;
      app.manage(AppState { db: Mutex::new(conn) });

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::pages::create_page,
      commands::pages::get_page,
      commands::pages::list_pages,
      commands::pages::update_page,
      commands::pages::delete_page,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
