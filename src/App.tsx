import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { For, Show, createEffect, createMemo, createSignal, JSX, Switch, Match, Index } from "solid-js";
import { createStore, produce } from "solid-js/store";

import {
  AppBar, Toolbar, Typography, Button, Box, Container, Paper, List,
  ListItem, ListItemButton, ListItemText, IconButton, Menu, MenuItem, Alert,
  TextField as MuiTextField, Stack, Chip
} from "@suid/material";

import AddIcon from "@suid/icons-material/Add";
import DeleteIcon from "@suid/icons-material/Delete";
import RefreshIcon from "@suid/icons-material/Refresh";
import ImageIcon from "@suid/icons-material/Image";
import FolderOpenIcon from "@suid/icons-material/FolderOpen";
import SaveIcon from "@suid/icons-material/Save";
import SettingsIcon from "@suid/icons-material/Settings";

import type { BodyData, CelestialType, ExtraLangEntry, ExtraStar, ProjectEntry } from "./types";
import { TYPE_OPTIONS, createEntry } from "./types";
import { buildPreview } from "./preview";
import { applyLangFiles, extractPackDescription, parseScannedEntries } from "./importer";

import { ColorPickerField, CreateBodyDialog, Field, MultiTagField, SelectField, Toggle } from "./components";
import { buildExportEntries, buildValidTexturePaths } from "./utils";

function App() {
  const [entries, setEntries] = createStore<ProjectEntry[]>([]);
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = createSignal(false);
  const [, setPendingType] = createSignal<CelestialType>("planet");
  const [archive, setArchive] = createStore({
    path: "" as string | null,
    status: "尚未选择 resourcepacks 文件夹",
  });
  const [ui, setUi] = createStore({
    status: "",
    isSaving: false
  });

  const [anchorEl, setAnchorEl] = createSignal<null | HTMLElement>(null);
  const [globalData, setGlobalData] = createStore({ extraLangEntries: [] as ExtraLangEntry[], packDescription: "StarMaker Celestial Pack" });

  const selectedEntry = createMemo(() => entries.find((e) => e.id === selectedId()) ?? null);
  const selectedIdx = createMemo(() => entries.findIndex((e) => e.id === selectedId()));
  const [imageRefreshToken, setImageRefreshToken] = createSignal(0);

  const handleUploadTexture = async (entry: ProjectEntry) => {
    if (!archive.path) return;
    const file = await open({ multiple: false, filters: [{ name: "Image", extensions: ["png"] }] });
    if (file && typeof file === "string") {
      if (!file.toLowerCase().endsWith(".png")) {
        setUi("status", "错误：必须选择 .png 格式的图片！");
        return;
      }

      try {
        let sysName = "sol";
        if (entry.type === "moon" || entry.type === "asteroid") sysName = "moons";
        else if (entry.type === "planet") sysName = entry.data.parentSystem || "sol";
        else if (entry.type === "system") sysName = entry.data.name || "sol";

        await invoke("import_texture", {
          zipPath: archive.path, systemName: sysName, bodyName: entry.data.name, sourcePath: file,
        });
        setUi("status", `贴图导入成功！保存至 ${sysName}/${entry.data.name}.png`);

        setImageRefreshToken(t => t + 1);
      } catch (e) {
        setUi("status", `导入贴图失败: ${e}`);
      }
    }
  };

  const addBody = (type: CelestialType, enName: string, zhName: string) => {
    if (!archive.path) {
      setUi("status", "警告：请先选择 resourcepacks 文件夹再创建天体！");
      setCreateDialogOpen(false);
      return;
    }

    const registryName = enName.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    
    if (!registryName) {
      setUi("status", "错误：英文名称无效！");
      return;
    }

    const isDuplicate = entries.some(e => e.data.name === registryName || (e.type === 'biome' && e.data.biomeId === registryName));
    if (isDuplicate) {
      setUi("status", `错误：注册名 '${registryName}' 已存在！`);
      return;
    }

    const entry = createEntry(type, { 
      name: registryName, 
      langEn: enName, 
      langZh: zhName,
      biomeId: registryName 
    });
    
    setEntries(produce((list) => void list.push(entry)));
    setSelectedId(entry.id);
    setCreateDialogOpen(false);
    setUi("status", `成功创建${TYPE_OPTIONS.find(o => o.id === type)?.label}: ${enName}`);
  };

  const removeBody = (id: string) => {
    setEntries(
      produce((list) => {
        const idx = list.findIndex((e) => e.id === id);
        if (idx !== -1) list.splice(idx, 1);
      })
    );
    if (selectedId() === id) {
      const remaining = entries.filter((e) => e.id !== id);
      setSelectedId(remaining.length > 0 ? remaining[0].id : "__global__");
    }
  };

  const updateBodyType = (type: CelestialType) => {
    const idx = selectedIdx();
    if (idx === -1) return;
    const oldEntry = entries[idx];
    const newEntry = createEntry(type, { name: oldEntry.data.name });
    setEntries(
      produce((list) => {
        list.splice(idx, 1, newEntry);
      })
    );
    setSelectedId(newEntry.id);
  };

  const updateData = <K extends keyof BodyData>(key: K, value: BodyData[K]) => {
    if (key === "name" && typeof value === "string" && /[^\x00-\xff]/.test(value)) {
      setUi("status", "警告：注册名不能包含中文！");
    }
    const idx = selectedIdx();
    if (idx !== -1) setEntries(idx, "data", key, value);
  };

  const jsonText = createMemo(() => {
    const id = selectedId();
    if (id === "__global__") {
      return JSON.stringify({ 
        pack: { 
          pack_format: 3, 
          description: globalData.packDescription || "StarMaker Celestial Pack" 
        } 
      }, null, 2);
    }
    const entry = selectedEntry();
    if (entry) {
      return JSON.stringify(buildPreview(entry.type, entry.data), null, 2);
    }

    return "";
  });

  const pickArchive = async () => {
    const dir = await open({
      directory: true,
      multiple: false,
      title: "选择 resourcepacks 文件夹",
    });

    if (dir && typeof dir === "string") {
      const normalizedPath = dir.replace(/[/\\]+$/, "");
      const folderName = normalizedPath.split(/[/\\]/).pop();

      if (folderName !== "resourcepacks") {
        setUi("status", "错误：请选择名为 'resourcepacks' 的文件夹！");
        return;
      }

      setArchive("path", dir);
      setArchive("status", `已连接到: ${dir}`);
      await refreshScan(dir);
    }
  };

  const refreshScan = async (dir?: string) => {
    const scanPath = dir ?? archive.path;
    if (!scanPath) return;
    setUi("status", "正在扫描...");
    try {
      const files = await invoke<Array<{ relative_path: string; content: string }>>("scan_zip", {
        zipPath: `${scanPath}\\astralis_celestialpack.zip`,
      });

      const rawEntries = parseScannedEntries(files);
      const { updatedEntries, extraLangEntries } = applyLangFiles(files, rawEntries); 
      const packDesc = extractPackDescription(files);

      if (updatedEntries.length > 0) {
        setEntries(updatedEntries);
        setGlobalData("extraLangEntries", extraLangEntries);
        setGlobalData("packDescription", packDesc);
        setSelectedId(updatedEntries[0].id);
        setUi("status", `已读取 ${updatedEntries.length} 个天体及本地化数据`);
      } else {
        setEntries([]);
        setGlobalData("extraLangEntries", extraLangEntries);
        setGlobalData("packDescription", packDesc);
        setSelectedId("__global__"); 
        setUi("status", "resourcepacks 中暂无天体，已打开全局设置");
      }
    } catch (error) {
      setUi("status", `扫描失败: ${error}`);
    }
  };

  const addStar = () => {
    const idx = selectedIdx();
    if (idx !== -1)
      setEntries(idx, "data", "stars", (prev) => [
        ...prev,
        { name: "", starSize: "1", starType: "2", starColor: "6" },
      ]);
  };

  const removeStar = (i: number) => {
    const idx = selectedIdx();
    if (idx !== -1) setEntries(idx, "data", "stars", (prev) => prev.filter((_, j) => j !== i));
  };

  const updateStar = (i: number, field: keyof ExtraStar, value: string) => {
    const idx = selectedIdx();
    if (idx !== -1) setEntries(idx, "data", "stars", i, field, value);
  };

  const saveToArchive = async () => {
    if (!archive.path) {
      setUi("status", "警告：尚未选择 resourcepacks 文件夹");
      return;
    }
    setUi("status", "正在保存...");
    setUi("isSaving", true);
    try {
      const currentEntries = JSON.parse(JSON.stringify(entries));
      const zipEntries = buildExportEntries(currentEntries, globalData);
      const validTextures = buildValidTexturePaths(currentEntries);

      await invoke("save_zip", {
        zipPath: archive.path,
        entries: zipEntries,
        validTextures: validTextures 
      });
      setUi("status", "保存成功");
    } catch (error) {
      setUi("status", `保存失败: ${error}`);
    } finally {
      setUi("isSaving", false);
    }
  };

  createEffect(() => {
    const currentEntries = JSON.parse(JSON.stringify(entries));
    const path = archive.path;

    if (path) {
      const timer = setTimeout(async () => {
        setUi("isSaving", true);
        try {
          const zipEntries = buildExportEntries(currentEntries, globalData);
          const validTextures = buildValidTexturePaths(currentEntries);
          await invoke("save_zip", {
            zipPath: path,
            entries: zipEntries,
            validTextures: validTextures
          });
          console.log("已自动保存");
          setUi("isSaving", false);
        } catch (error) {
          setUi("status", `自动保存失败: ${error}`);
          setUi("isSaving", false);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  });

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column", bgcolor: "#f3f4f6" }} onContextMenu={(e) => e.preventDefault()}>
      <AppBar position="static" color="inherit" elevation={1} sx={{ zIndex: 10, bgcolor: '#ffffff' }}>
        <Toolbar variant="dense" sx={{ gap: 1.5, py: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: "#1976d2", mr: 2 }}>
            StarMakerTool
          </Typography>

          <Button variant="outlined" size="small" startIcon={<FolderOpenIcon />} onClick={pickArchive}>
            {archive.path ? "更换 resourcepacks" : "选择 resourcepacks"}
          </Button>

          <Show when={archive.path}>
            <Button size="small" startIcon={<RefreshIcon />} color="inherit" onClick={() => refreshScan()}>刷新</Button>
            <Chip size="small" label={archive.path} />
          </Show>

          <Box sx={{ flexGrow: 1 }} />

          <Show when={ui.isSaving}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontStyle: 'italic', mr: 2 }}>
              正在保存修改...
            </Typography>
          </Show>

          <Button
            startIcon={<SaveIcon />}
            variant="contained"
            color="primary"
            onClick={saveToArchive}
            disabled={!archive.path} 
            sx={{ boxShadow: 'none', '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.2)' } }}
          >
            保存
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} disableGutters sx={{ flexGrow: 1, overflow: "hidden", display: 'flex', p: 2, gap: 2 }}>

        <Paper elevation={0} sx={{ width: '25%', display: "flex", flexDirection: "column", borderRadius: 2, border: '1px solid #e5e7eb' }}>
          <Box sx={{ p: 2, display: "flex", justifyContent: "space-between", alignItems: "center", bgcolor: '#f9fafb', borderBottom: '1px solid #e5e7eb', borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", color: 'text.secondary' }}>天体列表</Typography>
            <IconButton 
              size="small" 
              color="primary" 
              disabled={!archive.path} 
              // ---------------------
              onClick={() => setCreateDialogOpen(true)} 
              sx={{
                bgcolor: archive.path ? 'primary.light' : '#f5f5f5', 
                color: archive.path ? 'primary.main' : '#bdbdbd', 
                '&:hover': { bgcolor: archive.path ? 'primary.main' : '#f5f5f5', color: '#fff' } 
              }}
            >
              <AddIcon fontSize="small" />
            </IconButton>
            <Menu anchorEl={anchorEl()} open={Boolean(anchorEl())} onClose={() => setAnchorEl(null)}>
              <For each={TYPE_OPTIONS}>
                {(opt) => (
                  <MenuItem onClick={() => { 
                    setPendingType(opt.id as CelestialType);
                    setCreateDialogOpen(true);
                    setAnchorEl(null);
                  }}>
                    {opt.label}
                  </MenuItem>
                )}
              </For>
            </Menu>
          </Box>
          <List sx={{ flexGrow: 1, overflowY: "auto", p: 0 }}>
            <ListItem disablePadding divider>
              <ListItemButton
                selected={selectedId() === "__global__"}
                onClick={() => setSelectedId("__global__")}
                sx={{ '&.Mui-selected': { bgcolor: 'primary.50' } }}
              >
                <SettingsIcon sx={{ mr: 2, color: 'text.secondary' }} />
                <ListItemText 
                  primary="全局选项" 
                  secondary="Lang 与资源包图标" 
                  primaryTypographyProps={{ fontWeight: selectedId() === "__global__" ? 'bold' : 'normal' }} 
                />
              </ListItemButton>
            </ListItem>
            
            <Show when={entries.length === 0}>
              <Box sx={{ p: 4, textAlign: 'center', color: 'text.disabled', fontSize: '14px' }}>
                <Show when={!archive.path} fallback="资源包内暂无天体，点击 + 号新建">
                  请先点击上方按钮<br/>选择 resourcepacks 文件夹
                </Show>
              </Box>
            </Show>

            <For each={entries}>
              {(entry) => (
                <ListItem
                  disablePadding
                  divider
                  secondaryAction={
                    <IconButton edge="end" size="small" onClick={() => removeBody(entry.id)}>
                      <DeleteIcon fontSize="small" sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }} />
                    </IconButton>
                  }
                >
                  <ListItemButton
                    selected={selectedId() === entry.id}
                    onClick={() => setSelectedId(entry.id)}
                    sx={{ '&.Mui-selected': { bgcolor: 'primary.50' } }}
                  >
                    <ListItemText
                      primary={entry.data.name || "(未命名)"}
                      secondary={TYPE_OPTIONS.find(o => o.id === entry.type)?.label || entry.type}
                      primaryTypographyProps={{ fontWeight: selectedId() === entry.id ? 'bold' : 'normal' }}
                    />
                  </ListItemButton>
                </ListItem>
              )}
            </For>
          </List>
        </Paper>

        <Paper elevation={0} sx={{ width: '45%', display: "flex", flexDirection: "column", borderRadius: 2, border: '1px solid #e5e7eb', overflow: "hidden" }}>
          <Switch fallback={
            <Box sx={{ m: 'auto', color: "text.disabled", textAlign: 'center' }}>
              <ImageIcon sx={{ fontSize: 60, mb: 2, opacity: 0.2, display: 'block', mx: 'auto' }} />
              请先打开 resourcepacks 文件夹，再在左侧选择或新建天体
            </Box>
          }>
            <Match when={selectedId() === "__global__"}>
              <GlobalEditor
                data={globalData}
                update={(k, v) => setGlobalData(k, v)}
                archivePath={archive.path}
                setUi={(k, v) => setUi(k, v)}
                imageRefreshToken={imageRefreshToken()}
                onRefreshImage={() => setImageRefreshToken(t => t + 1)}
              />
            </Match>

            <Match when={selectedId() !== "__global__" && selectedEntry()}>
              <Box sx={{ p: 2, borderBottom: '1px solid #e5e7eb', bgcolor: '#fff', display: 'flex', gap: 2, alignItems: 'center' }}>
                <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>{selectedEntry()!.data.name || "未命名天体"}</Typography>
                <Box sx={{ width: 150 }}>
                  <SelectField
                    label="天体类型"
                    value={selectedEntry()!.type}
                    options={TYPE_OPTIONS.map(o => ({ label: o.label, value: o.id }))}
                    onChange={(v) => updateBodyType(v as CelestialType)}
                  />
                </Box>
              </Box>
              <Box sx={{ p: 3, flexGrow: 1, overflowY: "auto", bgcolor: '#fafafa' }}>
                <BodyEditor
                  data={selectedEntry()!.data}
                  entryType={selectedEntry()!.type}
                  update={updateData}
                  addStar={addStar}
                  removeStar={removeStar}
                  updateStar={updateStar}
                  onUploadTexture={() => handleUploadTexture(selectedEntry()!)}
                  archivePath={archive.path}
                  imageRefreshToken={imageRefreshToken()}
                />
              </Box>
            </Match>
          </Switch>
        </Paper>

        <Paper elevation={0} sx={{ width: '30%', borderRadius: 2, border: '1px solid #e5e7eb', bgcolor: "#1e1e1e", display: 'flex', flexDirection: 'column', overflow: "hidden" }}>
          <Box sx={{ p: 1.5, borderBottom: '1px solid #333', bgcolor: '#252526', display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" sx={{ color: "#a3b3cc", fontWeight: 'bold' }}>
              {selectedId() === "__global__" ? "pack.mcmeta 预览" : "JSON 预览"}
            </Typography>
            <Show when={selectedId() === "__global__"}>
              <Chip label="LANG 文件不在此显示" size="small" sx={{ height: 18, fontSize: '10px', color: '#666' }} />
            </Show>
          </Box>
          <Box sx={{ p: 2, flexGrow: 1, overflowY: "auto" }}>
            <pre style={{ margin: 0, color: "#9cdcfe", "font-family": '"JetBrains Mono", Consolas, monospace', "font-size": "13px", "line-height": "1.5" }}>
              {jsonText()}
            </pre>
          </Box>
        </Paper>

      </Container>

      <CreateBodyDialog 
        open={createDialogOpen()} 
        onClose={() => setCreateDialogOpen(false)} 
        onConfirm={addBody}
      />

      <Show when={ui.status}>
        <Box sx={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", zIndex: 9999, minWidth: "300px" }}>
          <Alert
            severity={ui.status.includes("失败") || ui.status.includes("警告") || ui.status.includes("错误") ? "error" : "success"}
            variant="filled"
            onClose={() => setUi("status", "")}
            sx={{ width: "100%", boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
          >
            {ui.status}
          </Alert>
        </Box>
      </Show>
    </Box>
  );
}

function EditorSection(props: { title: string; children: JSX.Element }) {
  return (
    <Box sx={{ mb: 4 }}>
      <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 'bold', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 4, height: 14, bgcolor: 'primary.main', borderRadius: 1 }} />
        {props.title}
      </Typography>
      {props.children}
    </Box>
  );
}

function FormStack(props: { children: JSX.Element }) {
  return <Stack spacing={2}>{props.children}</Stack>;
}

function FormRow(props: { children: JSX.Element }) {
  return <Stack direction="row" spacing={2}>{props.children}</Stack>;
}

function Cell(props: { children: JSX.Element; flex?: number }) {
  return <Box sx={{ flex: props.flex ?? 1 }}>{props.children}</Box>;
}

function TextCell(props: { label: string; value: string; onInput: (value: string) => void }) {
  return <Field label={props.label} value={props.value} onInput={props.onInput} />;
}

function SelectCell(props: {
  label: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  return <SelectField label={props.label} value={props.value} options={props.options} onChange={props.onChange} />;
}

function ToggleCell(props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <Toggle label={props.label} checked={props.checked} onChange={props.onChange} />;
}

function ColorCell(props: { label: string; r: string; g: string; b: string; onRGBChange: (r: string, g: string, b: string) => void }) {
  return <ColorPickerField label={props.label} r={props.r} g={props.g} b={props.b} onRGBChange={props.onRGBChange} />;
}

function StarRow(props: {
  star: ExtraStar;
  index: number;
  updateStar: (i: number, field: keyof ExtraStar, value: string) => void;
  removeStar: (i: number) => void;
}) {
  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', p: 1.5, bgcolor: '#f9fafb', border: '1px solid #f3f4f6', borderRadius: 1 }}>
      <Cell flex={2}><MuiTextField size="small" fullWidth label="名称" value={props.star.name} onChange={(e) => props.updateStar(props.index, "name", e.target.value)} /></Cell>
      <Cell><MuiTextField size="small" fullWidth label="大小" value={props.star.starSize} onChange={(e) => props.updateStar(props.index, "starSize", e.target.value)} /></Cell>
      <Cell><MuiTextField size="small" fullWidth label="类型" value={props.star.starType} onChange={(e) => props.updateStar(props.index, "starType", e.target.value)} /></Cell>
      <Cell><MuiTextField size="small" fullWidth label="颜色" value={props.star.starColor} onChange={(e) => props.updateStar(props.index, "starColor", e.target.value)} /></Cell>
      <IconButton onClick={() => props.removeStar(props.index)} color="error" size="small"><DeleteIcon fontSize="small" /></IconButton>
    </Box>
  );
}

function LangEditorList(props: { 
  entries: ExtraLangEntry[]; 
  onChange: (newList: ExtraLangEntry[]) => void 
}) {
  const addRow = () => {
    props.onChange([...props.entries, { key: "", en: "", zh: "" }]);
  };

  const updateRow = (index: number, field: keyof ExtraLangEntry, value: string) => {
    const newList = [...props.entries];
    newList[index] = { ...newList[index], [field]: value };
    props.onChange(newList);
  };

  const removeRow = (index: number) => {
    props.onChange(props.entries.filter((_, i) => i !== index));
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, mb: 1, px: 1 }}>
        <Typography sx={{ flex: 1, fontWeight: 'bold', fontSize: 12 }}>键名 (Key)</Typography>
        <Typography sx={{ flex: 1, fontWeight: 'bold', fontSize: 12 }}>英文 (EN)</Typography>
        <Typography sx={{ flex: 1, fontWeight: 'bold', fontSize: 12 }}>中文 (ZH)</Typography>
        <Box sx={{ width: 40 }} />
      </Box>
      <Stack spacing={1}>
        <Index each={props.entries}>
          {(item, i) => (
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <MuiTextField 
                size="small" 
                sx={{ flex: 1 }} 
                value={item().key} 
                onChange={(_, v) => updateRow(i, 'key', v)} 
                placeholder="itemGroup.tab" 
              />
              <MuiTextField 
                size="small" 
                sx={{ flex: 1 }} 
                value={item().en} 
                onChange={(_, v) => updateRow(i, 'en', v)} 
                placeholder="My Tab" 
              />
              <MuiTextField 
                size="small" 
                sx={{ flex: 1 }} 
                value={item().zh} 
                onChange={(_, v) => updateRow(i, 'zh', v)} 
                placeholder="我的标签页" 
              />
              <IconButton size="small" color="error" onClick={() => removeRow(i)}>
                <DeleteIcon fontSize="inherit" />
              </IconButton>
            </Box>
          )}
        </Index>
        <Button startIcon={<AddIcon />} onClick={addRow} variant="text" size="small">
          添加本地化条目
        </Button>
      </Stack>
    </Box>
  );
}

function GlobalEditor(props: {
  data: any;
  update: (key: "extraLangEntries" | "packDescription", value: any) => void; 
  archivePath: string | null; 
  setUi: (key: "status" | "isSaving", value: any) => void;
  imageRefreshToken: number;
  onRefreshImage: () => void;
}) {
  const [imgUrl, setImgUrl] = createSignal<string | null>(null);

  createEffect(() => {
    props.imageRefreshToken;
    if (!props.archivePath) return;
    invoke<number[]>("read_zip_file", { zipPath: props.archivePath, filePath: "pack.png" })
      .then(bytes => {
        const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        setImgUrl(prev => { if (prev) URL.revokeObjectURL(prev); return url; });
      })
      .catch(() => setImgUrl(null));
  });

  const uploadPackIcon = async () => {
    if (!props.archivePath) { props.setUi("status", "请先选择 resourcepacks 文件夹！"); return; }
    const file = await open({ multiple: false, filters: [{ name: "Image", extensions: ["png"] }] });
    if (file && typeof file === "string") {
      if (!file.toLowerCase().endsWith(".png")) {
        props.setUi("status", "错误：资源包图标必须是 .png 格式！");
        return;
      }

      try {
        await invoke("import_pack_icon", { zipPath: props.archivePath, sourcePath: file });
        props.setUi("status", "资源包图标 (pack.png) 导入成功！");
        props.onRefreshImage();
      } catch (e) { props.setUi("status", `导入失败: ${e}`); }
    }
  };

  return (
    <Box sx={{ p: 3, flexGrow: 1, overflowY: "auto", bgcolor: '#fafafa' }}>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold' }}>全局选项</Typography>

      <EditorSection title="基本信息">
        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#fff' }}>
          <MuiTextField
            fullWidth
            label="资源包描述 (显示在游戏资源包列表中)"
            value={props.data.packDescription}
            onChange={(_, v) => props.update("packDescription", v)}
          />
        </Paper>
      </EditorSection>

      <EditorSection title="资源包图标">
        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#fff', display: 'flex', alignItems: 'center', gap: 3 }}>
          <Box sx={{ width: 80, height: 80, flexShrink: 0, bgcolor: 'rgba(0,0,0,0.03)', borderRadius: 1, border: '1px dashed #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Show when={imgUrl()} fallback={<ImageIcon sx={{ color: 'text.disabled', fontSize: 32 }} />}>
              <img src={imgUrl()!} alt="pack icon" style={{ width: '100%', height: '100%', "object-fit": "contain", "image-rendering": "pixelated" }} />
            </Show>
          </Box>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              游戏在资源包列表中显示的方形封面图片。
            </Typography>
            <Button variant="outlined" startIcon={<ImageIcon />} onClick={uploadPackIcon}>
              导入 pack.png
            </Button>
          </Box>
        </Paper>
      </EditorSection>

      <EditorSection title="全局本地化 (Lang)">
        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#fff' }}>
          <LangEditorList 
            entries={props.data.extraLangEntries} 
            onChange={(newList) => props.update("extraLangEntries", newList)} 
          />
        </Paper>
      </EditorSection>
    </Box>
  );
}

function BodyEditor(props: {
  data: BodyData;
  entryType: CelestialType;
  update: <K extends keyof BodyData>(key: K, value: BodyData[K]) => void;
  addStar: () => void;
  removeStar: (i: number) => void;
  updateStar: (i: number, field: keyof ExtraStar, value: string) => void;
  onUploadTexture: () => void;
  archivePath: string | null;
  imageRefreshToken: number;
}) {
  const d = () => props.data;
  const u = props.update;
  const t = () => props.entryType;

  const isSystem = () => t() === "system";
  const isPlanetLike = () => t() === "planet" || t() === "moon";
  const isAsteroid = () => t() === "asteroid";
  const isBiome = () => t() === "biome";

  const [imgUrl, setImgUrl] = createSignal<string | null>(null);

  createEffect(() => {
    props.imageRefreshToken;
    const path = props.archivePath;
    const type = t();
    const data = d();

    if (!path || type === "biome") {
      setImgUrl(null);
      return;
    }

    let sysName = "sol";
    if (type === "moon" || type === "asteroid") sysName = "moons";
    else if (type === "planet") sysName = data.parentSystem || "sol";
    else if (type === "system") sysName = data.name || "sol";

    const filePath = `assets/starsources/textures/gui/celestialbodies/${sysName}/${data.name}.png`;

    invoke<number[]>("read_zip_file", { zipPath: path, filePath })
      .then(bytes => {
        const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        setImgUrl(prev => { if (prev) URL.revokeObjectURL(prev); return url; });
      })
      .catch(() => {
        setImgUrl(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
      });
  });

  return (
    <Box>
      <EditorSection title="命名与基本信息">
        <FormStack>
          <FormRow>
            <Cell>
              <TextCell
                label="英文名称"
                value={d().langEn}
                onInput={(v) => u("langEn", v)}
              />
            </Cell>
            <Cell><TextCell label="中文名称" value={d().langZh} onInput={(v) => u("langZh", v)} /></Cell>
          </FormRow>

          <FormRow>
            <Cell>
              <TextCell
                label={isBiome() ? "群系注册名 (可手动修改)" : "注册名称 (可手动修改)"}
                value={isBiome() ? d().biomeId : d().name}
                onInput={(v) => (isBiome() ? u("biomeId", v) : u("name", v))}
              />
            </Cell>
            <Show when={isPlanetLike() || isAsteroid()}>
              <Cell>
                <TextCell
                  label={isAsteroid() ? "母行星" : t() === "moon" ? "母行星" : "母恒星系"}
                  value={isAsteroid() ? d().parentPlanet : d().parentSystem}
                  onInput={(v) => (isAsteroid() ? u("parentPlanet", v) : u("parentSystem", v))}
                />
              </Cell>
            </Show>
          </FormRow>

          <Show when={!isBiome()}>
            <Box sx={{ mt: 1, p: 2, bgcolor: '#f0f9ff', border: '1px dashed #bae6fd', borderRadius: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ width: 64, height: 64, flexShrink: 0, bgcolor: 'rgba(255,255,255,0.5)', borderRadius: 1, border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <Show when={imgUrl()} fallback={<ImageIcon sx={{ color: '#bae6fd', fontSize: 32 }} />}>
                  <img src={imgUrl()!} alt="texture" style={{ width: '100%', height: '100%', "object-fit": "contain", "image-rendering": "pixelated" }} />
                </Show>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button variant="outlined" size="small" startIcon={<ImageIcon />} onClick={props.onUploadTexture} sx={{ bgcolor: '#fff', width: 'fit-content' }}>
                  导入此星球贴图
                </Button>
              </Box>

            </Box>
          </Show>

        </FormStack>
      </EditorSection>

      <Show when={isSystem()}>
        <EditorSection title="星系参数">
          <FormStack>
            <FormRow>
              <Cell>
                <SelectCell
                  label="所属星系团 (Galaxy)"
                  value={d().galaxy}
                  options={[{ label: "Milky Way", value: "milky_way" }, { label: "Andromeda", value: "andromeda" }]}
                  onChange={(v) => u("galaxy", v as BodyData["galaxy"])}
                />
              </Cell>
              <Cell><TextCell label="坐标 X" value={d().posX} onInput={(v) => u("posX", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="坐标 Y" value={d().posY} onInput={(v) => u("posY", v)} /></Cell>
              <Cell><TextCell label="宜居带最大值" value={d().habitableZoneMax} onInput={(v) => u("habitableZoneMax", v)} /></Cell>
              <Cell><TextCell label="宜居带最小值" value={d().habitableZoneMin} onInput={(v) => u("habitableZoneMin", v)} /></Cell>
            </FormRow>
          </FormStack>
        </EditorSection>

        <EditorSection title="恒星管理">
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#fff' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="body2" color="text.secondary">配置当前星系的伴星（最多 5 颗）</Typography>
              <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={props.addStar} disabled={d().stars.length >= 5}>添加恒星</Button>
            </Box>

            <Show when={d().stars.length === 0}>
              <Box sx={{ textAlign: 'center', p: 2, color: 'text.disabled', border: '1px dashed #e0e0e0', borderRadius: 1 }}>暂无恒星</Box>
            </Show>

            <Stack spacing={1.5}>
              <For each={d().stars}>
                {(star, i) => (
                  <StarRow star={star} index={i()} updateStar={props.updateStar} removeStar={props.removeStar} />
                )}
              </For>
            </Stack>
          </Paper>
        </EditorSection>
      </Show>

      <Show when={isPlanetLike()}>
        <EditorSection title="公转参数">
          <FormStack>
            <FormRow>
              <Cell><TextCell label="轨道相位" value={d().orbitPhase} onInput={(v) => u("orbitPhase", v)} /></Cell>
              <Cell><TextCell label="轨道尺寸" value={d().orbitSize} onInput={(v) => u("orbitSize", v)} /></Cell>
              <Cell><TextCell label="距离中心" value={d().distanceFromCenter} onInput={(v) => u("distanceFromCenter", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="公转时间" value={d().relativeTime} onInput={(v) => u("relativeTime", v)} /></Cell>
              <Cell><TextCell label="偏心率 X" value={d().eccentricityX} onInput={(v) => u("eccentricityX", v)} /></Cell>
              <Cell><TextCell label="偏心率 Y" value={d().eccentricityY} onInput={(v) => u("eccentricityY", v)} /></Cell>
            </FormRow>
          </FormStack>
        </EditorSection>

        <EditorSection title="环境参数">
          <FormStack>
            <FormRow>
              <Cell><TextCell label="重力" value={d().gravity} onInput={(v) => u("gravity", v)} /></Cell>
              <Cell><TextCell label="大气压强" value={d().atmospherePressure} onInput={(v) => u("atmospherePressure", v)} /></Cell>
              <Cell><TextCell label="风力" value={d().wind} onInput={(v) => u("wind", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="最低温" value={d().tempMin} onInput={(v) => u("tempMin", v)} /></Cell>
              <Cell><TextCell label="最高温" value={d().tempMax} onInput={(v) => u("tempMax", v)} /></Cell>
              <Cell><TextCell label="白天长度" value={d().dayLength} onInput={(v) => u("dayLength", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><ToggleCell label="可呼吸大气" checked={d().breathable} onChange={(c) => u("breathable", c)} /></Cell>
              <Cell><ToggleCell label="太阳辐射伤害" checked={d().solarRadiation} onChange={(c) => u("solarRadiation", c)} /></Cell>
              <Cell><ToggleCell label="腐蚀性大气" checked={d().corrosiveAtmo} onChange={(c) => u("corrosiveAtmo", c)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="恒星亮度" value={d().sunBrightness} onInput={(v) => u("sunBrightness", v)} /></Cell>
              <Cell><TextCell label="星星亮度" value={d().starBrightness} onInput={(v) => u("starBrightness", v)} /></Cell>
            </FormRow>
            <ColorCell label="天空颜色 (Sky Color)" r={d().skyR} g={d().skyG} b={d().skyB} onRGBChange={(r, g, b) => { u("skyR", r); u("skyG", g); u("skyB", b); }} />
            <ColorCell label="雾颜色 (Fog Color)" r={d().fogR} g={d().fogG} b={d().fogB} onRGBChange={(r, g, b) => { u("fogR", r); u("fogG", g); u("fogB", b); }} />
            <ColorCell label="云颜色 (Cloud Color)" r={d().cloudR} g={d().cloudG} b={d().cloudB} onRGBChange={(r, g, b) => { u("cloudR", r); u("cloudG", g); u("cloudB", b); }} />
            <FormRow>
              <Cell><TextCell label="云透明度" value={d().cloudA} onInput={(v) => u("cloudA", v)} /></Cell>
              <Cell><TextCell label="登陆器类型" value={d().landerType} onInput={(v) => u("landerType", v)} /></Cell>
            </FormRow>
          </FormStack>
        </EditorSection>

        <EditorSection title="世界参数">
          <FormStack>
            <FormRow>
              <Cell><TextCell label="阶数 (Tier)" value={d().tier} onInput={(v) => u("tier", v)} /></Cell>
              <Cell><TextCell label="平地比例" value={d().crateProb} onInput={(v) => u("crateProb", v)} /></Cell>
              <Cell><TextCell label="地图大小" value={d().mapSize} onInput={(v) => u("mapSize", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="石头方块" value={d().stoneBlock} onInput={(v) => u("stoneBlock", v)} /></Cell>
              <Cell><TextCell label="海洋方块" value={d().waterBlock} onInput={(v) => u("waterBlock", v)} /></Cell>
              <Cell><TextCell label="海洋高度" value={d().waterY} onInput={(v) => u("waterY", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="陨石频率" value={d().meteorFrequency} onInput={(v) => u("meteorFrequency", v)} /></Cell>
              <Cell><TextCell label="摔落伤害倍率" value={d().fallDamageModifier} onInput={(v) => u("fallDamageModifier", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><ToggleCell label="生成洞穴" checked={d().genCave} onChange={(c) => u("genCave", c)} /></Cell>
              <Cell><ToggleCell label="生成峡谷" checked={d().genRavine} onChange={(c) => u("genRavine", c)} /></Cell>
              <Cell><ToggleCell label="降水" checked={d().precipitation} onChange={(c) => u("precipitation", c)} /></Cell>
              <Cell><ToggleCell label="不可登陆" checked={d().unreachable} onChange={(c) => u("unreachable", c)} /></Cell>
            </FormRow>
          </FormStack>
        </EditorSection>

        <EditorSection title="生物群系引用">
          <MultiTagField 
            label="生物群系 ID 列表" 
            value={d().biomeId} 
            onChange={(v) => u("biomeId", v)}
            placeholder="输入群系 ID 后按回车"
          />
        </EditorSection>
      </Show>

      <Show when={isAsteroid()}>
        <EditorSection title="小行星带参数">
          <FormStack>
            <FormRow>
              <Cell><TextCell label="轨道相位" value={d().orbitPhase} onInput={(v) => u("orbitPhase", v)} /></Cell>
              <Cell><TextCell label="轨道尺寸" value={d().orbitSize} onInput={(v) => u("orbitSize", v)} /></Cell>
              <Cell><TextCell label="距离中心" value={d().distanceFromCenter} onInput={(v) => u("distanceFromCenter", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="公转时间" value={d().relativeTime} onInput={(v) => u("relativeTime", v)} /></Cell>
              <Cell><TextCell label="最低温" value={d().tempMin} onInput={(v) => u("tempMin", v)} /></Cell>
              <Cell><TextCell label="最高温" value={d().tempMax} onInput={(v) => u("tempMax", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="阶数 (Tier)" value={d().tier} onInput={(v) => u("tier", v)} /></Cell>
              <Cell><TextCell label="太阳亮度" value={d().sunBrightness} onInput={(v) => u("sunBrightness", v)} /></Cell>
              <Cell><TextCell label="星星亮度" value={d().starBrightness} onInput={(v) => u("starBrightness", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><ToggleCell label="太阳辐射" checked={d().solarRadiation} onChange={(c) => u("solarRadiation", c)} /></Cell>
              <Cell><ToggleCell label="不可登陆" checked={d().unreachable} onChange={(c) => u("unreachable", c)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell>
                <MultiTagField 
                  label="石块类型" 
                  value={d().stoneBlock} 
                  onChange={(v) => u("stoneBlock", v)}
                />
              </Cell>
              <Cell>
                <MultiTagField 
                  label="矿物方块" 
                  value={d().oreBlock} 
                  onChange={(v) => u("oreBlock", v)}
                />
              </Cell>
            </FormRow>
          </FormStack>
        </EditorSection>
      </Show>

      <Show when={isBiome()}>
        <EditorSection title="生物群系参数">
          <FormStack>
            <FormRow>
              <Cell><TextCell label="持久性 (persistance)" value={d().persistance} onInput={(v) => u("persistance", v)} /></Cell>
              <Cell><TextCell label="八度 (octaves)" value={d().octaves} onInput={(v) => u("octaves", v)} /></Cell>
              <Cell><TextCell label="平均高度 (height)" value={d().height} onInput={(v) => u("height", v)} /></Cell>
              <Cell><TextCell label="替换度 (intquility)" value={d().intquility} onInput={(v) => u("intquility", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="群系大小 (biomeSize)" value={d().biomeSize} onInput={(v) => u("biomeSize", v)} /></Cell>
              <Cell><TextCell label="表层方块" value={d().surfaceBlock} onInput={(v) => u("surfaceBlock", v)} /></Cell>
              <Cell><TextCell label="次表层方块" value={d().subsurfaceBlock} onInput={(v) => u("subsurfaceBlock", v)} /></Cell>
            </FormRow>
            <ColorCell label="水颜色" r={d().waterR} g={d().waterG} b={d().waterB} onRGBChange={(r, g, b) => { u("waterR", r); u("waterG", g); u("waterB", b); }} />
            <ColorCell label="树叶颜色" r={d().foliageR} g={d().foliageG} b={d().foliageB} onRGBChange={(r, g, b) => { u("foliageR", r); u("foliageG", g); u("foliageB", b); }} />
            <ColorCell label="草颜色" r={d().grassR} g={d().grassG} b={d().grassB} onRGBChange={(r, g, b) => { u("grassR", r); u("grassG", g); u("grassB", b); }} />
            <FormRow>
              <Cell><TextCell label="草方块" value={d().grassBlock} onInput={(v) => u("grassBlock", v)} /></Cell>
              <Cell><TextCell label="地面方块" value={d().groundBlock} onInput={(v) => u("groundBlock", v)} /></Cell>
              <Cell><TextCell label="草数量" value={d().grassCount} onInput={(v) => u("grassCount", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><ToggleCell label="允许水上生草" checked={d().onWater} onChange={(c) => u("onWater", c)} /></Cell>
              <Cell><TextCell label="湖泊液体方块" value={d().liquidBlock} onInput={(v) => u("liquidBlock", v)} /></Cell>
              <Cell><TextCell label="湖泊数量" value={d().quantity} onInput={(v) => u("quantity", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell><TextCell label="矿脉方块数" value={d().blockCount} onInput={(v) => u("blockCount", v)} /></Cell>
              <Cell><TextCell label="最低 Y" value={d().minY} onInput={(v) => u("minY", v)} /></Cell>
              <Cell><TextCell label="最高 Y" value={d().maxY} onInput={(v) => u("maxY", v)} /></Cell>
              <Cell><TextCell label="每区块数量" value={d().amountPerChunk} onInput={(v) => u("amountPerChunk", v)} /></Cell>
            </FormRow>
            <FormRow>
              <Cell>
                <MultiTagField 
                  label="矿物方块列表" 
                  value={d().oreBlock} 
                  onChange={(v) => u("oreBlock", v)}
                />
              </Cell>
              <Cell><TextCell label="替换方块" value={d().replacedBlock} onInput={(v) => u("replacedBlock", v)} /></Cell>
            </FormRow>
          </FormStack>
        </EditorSection>
      </Show>
    </Box>
  );
}

export default App;