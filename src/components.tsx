import {
  TextField as MuiTextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  Box,
  Typography,
  InputAdornment,
  Paper,
  Stack,
  ToggleButtonGroup,
  ToggleButton,
  Button,
  Chip
} from "@suid/material";
import { createEffect, createSignal, For, Show } from "solid-js";
import { CelestialType, TYPE_OPTIONS } from "./types";

export function Field(props: { label: string; value: string; onInput: (value: string) => void }) {
  return (
    <MuiTextField
      fullWidth
      label={props.label}
      variant="outlined"
      size="small"
      value={props.value}
      onChange={(e) => props.onInput(e.target.value)}
    />
  );
}

export function SelectField(props: {
  label: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <FormControl fullWidth size="small">
      <InputLabel>{props.label}</InputLabel>
      <Select
        value={props.value}
        label={props.label}
        onChange={(e) => props.onChange(e.target.value as string)}
      >
        <For each={props.options}>
          {(opt) => <MenuItem value={opt.value}>{opt.label}</MenuItem>}
        </For>
      </Select>
    </FormControl>
  );
}

export function Toggle(props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Box sx={{
      border: '1px solid rgba(0, 0, 0, 0.23)',
      borderRadius: 1,
      px: 2,
      py: 0.5,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '100%'
    }}>
      <Typography variant="body2" color="text.secondary">{props.label}</Typography>
      <Switch
        size="small"
        color="primary"
        checked={props.checked}
        onChange={(_, checked) => props.onChange(checked)}
      />
    </Box>
  );
}

export function ColorPickerField(props: {
  label: string;
  r: string; g: string; b: string;
  onRGBChange: (r: string, g: string, b: string) => void
}) {
  const toHex = (n: string) => {
    const hex = Math.max(0, Math.min(255, parseInt(n) || 0)).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  const currentColor = () => `#${toHex(props.r)}${toHex(props.g)}${toHex(props.b)}`;

  const handleInput = (e: any) => {
    const hex = e.target.value;
    const r = parseInt(hex.slice(1, 3), 16).toString();
    const g = parseInt(hex.slice(3, 5), 16).toString();
    const b = parseInt(hex.slice(5, 7), 16).toString();
    props.onRGBChange(r, g, b);
  };

  return (
    <Box sx={{ position: 'relative', mt: 1 }}>
      <Typography variant="caption" sx={{ position: 'absolute', top: -9, left: 10, bgcolor: 'background.paper', px: 0.5, color: 'text.secondary', zIndex: 1 }}>
        {props.label}
      </Typography>
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        border: '1px solid rgba(0, 0, 0, 0.23)',
        borderRadius: 1,
        p: 1,
        gap: 1,
        '&:hover': { borderColor: 'text.primary' }
      }}>
        <input
          type="color"
          value={currentColor()}
          onInput={handleInput}
          style={{
            width: '32px',
            height: '32px',
            padding: '0',
            border: 'none',
            'border-radius': '4px',
            cursor: 'pointer',
            background: 'transparent'
          }}
        />
        <MuiTextField size="small" variant="standard" disabled value={props.r} InputProps={{ startAdornment: <InputAdornment position="start">R</InputAdornment> }} />
        <MuiTextField size="small" variant="standard" disabled value={props.g} InputProps={{ startAdornment: <InputAdornment position="start">G</InputAdornment> }} />
        <MuiTextField size="small" variant="standard" disabled value={props.b} InputProps={{ startAdornment: <InputAdornment position="start">B</InputAdornment> }} />
      </Box>
    </Box>
  );
}

export function CreateBodyDialog(props: {
  open: boolean;
  onClose: () => void;
  onConfirm: (type: CelestialType, en: string, zh: string) => void;
}) {
  const [en, setEn] = createSignal("");
  const [zh, setZh] = createSignal("");
  const [type, setType] = createSignal<CelestialType>("planet");

  createEffect(() => {
    if (props.open) {
      setEn("");
      setZh("");
      setType("planet");
    }
  });

  const registryName = () => en().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");

  return (
    <Show when={props.open}>
      <Box sx={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        bgcolor: 'rgba(0,0,0,0.7)',
        zIndex: 10000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(4px)'
      }}>
        <Paper elevation={24} sx={{ p: 4, width: "450px", borderRadius: 3, bgcolor: '#fff' }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, textAlign: 'center' }}>创建新天体</Typography>

          <Stack spacing={3}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', mb: 1, display: 'block' }}>选择类型</Typography>
              <ToggleButtonGroup
                fullWidth
                value={type()}
                exclusive
                onChange={(_, v) => v && setType(v)}
                color="primary"
                size="small"
              >
                <For each={TYPE_OPTIONS}>
                  {(opt) => (
                    <ToggleButton value={opt.id} sx={{ py: 1 }}>
                      {opt.label}
                    </ToggleButton>
                  )}
                </For>
              </ToggleButtonGroup>
            </Box>

            <MuiTextField
              fullWidth
              label="英文名称 (例如: Jupiter)"
              value={en()}
              onChange={(_, v) => setEn(v)}
              autoFocus
              placeholder="必填..."
            />

            <MuiTextField
              fullWidth
              label="中文名称 (例如: 木星)"
              value={zh()}
              onChange={(_, v) => setZh(v)}
              placeholder="可选"
            />

            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Typography variant="body2" sx={{ color: '#64748b', mb: 0.5 }}>
                预览注册 ID:
              </Typography>
              <Typography variant="subtitle2" sx={{ color: en() ? '#0f172a' : '#cbd5e1', fontWeight: 'bold', fontFamily: 'monospace' }}>
                {registryName() || "等待输入..."}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, pt: 1 }}>
              <Button fullWidth variant="outlined" onClick={props.onClose} sx={{ borderRadius: 2 }}>
                取消
              </Button>
              <Button
                fullWidth
                variant="contained"
                disabled={!en()}
                onClick={() => props.onConfirm(type(), en(), zh())}
                sx={{ borderRadius: 2, boxShadow: 'none' }}
              >
                确认创建
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </Show>
  );
}

export function MultiTagField(props: {
  label: string;
  value: string;
  onChange: (newValue: string) => void;
  placeholder?: string;
}) {
  const [inputValue, setInputValue] = createSignal("");

  const tags = () => props.value.split(",").map(s => s.trim()).filter(Boolean);

  const addTag = () => {
    const val = inputValue().trim();
    if (val) {
      if (!tags().includes(val)) {
        const newValue = tags().concat(val).join(",");
        props.onChange(newValue);
      }
      setInputValue("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    const newValue = tags().filter(t => t !== tagToRemove).join(",");
    props.onChange(newValue);
  };

  return (
    <Box sx={{ mb: 2 }}>
      <MuiTextField
        fullWidth
        label={props.label}
        placeholder={props.placeholder || "输入后按回车添加"}
        value={inputValue()}
        onChange={(_, v) => setInputValue(v)} 
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addTag();
          }
        }}
        helperText={`已添加 ${tags().length} 个项目`}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
        <For each={tags()}>
          {(tag) => (
            <Chip
              label={tag}
              onDelete={() => removeTag(tag)}
              size="small"
              color="primary"
              variant="outlined"
            />
          )}
        </For>
      </Box>
    </Box>
  );
}