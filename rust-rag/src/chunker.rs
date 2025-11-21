/// Configuration for text chunking
pub struct ChunkerConfig {
    /// Target chunk size in characters
    pub chunk_size: usize,
    /// Overlap between chunks in characters
    pub chunk_overlap: usize,
}

impl Default for ChunkerConfig {
    fn default() -> Self {
        Self {
            chunk_size: 2048,   // ~512 tokens (average 4 chars per token)
            chunk_overlap: 200, // ~50 tokens overlap
        }
    }
}

pub struct Chunk {
    pub content: String,
    pub index: usize,
}

/// Split text into overlapping chunks
pub fn chunk_text(text: &str, config: &ChunkerConfig) -> Vec<Chunk> {
    if text.is_empty() {
        return vec![];
    }

    let chars: Vec<char> = text.chars().collect();
    let total_chars = chars.len();

    if total_chars == 0 {
        return vec![];
    }

    let mut chunks = Vec::new();
    let mut start = 0usize;
    let mut chunk_index = 0usize;

    while start < total_chars {
        let mut end = (start + config.chunk_size).min(total_chars);

        if end < total_chars {
            let mut search_start = start + config.chunk_size / 2;
            if search_start >= end {
                search_start = start;
            }

            for idx in (search_start..end).rev() {
                if chars[idx].is_whitespace() {
                    end = idx;
                    break;
                }
            }
        }

        if end <= start {
            end = (start + config.chunk_size).min(total_chars);
        }

        let chunk_string: String = chars[start..end].iter().collect();
        let chunk_content = chunk_string;

        if !chunk_content.trim().is_empty() {
            chunks.push(Chunk {
                content: chunk_content.trim().to_string(),
                index: chunk_index,
            });
            chunk_index += 1;
        }

        let actual_len = end.saturating_sub(start);
        if actual_len == 0 {
            start += 1;
            continue;
        }

        let advance = actual_len.saturating_sub(config.chunk_overlap);
        let advance = if advance == 0 { actual_len } else { advance };

        start = (start + advance).min(total_chars);
    }

    chunks
}

/// Extract text from file based on extension
pub fn extract_text_from_file(file_path: &str, content: &[u8]) -> Result<String, String> {
    let path = std::path::Path::new(file_path);
    let extension = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();

    match extension.as_str() {
        "txt" | "md" | "json" | "js" | "ts" | "tsx" | "jsx" | "rs" | "py" | "java" | "c"
        | "cpp" | "h" | "hpp" | "go" | "rb" | "php" | "css" | "html" | "xml" | "yaml" | "yml"
        | "toml" | "sh" | "bash" | "sql" | "r" | "swift" | "kt" | "scala" => {
            String::from_utf8(content.to_vec()).map_err(|e| format!("Invalid UTF-8 in file: {}", e))
        }
        "pdf" => extract_text_from_pdf(content),
        "docx" => extract_text_from_docx(content),
        _ => Err(format!("Unsupported file type: {}", extension)),
    }
}

/// Extract text from PDF file
fn extract_text_from_pdf(content: &[u8]) -> Result<String, String> {
    use std::panic::{catch_unwind, AssertUnwindSafe};

    let extraction_result = catch_unwind(AssertUnwindSafe(|| {
        pdf_extract::extract_text_from_mem(content)
    }));

    let primary_error = match extraction_result {
        Ok(Ok(text)) => return Ok(text),
        Ok(Err(err)) => format!("Failed to extract text from PDF: {}", err),
        Err(panic_payload) => {
            let panic_message = if let Some(message) = panic_payload.downcast_ref::<&str>() {
                message.to_string()
            } else if let Some(message) = panic_payload.downcast_ref::<String>() {
                message.clone()
            } else {
                "Unknown panic while extracting text from PDF".to_string()
            };

            format!(
                "Failed to extract text from PDF due to internal panic: {}",
                panic_message
            )
        }
    };

    match fallback_pdf_extraction(content) {
        Ok(text) => Ok(text),
        Err(fallback_error) => Err(format!(
            "{}; fallback parser also failed: {}",
            primary_error, fallback_error
        )),
    }
}

/// Extract text from DOCX file
fn extract_text_from_docx(content: &[u8]) -> Result<String, String> {
    use docx_rs::*;

    let docx = read_docx(content).map_err(|e| format!("Failed to read DOCX file: {}", e))?;

    let mut text = String::new();

    // Extract text from all paragraphs
    for child in docx.document.children {
        if let DocumentChild::Paragraph(para) = child {
            for child in para.children {
                if let ParagraphChild::Run(run) = child {
                    for child in run.children {
                        if let RunChild::Text(t) = child {
                            text.push_str(&t.text);
                        }
                    }
                }
            }
            text.push('\n');
        }
    }

    Ok(text)
}

fn fallback_pdf_extraction(content: &[u8]) -> Result<String, String> {
    use lopdf::Document;

    let doc = Document::load_mem(content)
        .map_err(|e| format!("Fallback failed to load PDF: {}", e))?;

    let mut page_numbers: Vec<u32> = doc.get_pages().keys().copied().collect();
    if page_numbers.is_empty() {
        return Ok(String::new());
    }

    page_numbers.sort_unstable();

    doc.extract_text(&page_numbers)
        .map_err(|e| format!("Fallback failed to extract text: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_chunk_text_basic() {
        let text = "This is a test. This is only a test. If this were a real emergency, you would be instructed where to tune in your area for news and official information.";
        let config = ChunkerConfig {
            chunk_size: 50,
            chunk_overlap: 10,
        };

        let chunks = chunk_text(text, &config);
        assert!(chunks.len() > 1);
        assert!(chunks[0].content.len() <= 50);
    }

    #[test]
    fn test_chunk_text_empty() {
        let chunks = chunk_text("", &ChunkerConfig::default());
        assert_eq!(chunks.len(), 0);
    }

    #[test]
    fn test_extract_supported_file() {
        let content = b"Hello, world!";
        let result = extract_text_from_file("test.txt", content);
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), "Hello, world!");
    }

    #[test]
    fn test_extract_unsupported_file() {
        let content = b"binary data";
        let result = extract_text_from_file("test.exe", content);
        assert!(result.is_err());
    }
}
