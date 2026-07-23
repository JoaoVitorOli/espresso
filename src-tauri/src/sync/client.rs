#[derive(Debug, Clone, PartialEq)]
pub struct SupabaseConfig {
    pub url: String,
    pub anon_key: String,
}

pub fn load_supabase_config_from_env() -> Result<SupabaseConfig, String> {
    let read = |key: &str| {
        std::env::var(key).map_err(|_| format!("variável de ambiente {key} não configurada"))
    };

    Ok(SupabaseConfig {
        url: read("SUPABASE_PROJECT_URL")?.trim_end_matches('/').to_string(),
        anon_key: read("SUPABASE_ANON_PUBLIC")?,
    })
}

pub fn select_own_rows_url(config: &SupabaseConfig, table: &str, user_id: &str) -> String {
    format!(
        "{}/rest/v1/{table}?select=*&user_id=eq.{user_id}",
        config.url
    )
}

pub fn upsert_url(config: &SupabaseConfig, table: &str) -> String {
    format!("{}/rest/v1/{table}?on_conflict=id", config.url)
}

pub fn delete_url(config: &SupabaseConfig, table: &str, ids: &[String]) -> String {
    format!("{}/rest/v1/{table}?id=in.({})", config.url, ids.join(","))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn config() -> SupabaseConfig {
        SupabaseConfig {
            url: "https://project.supabase.co".to_string(),
            anon_key: "anon-key".to_string(),
        }
    }

    #[test]
    fn select_own_rows_url_filters_by_user_and_selects_all_columns() {
        let url = select_own_rows_url(&config(), "pages", "user-123");

        assert_eq!(
            url,
            "https://project.supabase.co/rest/v1/pages?select=*&user_id=eq.user-123"
        );
    }

    #[test]
    fn upsert_url_targets_table_with_id_conflict_resolution() {
        let url = upsert_url(&config(), "workspaces");

        assert_eq!(
            url,
            "https://project.supabase.co/rest/v1/workspaces?on_conflict=id"
        );
    }

    #[test]
    fn delete_url_filters_by_id_list() {
        let url = delete_url(&config(), "pages", &["a".to_string(), "b".to_string()]);

        assert_eq!(url, "https://project.supabase.co/rest/v1/pages?id=in.(a,b)");
    }

    #[test]
    fn load_supabase_config_trims_trailing_slash() {
        std::env::set_var("SUPABASE_PROJECT_URL", "https://project.supabase.co/");
        std::env::set_var("SUPABASE_ANON_PUBLIC", "anon-key");

        let config = load_supabase_config_from_env().unwrap();

        assert_eq!(config.url, "https://project.supabase.co");
        assert_eq!(config.anon_key, "anon-key");

        std::env::remove_var("SUPABASE_PROJECT_URL");
        std::env::remove_var("SUPABASE_ANON_PUBLIC");
    }
}
