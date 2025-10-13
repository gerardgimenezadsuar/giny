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
            chunk_size: 2048,  // ~512 tokens (average 4 chars per token)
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

    let mut chunks = Vec::new();
    let mut start = 0;
    let text_len = text.len();
    let mut chunk_index = 0;

    while start < text_len {
        let end = (start + config.chunk_size).min(text_len);

        // Extract the chunk
        let mut chunk_text = &text[start..end];

        // If we're not at the end and didn't break on a space, try to break at word boundary
        if end < text_len {
            if let Some(last_space) = chunk_text.rfind(char::is_whitespace) {
                // Only break at word boundary if it's not too far back
                if last_space > config.chunk_size / 2 {
                    chunk_text = &chunk_text[..last_space];
                }
            }
        }

        let chunk_content = chunk_text.trim().to_string();

        // Only add non-empty chunks
        if !chunk_content.is_empty() {
            chunks.push(Chunk {
                content: chunk_content,
                index: chunk_index,
            });
            chunk_index += 1;
        }

        // Move start position with overlap
        let actual_chunk_len = chunk_text.len();
        start += actual_chunk_len.saturating_sub(config.chunk_overlap);

        // Ensure we make progress
        if start <= chunks.last().map(|_| start).unwrap_or(0) {
            start = (start + actual_chunk_len).min(text_len);
        }

        // Break if we're not making progress
        if start >= text_len || actual_chunk_len == 0 {
            break;
        }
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
        | "cpp" | "h" | "hpp" | "go" | "rb" | "php" | "css" | "html" | "xml" | "yaml"
        | "yml" | "toml" | "sh" | "bash" | "sql" | "r" | "swift" | "kt" | "scala" => {
            String::from_utf8(content.to_vec())
                .map_err(|e| format!("Invalid UTF-8 in file: {}", e))
        }
        "pdf" => extract_text_from_pdf(content),
        "docx" => extract_text_from_docx(content),
        _ => Err(format!("Unsupported file type: {}", extension)),
    }
}

/// Extract text from PDF file
fn extract_text_from_pdf(content: &[u8]) -> Result<String, String> {
    use std::io::Cursor;

    let cursor = Cursor::new(content);
    pdf_extract::extract_text_from_mem(content)
        .map_err(|e| format!("Failed to extract text from PDF: {}", e))
}

/// Extract text from DOCX file
fn extract_text_from_docx(content: &[u8]) -> Result<String, String> {
    use docx_rs::*;

    let docx = read_docx(content)
        .map_err(|e| format!("Failed to read DOCX file: {}", e))?;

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
