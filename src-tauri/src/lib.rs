use std::{collections::HashMap, fs, io::{Read, Write}, path::PathBuf};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

#[derive(serde::Deserialize)]
struct ZipEntry {
    path: String,
    content: String,
}

#[derive(serde::Serialize)]
struct ScannedFile {
    relative_path: String,
    content: String,
}

fn normalize_path(path: &str) -> String {
    path.replace('\\', "/")
}

fn is_editable_path(path: &str) -> bool {
    let normalized = normalize_path(path);
    normalized == "pack.mcmeta"
        || normalized.starts_with("assets/starsources/bodies/")
        || normalized.starts_with("assets/starsources/lang/")
}

#[tauri::command]
fn import_pack_icon(zip_path: String, source_path: String) -> Result<String, String> {
    let mut target_path = PathBuf::from(&zip_path);
    target_path.push("astralis_celestialpack.zip"); 
    
    let mut entries = read_archive_bytes(&target_path)?;
    let content = fs::read(&source_path).map_err(|error| format!("读取图标失败: {error}"))?;
    
    entries.insert("pack.png".into(), content);

    write_zip_bytes(&target_path, &entries)?;
    Ok("资源包图标已导入".into())
}

fn read_archive_bytes(archive_path: &PathBuf) -> Result<HashMap<String, Vec<u8>>, String> {
    if !archive_path.exists() {
        return Ok(HashMap::new());
    }

    let file = fs::File::open(archive_path).map_err(|error| format!("打开 zip 失败: {error}"))?;
    let mut archive = ZipArchive::new(file).map_err(|error| format!("读取 zip 失败: {error}"))?;

    let mut entries = HashMap::new();
    for index in 0..archive.len() {
        let mut file = archive.by_index(index).map_err(|error| format!("读取 zip 条目失败: {error}"))?;
        if file.is_dir() {
            continue;
        }

        let mut content = Vec::new();
        file.read_to_end(&mut content)
            .map_err(|error| format!("读取 zip 内容失败: {error}"))?;
        entries.insert(normalize_path(file.name()), content);
    }

    Ok(entries)
}

fn write_zip_bytes(target_path: &PathBuf, entries: &HashMap<String, Vec<u8>>) -> Result<(), String> {
    let mut temp_path = target_path.clone();
    temp_path.set_extension("zip.tmp");

    if temp_path.exists() {
        fs::remove_file(&temp_path).map_err(|error| format!("清理临时 zip 失败: {error}"))?;
    }

    let file = fs::File::create(&temp_path).map_err(|error| format!("创建 zip 失败: {error}"))?;
    let mut zip_writer = ZipWriter::new(file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let mut paths: Vec<_> = entries.keys().cloned().collect();
    paths.sort();

    for path in paths {
        let content = entries.get(&path).ok_or_else(|| format!("缺少 zip 条目: {path}"))?;
        zip_writer
            .start_file(&path, options)
            .map_err(|error| format!("写入 zip 条目失败: {error}"))?;
        zip_writer
            .write_all(content)
            .map_err(|error| format!("写入 zip 内容失败: {error}"))?;
    }

    zip_writer.finish().map_err(|error| format!("完成 zip 失败: {error}"))?;

    if target_path.exists() {
        fs::remove_file(target_path).map_err(|error| format!("覆盖原 zip 失败: {error}"))?;
    }
    fs::rename(&temp_path, target_path).map_err(|error| format!("替换 zip 失败: {error}"))?;

    Ok(())
}

#[tauri::command]
fn save_zip(zip_path: String, entries: Vec<ZipEntry>, valid_textures: Vec<String>) -> Result<String, String> {
    let mut target_path = PathBuf::from(&zip_path);
    target_path.push("astralis_celestialpack.zip");
    
    let mut existing_entries = read_archive_bytes(&target_path)?;

    existing_entries.retain(|path, _| {
        if is_editable_path(path) {
            return false;
        }
        if path.starts_with("assets/starsources/textures/gui/celestialbodies/") {
            return valid_textures.contains(path);
        }
        true
    });
    
    for entry in &entries {
        existing_entries.insert(normalize_path(&entry.path), entry.content.as_bytes().to_vec());
    }

    write_zip_bytes(&target_path, &existing_entries)?;
    Ok(format!("已保存到 {}", target_path.to_string_lossy()))
}

#[tauri::command]
fn scan_zip(zip_path: String) -> Result<Vec<ScannedFile>, String> {
    let archive_path = PathBuf::from(&zip_path);
    if !archive_path.exists() {
        return Ok(vec![]);
    }

    let file = fs::File::open(&archive_path).map_err(|error| format!("打开 zip 失败: {error}"))?;
    let mut archive = ZipArchive::new(file).map_err(|error| format!("读取 zip 失败: {error}"))?;

    let mut results = Vec::new();
    for index in 0..archive.len() {
        let mut file = archive.by_index(index).map_err(|error| format!("读取 zip 条目失败: {error}"))?;
        if file.is_dir() {
            continue;
        }

        let name = normalize_path(file.name());
        let is_json_or_lang = PathBuf::from(&name)
            .extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext == "json" || ext == "lang");

        if !is_json_or_lang {
            continue;
        }
        if !is_editable_path(&name) {
            continue;
        }

        let mut content = String::new();
        file.read_to_string(&mut content)
            .map_err(|error| format!("读取文件失败 {name}: {error}"))?;

        results.push(ScannedFile { relative_path: name, content });
    }

    Ok(results)
}

#[tauri::command]
fn import_texture(zip_path: String, system_name: String, body_name: String, source_path: String) -> Result<String, String> {
    let mut target_path = PathBuf::from(&zip_path);
    target_path.push("astralis_celestialpack.zip"); 
    
    let mut entries = read_archive_bytes(&target_path)?;
    let texture_path = normalize_path(&format!("assets/starsources/textures/gui/celestialbodies/{system_name}/{body_name}.png"));
    let content = fs::read(&source_path).map_err(|error| format!("读取贴图失败: {error}"))?;
    entries.insert(texture_path, content);

    write_zip_bytes(&target_path, &entries)?;
    Ok("贴图已导入".into())
}

#[tauri::command]
fn read_zip_file(zip_path: String, file_path: String) -> Result<Vec<u8>, String> {
    let mut target_path = PathBuf::from(&zip_path);
    target_path.push("astralis_celestialpack.zip");

    if !target_path.exists() {
        return Err("资源包不存在".into());
    }

    let file = fs::File::open(&target_path).map_err(|error| format!("打开 zip 失败: {error}"))?;
    let mut archive = ZipArchive::new(file).map_err(|error| format!("读取 zip 失败: {error}"))?;

    // 在 ZIP 内寻找指定文件
    let mut zip_file = archive.by_name(&file_path).map_err(|error| format!("找不到文件: {error}"))?;
    
    let mut content = Vec::new();
    zip_file.read_to_end(&mut content).map_err(|error| format!("读取内容失败: {error}"))?;
    
    Ok(content)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_zip, scan_zip, import_texture, import_pack_icon, read_zip_file])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
