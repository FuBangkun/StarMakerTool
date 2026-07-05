import {
  TextField as MuiTextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  Box,
  Typography,
  InputAdornment
} from "@suid/material";
import { For } from "solid-js";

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