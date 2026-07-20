use std::path::{Path, PathBuf};

pub const MAX_ATTACHMENT_BYTES: usize = 50 * 1024 * 1024;

pub fn sanitize_file_name(name: &str) -> String {
    let last_component = name
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or("");

    let cleaned: String = last_component
        .chars()
        .map(|c| {
            if c.is_control() || matches!(c, '<' | '>' | ':' | '"' | '?' | '*' | '|') {
                '_'
            } else {
                c
            }
        })
        .collect();

    let trimmed = cleaned.trim().trim_matches('.');
    if trimmed.is_empty() {
        "arquivo".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn validate_attachment_size(size: usize) -> Result<(), String> {
    if size == 0 {
        return Err("arquivo vazio".to_string());
    }
    if size > MAX_ATTACHMENT_BYTES {
        return Err(format!(
            "arquivo excede o limite de {} MB",
            MAX_ATTACHMENT_BYTES / (1024 * 1024)
        ));
    }
    Ok(())
}

pub fn write_attachment(dir: &Path, original_name: &str, data: &[u8]) -> std::io::Result<PathBuf> {
    std::fs::create_dir_all(dir)?;
    let file_name = format!(
        "{}-{}",
        uuid::Uuid::new_v4(),
        sanitize_file_name(original_name)
    );
    let path = dir.join(file_name);
    std::fs::write(&path, data)?;
    Ok(path)
}

pub fn percent_decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut decoded: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;

    while i < bytes.len() {
        if bytes[i] == b'%' {
            let hex = bytes.get(i + 1..i + 3).and_then(|pair| {
                std::str::from_utf8(pair)
                    .ok()
                    .and_then(|s| u8::from_str_radix(s, 16).ok())
            });
            if let Some(byte) = hex {
                decoded.push(byte);
                i += 3;
                continue;
            }
        }
        decoded.push(bytes[i]);
        i += 1;
    }

    String::from_utf8_lossy(&decoded).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn percent_decode_passes_plain_ascii_through() {
        assert_eq!(percent_decode("nota.txt"), "nota.txt");
    }

    #[test]
    fn percent_decode_decodes_utf8_sequences() {
        assert_eq!(percent_decode("relat%C3%B3rio.pdf"), "relatório.pdf");
        assert_eq!(percent_decode("v%C3%ADdeo%20final.mp4"), "vídeo final.mp4");
    }

    #[test]
    fn percent_decode_keeps_malformed_sequences_as_is() {
        assert_eq!(percent_decode("50%25"), "50%");
        assert_eq!(percent_decode("a%ZZb"), "a%ZZb");
        assert_eq!(percent_decode("fim%"), "fim%");
    }

    #[test]
    fn sanitize_file_name_keeps_simple_names() {
        assert_eq!(sanitize_file_name("relatorio.pdf"), "relatorio.pdf");
    }

    #[test]
    fn sanitize_file_name_strips_path_components() {
        assert_eq!(sanitize_file_name("../../etc/passwd"), "passwd");
        assert_eq!(sanitize_file_name("C:\\pasta\\nota.txt"), "nota.txt");
    }

    #[test]
    fn sanitize_file_name_replaces_reserved_chars() {
        assert_eq!(sanitize_file_name("a?b*c|d.png"), "a_b_c_d.png");
    }

    #[test]
    fn sanitize_file_name_falls_back_when_nothing_remains() {
        assert_eq!(sanitize_file_name(""), "arquivo");
        assert_eq!(sanitize_file_name("///"), "arquivo");
    }

    #[test]
    fn validate_attachment_size_rejects_empty() {
        assert!(validate_attachment_size(0).is_err());
    }

    #[test]
    fn validate_attachment_size_rejects_oversized() {
        assert!(validate_attachment_size(MAX_ATTACHMENT_BYTES + 1).is_err());
    }

    #[test]
    fn validate_attachment_size_accepts_within_limit() {
        assert!(validate_attachment_size(1).is_ok());
        assert!(validate_attachment_size(MAX_ATTACHMENT_BYTES).is_ok());
    }

    fn temp_dir() -> PathBuf {
        std::env::temp_dir().join(format!("espresso-test-{}", uuid::Uuid::new_v4()))
    }

    #[test]
    fn write_attachment_persists_bytes() {
        let dir = temp_dir();

        let path = write_attachment(&dir, "nota.txt", b"conteudo").unwrap();

        assert_eq!(std::fs::read(&path).unwrap(), b"conteudo");
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn write_attachment_keeps_original_name_and_extension_in_path() {
        let dir = temp_dir();

        let path = write_attachment(&dir, "nota.txt", b"x").unwrap();

        let file_name = path.file_name().unwrap().to_string_lossy();
        assert!(file_name.ends_with("-nota.txt"));
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn write_attachment_generates_unique_paths_for_same_name() {
        let dir = temp_dir();

        let first = write_attachment(&dir, "nota.txt", b"a").unwrap();
        let second = write_attachment(&dir, "nota.txt", b"b").unwrap();

        assert_ne!(first, second);
        assert_eq!(std::fs::read(&first).unwrap(), b"a");
        assert_eq!(std::fs::read(&second).unwrap(), b"b");
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn write_attachment_sanitizes_traversal_attempts() {
        let dir = temp_dir();

        let path = write_attachment(&dir, "../../fora.txt", b"x").unwrap();

        assert!(path.starts_with(&dir));
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
