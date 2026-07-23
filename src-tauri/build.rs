const EMBEDDED_ENV_KEYS: &[&str] = &[
    "S3_API",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_KEY",
    "PUBLIC_DEV_URL",
    "SUPABASE_PROJECT_URL",
    "SUPABASE_ANON_PUBLIC",
    "UNSPLASH_ACCESS_KEY",
];

fn main() {
    let env_path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../.env");
    println!("cargo:rerun-if-changed={}", env_path.display());

    if let Ok(iter) = dotenvy::from_path_iter(&env_path) {
        for item in iter {
            let (key, value) = item.expect("linha inválida em .env");
            if EMBEDDED_ENV_KEYS.contains(&key.as_str()) {
                println!("cargo:rustc-env={key}={value}");
            }
        }
    }

    tauri_build::build()
}
