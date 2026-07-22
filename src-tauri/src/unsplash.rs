use serde::{Deserialize, Serialize};

const SEARCH_URL: &str = "https://api.unsplash.com/search/photos";
const PER_PAGE: u32 = 20;

#[derive(Debug, Clone, PartialEq)]
pub struct UnsplashConfig {
    pub access_key: String,
}

pub fn parse_unsplash_config(access_key: &str) -> Result<UnsplashConfig, String> {
    if access_key.is_empty() {
        return Err("UNSPLASH_ACCESS_KEY não configurada".to_string());
    }

    Ok(UnsplashConfig { access_key: access_key.to_string() })
}

pub fn load_unsplash_config_from_env() -> Result<UnsplashConfig, String> {
    let access_key = std::env::var("UNSPLASH_ACCESS_KEY")
        .map_err(|_| "variável de ambiente UNSPLASH_ACCESS_KEY não configurada".to_string())?;
    parse_unsplash_config(&access_key)
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UnsplashImage {
    pub id: String,
    pub title: String,
    pub thumbnail_url: String,
    pub image_url: String,
}

#[derive(Debug, Deserialize)]
struct RawSearchResponse {
    results: Vec<RawPhoto>,
}

#[derive(Debug, Deserialize)]
struct RawPhoto {
    id: String,
    alt_description: Option<String>,
    description: Option<String>,
    urls: RawPhotoUrls,
}

#[derive(Debug, Deserialize)]
struct RawPhotoUrls {
    thumb: String,
    regular: String,
}

pub fn parse_search_response(body: &str) -> Result<Vec<UnsplashImage>, String> {
    let parsed: RawSearchResponse =
        serde_json::from_str(body).map_err(|e| format!("resposta inválida da Unsplash: {e}"))?;

    Ok(parsed
        .results
        .into_iter()
        .map(|photo| UnsplashImage {
            id: photo.id,
            title: photo
                .alt_description
                .or(photo.description)
                .unwrap_or_default(),
            thumbnail_url: photo.urls.thumb,
            image_url: photo.urls.regular,
        })
        .collect())
}

pub async fn search_photos(config: &UnsplashConfig, query: &str) -> Result<Vec<UnsplashImage>, String> {
    if query.trim().is_empty() {
        return Ok(Vec::new());
    }

    let url = url::Url::parse_with_params(
        SEARCH_URL,
        &[("query", query), ("per_page", &PER_PAGE.to_string())],
    )
    .map_err(|e| e.to_string())?;

    let response = reqwest::Client::new()
        .get(url)
        .header("Authorization", format!("Client-ID {}", config.access_key))
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .text()
        .await
        .map_err(|e| e.to_string())?;

    parse_search_response(&response)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_unsplash_config_rejects_empty_access_key() {
        assert!(parse_unsplash_config("").is_err());
    }

    #[test]
    fn parse_unsplash_config_accepts_access_key() {
        let config = parse_unsplash_config("abc123").unwrap();
        assert_eq!(config.access_key, "abc123");
    }

    #[test]
    fn parse_search_response_maps_results_preferring_alt_description() {
        let body = r#"{
            "results": [
                {
                    "id": "photo-1",
                    "alt_description": "uma xícara de café",
                    "description": "descrição longa",
                    "urls": { "thumb": "https://img/thumb1", "regular": "https://img/full1" }
                }
            ]
        }"#;

        let images = parse_search_response(body).unwrap();

        assert_eq!(
            images,
            vec![UnsplashImage {
                id: "photo-1".to_string(),
                title: "uma xícara de café".to_string(),
                thumbnail_url: "https://img/thumb1".to_string(),
                image_url: "https://img/full1".to_string(),
            }]
        );
    }

    #[test]
    fn parse_search_response_falls_back_to_description_when_no_alt_description() {
        let body = r#"{
            "results": [
                {
                    "id": "photo-2",
                    "alt_description": null,
                    "description": "descrição longa",
                    "urls": { "thumb": "https://img/thumb2", "regular": "https://img/full2" }
                }
            ]
        }"#;

        let images = parse_search_response(body).unwrap();

        assert_eq!(images[0].title, "descrição longa");
    }

    #[test]
    fn parse_search_response_defaults_title_to_empty_when_no_description() {
        let body = r#"{
            "results": [
                {
                    "id": "photo-3",
                    "alt_description": null,
                    "description": null,
                    "urls": { "thumb": "https://img/thumb3", "regular": "https://img/full3" }
                }
            ]
        }"#;

        let images = parse_search_response(body).unwrap();

        assert_eq!(images[0].title, "");
    }

    #[test]
    fn parse_search_response_handles_empty_results() {
        let body = r#"{"results": []}"#;
        assert_eq!(parse_search_response(body).unwrap(), Vec::new());
    }

    #[test]
    fn parse_search_response_rejects_malformed_json() {
        assert!(parse_search_response("not json").is_err());
    }
}
