use wasm_bindgen::prelude::*;
use wordcraft_fonts::FontDb;
use wordcraft_layout::{layout, LayoutCache, StrictOutput};

fn js_error(error: impl std::fmt::Display) -> JsError {
    JsError::new(&error.to_string())
}

#[wasm_bindgen(js_name = addFont)]
pub fn add_font(name: &str, bytes: &[u8]) -> Result<(), JsError> {
    FontDb::global().install_font(name, bytes).map_err(js_error)?;
    Ok(())
}

// Subsets retain the source font's internal family. Register each under its own
// family so a later shard doesn't get discarded as an already installed face.
#[wasm_bindgen(js_name = addFontShard)]
pub fn add_font_shard(family: &str, bytes: &[u8]) -> Result<(), JsError> {
    let font = wordcraft_fonts::decode_font_file(bytes).map_err(js_error)?;
    if FontDb::global().add_document_fonts(vec![(font, family.to_owned())]) == 0 {
        return Err(JsError::new("Could not register font shard"));
    }
    Ok(())
}

#[wasm_bindgen(js_name = convertToPdf)]
pub fn convert_to_pdf(bytes: &[u8]) -> Result<Vec<u8>, JsValue> {
    let document = if bytes.starts_with(b"PK\x03\x04") {
        wordcraft_docx::read(bytes).map_err(js_error)?
    } else if bytes.starts_with(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1") {
        wordcraft_doc::cfb_guard::check(bytes).map_err(js_error)?;
        if wordcraft_docx::is_encrypted(bytes) {
            return Err(JsError::new("Password-protected DOCX is not supported").into());
        }
        wordcraft_docbin::read(bytes).map_err(js_error)?
    } else {
        return Err(JsError::new("Expected a DOCX package or a binary DOC document").into());
    };
    let options = wordcraft_pdf::PdfOptions::default();
    let pages = layout(&document, &mut LayoutCache::new(), &options.layout_options());
    let display = options.display_options();
    let mut missing = pages.missing_glyphs(&document, &display, None);
    if let Some(watermark) = &document.settings.watermark {
        missing.merge(wordcraft_layout::missing_watermark_glyphs(watermark, wordcraft_pdf::WATERMARK_MAX_CHARS));
    }
    if !missing.is_empty() {
        let sample: Vec<_> = missing.chars.iter().take(8).map(|(ch, _)| format!("U+{:04X}", *ch as u32)).collect();
        let error = js_sys::Error::new(&format!("Missing glyphs: {} ({}). Load a suitable font before conversion.", missing.total, sample.join(", ")));
        let points: Vec<u32> = missing.chars.iter().map(|(ch, _)| *ch as u32).collect();
        let codes = js_sys::Uint32Array::from(&points[..]);
        js_sys::Reflect::set(&error, &"missingCodePoints".into(), &codes)?;
        return Err(error.into());
    }
    let (_, _, undecodable) = wordcraft_layout::undecodable_pictures(&document, &pages, None, &display, StrictOutput::Pdf);
    if document.missing_pictures.total > 0 || undecodable > 0 {
        return Err(JsError::new("Document contains a missing or undecodable picture").into());
    }
    Ok(wordcraft_pdf::export_layout(&document, &pages, &options).map_err(js_error)?)
}
