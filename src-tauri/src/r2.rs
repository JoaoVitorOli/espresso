use std::collections::HashSet;
use std::time::Duration;

use rusty_s3::actions::ListObjectsV2;
use rusty_s3::{Bucket, Credentials, S3Action, UrlStyle};
use serde::Serialize;
use url::Url;

use crate::attachments::sanitize_file_name;

const PRESIGN_DURATION: Duration = Duration::from_secs(60);
const REGION: &str = "auto";
const DEFAULT_BUCKET: &str = "espresso";

#[derive(Debug, Clone, PartialEq)]
pub struct R2Config {
    pub endpoint: Url,
    pub bucket: String,
    pub access_key_id: String,
    pub secret_key: String,
    pub public_url_base: String,
}

pub fn parse_r2_config(
    s3_api: &str,
    access_key_id: &str,
    secret_key: &str,
    public_url_base: &str,
) -> Result<R2Config, String> {
    if access_key_id.is_empty() {
        return Err("R2_ACCESS_KEY_ID não configurada".to_string());
    }
    if secret_key.is_empty() {
        return Err("R2_SECRET_KEY não configurada".to_string());
    }
    if public_url_base.is_empty() {
        return Err("PUBLIC_DEV_URL não configurada".to_string());
    }

    let url = Url::parse(s3_api).map_err(|e| format!("S3_API inválida: {e}"))?;

    let bucket = url.path().trim_matches('/');
    let bucket = if bucket.is_empty() { DEFAULT_BUCKET } else { bucket }.to_string();

    let mut endpoint = url;
    endpoint.set_path("");

    Ok(R2Config {
        endpoint,
        bucket,
        access_key_id: access_key_id.to_string(),
        secret_key: secret_key.to_string(),
        public_url_base: public_url_base.trim_end_matches('/').to_string(),
    })
}

pub fn load_r2_config_from_env() -> Result<R2Config, String> {
    let read = |key: &str| {
        std::env::var(key).map_err(|_| format!("variável de ambiente {key} não configurada"))
    };

    parse_r2_config(
        &read("S3_API")?,
        &read("R2_ACCESS_KEY_ID")?,
        &read("R2_SECRET_KEY")?,
        &read("PUBLIC_DEV_URL")?,
    )
}

pub fn object_key(original_name: &str) -> String {
    format!("{}-{}", uuid::Uuid::new_v4(), sanitize_file_name(original_name))
}

pub fn public_url(config: &R2Config, key: &str) -> String {
    format!("{}/{}", config.public_url_base, key)
}

fn bucket_and_credentials(config: &R2Config) -> Result<(Bucket, Credentials), String> {
    let bucket = Bucket::new(
        config.endpoint.clone(),
        UrlStyle::Path,
        config.bucket.clone(),
        REGION,
    )
    .map_err(|e| e.to_string())?;
    let credentials = Credentials::new(&config.access_key_id, &config.secret_key);
    Ok((bucket, credentials))
}

pub async fn upload_object(
    config: &R2Config,
    key: &str,
    content_type: &str,
    data: Vec<u8>,
) -> Result<(), String> {
    let (bucket, credentials) = bucket_and_credentials(config)?;

    let action = bucket.put_object(Some(&credentials), key);
    let signed_url = action.sign(PRESIGN_DURATION);

    let client = reqwest::Client::new();
    client
        .put(signed_url)
        .header("content-type", content_type)
        .body(data)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?;

    Ok(())
}

pub async fn list_all_keys(config: &R2Config) -> Result<Vec<String>, String> {
    let (bucket, credentials) = bucket_and_credentials(config)?;
    let client = reqwest::Client::new();

    let mut keys = Vec::new();
    let mut continuation_token: Option<String> = None;

    loop {
        let mut action = ListObjectsV2::new(&bucket, Some(&credentials));
        if let Some(token) = &continuation_token {
            action.with_continuation_token(token);
        }
        let signed_url = action.sign(PRESIGN_DURATION);

        let text = client
            .get(signed_url)
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .text()
            .await
            .map_err(|e| e.to_string())?;

        let parsed = ListObjectsV2::parse_response(&text).map_err(|e| e.to_string())?;
        keys.extend(parsed.contents.into_iter().map(|object| object.key));

        match parsed.next_continuation_token {
            Some(token) => continuation_token = Some(token),
            None => break,
        }
    }

    Ok(keys)
}

pub async fn delete_object(config: &R2Config, key: &str) -> Result<(), String> {
    let (bucket, credentials) = bucket_and_credentials(config)?;
    let action = bucket.delete_object(Some(&credentials), key);
    let signed_url = action.sign(PRESIGN_DURATION);

    reqwest::Client::new()
        .delete(signed_url)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?;

    Ok(())
}

pub fn extract_referenced_keys(texts: &[&str], public_url_base: &str) -> HashSet<String> {
    let prefix = format!("{public_url_base}/");
    let mut keys = HashSet::new();

    for text in texts {
        let mut rest = *text;
        while let Some(pos) = rest.find(prefix.as_str()) {
            let after = &rest[pos + prefix.len()..];
            let end = after
                .find(|c: char| c == '"' || c == '\\' || c.is_whitespace())
                .unwrap_or(after.len());
            let key = &after[..end];
            if !key.is_empty() {
                keys.insert(key.to_string());
            }
            rest = &after[end..];
        }
    }

    keys
}

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanupReport {
    pub scanned: usize,
    pub referenced: usize,
    pub deleted: Vec<String>,
    pub failed: Vec<(String, String)>,
}

pub async fn cleanup_unused_objects(
    config: &R2Config,
    referenced_texts: &[&str],
) -> Result<CleanupReport, String> {
    let referenced = extract_referenced_keys(referenced_texts, &config.public_url_base);
    let all_keys = list_all_keys(config).await?;

    log::info!(
        "attachment cleanup: {} object(s) in bucket, {} referenced key(s) found",
        all_keys.len(),
        referenced.len()
    );

    let mut report = CleanupReport {
        scanned: all_keys.len(),
        referenced: referenced.len(),
        ..Default::default()
    };

    for key in all_keys {
        if referenced.contains(&key) {
            continue;
        }
        match delete_object(config, &key).await {
            Ok(()) => {
                log::info!("attachment cleanup: deleted {key}");
                report.deleted.push(key);
            }
            Err(err) => {
                log::error!("attachment cleanup: failed to delete {key}: {err}");
                report.failed.push((key, err));
            }
        }
    }

    Ok(report)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_r2_config_extracts_bucket_from_s3_api_path() {
        let config = parse_r2_config(
            "https://abc123.r2.cloudflarestorage.com/espresso",
            "key",
            "secret",
            "https://pub-xyz.r2.dev",
        )
        .unwrap();

        assert_eq!(config.bucket, "espresso");
        assert_eq!(config.endpoint.host_str(), Some("abc123.r2.cloudflarestorage.com"));
    }

    #[test]
    fn parse_r2_config_defaults_bucket_when_s3_api_has_no_path() {
        let config = parse_r2_config(
            "https://abc123.r2.cloudflarestorage.com",
            "key",
            "secret",
            "https://pub-xyz.r2.dev",
        )
        .unwrap();

        assert_eq!(config.bucket, "espresso");
    }

    #[test]
    fn parse_r2_config_rejects_invalid_url() {
        assert!(parse_r2_config("not a url", "key", "secret", "https://x").is_err());
    }

    #[test]
    fn parse_r2_config_rejects_empty_credentials() {
        assert!(parse_r2_config("https://x.com", "", "secret", "https://y").is_err());
        assert!(parse_r2_config("https://x.com", "key", "", "https://y").is_err());
        assert!(parse_r2_config("https://x.com", "key", "secret", "").is_err());
    }

    #[test]
    fn parse_r2_config_trims_trailing_slash_from_public_url() {
        let config = parse_r2_config("https://x.com/b", "k", "s", "https://pub.dev/").unwrap();
        assert_eq!(config.public_url_base, "https://pub.dev");
    }

    #[test]
    fn object_key_keeps_sanitized_name_suffix() {
        let key = object_key("Relatório Final.pdf");
        assert!(key.ends_with("-Relatório Final.pdf"));
    }

    #[test]
    fn public_url_joins_base_and_key() {
        let config = R2Config {
            endpoint: Url::parse("https://x.com").unwrap(),
            bucket: "b".to_string(),
            access_key_id: "k".to_string(),
            secret_key: "s".to_string(),
            public_url_base: "https://pub.dev".to_string(),
        };
        assert_eq!(public_url(&config, "abc-file.png"), "https://pub.dev/abc-file.png");
    }

    #[test]
    fn extract_referenced_keys_finds_single_reference() {
        let doc = r#"[{"type":"img","url":"https://pub.dev/abc-file.png","children":[{"text":""}]}]"#;

        let keys = extract_referenced_keys(&[doc], "https://pub.dev");

        assert_eq!(keys, HashSet::from(["abc-file.png".to_string()]));
    }

    #[test]
    fn extract_referenced_keys_finds_multiple_references_across_texts() {
        let doc_a = r#"{"url":"https://pub.dev/a.png"}"#;
        let doc_b = r#"{"url":"https://pub.dev/b.mp4","other":"https://pub.dev/c.pdf"}"#;

        let keys = extract_referenced_keys(&[doc_a, doc_b], "https://pub.dev");

        assert_eq!(
            keys,
            HashSet::from(["a.png".to_string(), "b.mp4".to_string(), "c.pdf".to_string()])
        );
    }

    #[test]
    fn extract_referenced_keys_deduplicates_repeated_references() {
        let doc = r#"[{"url":"https://pub.dev/a.png"},{"url":"https://pub.dev/a.png"}]"#;

        let keys = extract_referenced_keys(&[doc], "https://pub.dev");

        assert_eq!(keys, HashSet::from(["a.png".to_string()]));
    }

    #[test]
    fn extract_referenced_keys_returns_empty_when_no_matches() {
        let doc = r#"[{"type":"p","children":[{"text":"sem anexos"}]}]"#;

        assert!(extract_referenced_keys(&[doc], "https://pub.dev").is_empty());
    }

    #[test]
    fn extract_referenced_keys_ignores_unrelated_urls() {
        let doc = r#"{"url":"https://outro-dominio.com/x.png"}"#;

        assert!(extract_referenced_keys(&[doc], "https://pub.dev").is_empty());
    }
}
