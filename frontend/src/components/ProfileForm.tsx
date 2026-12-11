import { Alert, Box, Button, Chip, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";

import { fullYears, isRealISODate, todayISO } from "../dates";
import type { Profile, ProfileInput } from "../types";

export function ProfileForm({
  initial,
  presets,
  submitLabel,
  busy,
  serverError,
  onSubmit,
}: {
  initial?: Profile | null;
  presets: string[];
  submitLabel: string;
  busy: boolean;
  serverError: string | null;
  onSubmit: (value: ProfileInput) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [birthDate, setBirthDate] = useState(initial?.birth_date ?? "");
  const [interests, setInterests] = useState<string[]>(initial?.interests ?? []);
  const [custom, setCustom] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const extras = interests.filter((interest) => !presets.includes(interest));
  const shown = localError || serverError;

  function toggle(interest: string) {
    setInterests((current) =>
      current.includes(interest) ? current.filter((item) => item !== interest) : current.length >= 8 ? current : [...current, interest],
    );
  }

  function addCustom() {
    const value = custom.trim().toLowerCase().replace(/\s+/g, " ");
    if (!/^[0-9a-zа-яё][0-9a-zа-яё -]{1,29}$/i.test(value)) {
      setLocalError("Свой интерес: от 2 до 30 букв, цифр, пробелов или дефис.");
      return;
    }
    if (interests.length >= 8) {
      setLocalError("Можно сохранить не больше 8 интересов.");
      return;
    }
    setInterests((current) => (current.some((item) => item.toLowerCase() === value) ? current : [...current, value]));
    setCustom("");
    setLocalError(null);
  }

  async function submit() {
    const today = todayISO();
    if (!isRealISODate(birthDate)) {
      setLocalError("Укажите существующую дату рождения.");
      return;
    }
    if (birthDate > today) {
      setLocalError("Дата рождения не может быть в будущем.");
      return;
    }
    if (fullYears(birthDate, today) > 120) {
      setLocalError("Проверьте дату рождения: возраст больше 120 лет.");
      return;
    }
    if (interests.length === 0) {
      setLocalError("Выберите хотя бы один интерес. По нему строится лента.");
      return;
    }
    setLocalError(null);
    try {
      await onSubmit({ name: name.trim(), birth_date: birthDate, interests });
    } catch {
      // Сообщение сервера уже лежит в serverError.
    }
  }

  return (
    <Stack spacing={2.25}>
      <TextField
        label="Как к вам обращаться"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Необязательно"
        fullWidth
        slotProps={{ htmlInput: { maxLength: 40 } }}
      />
      <TextField
        label="Дата рождения"
        type="date"
        value={birthDate}
        onChange={(event) => setBirthDate(event.target.value)}
        fullWidth
        helperText="Нужна для возраста и знака. Сервер проверяет её по календарю Москвы и не принимает будущую дату или возраст больше 120 лет."
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Интересы
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {presets.map((interest) => {
            const selected = interests.includes(interest);
            return (
              <Chip
                key={interest}
                label={interest}
                clickable
                color={selected ? "primary" : "default"}
                variant={selected ? "filled" : "outlined"}
                onClick={() => toggle(interest)}
              />
            );
          })}
          {extras.map((interest) => (
            <Chip key={interest} label={interest} color="secondary" onDelete={() => toggle(interest)} />
          ))}
        </Box>
      </Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField
          label="Свой интерес"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustom();
            }
          }}
          fullWidth
          placeholder="например, кофе"
        />
        <Button variant="outlined" onClick={addCustom} sx={{ flexShrink: 0 }}>
          Добавить
        </Button>
      </Stack>
      {shown ? <Alert severity="error">{shown}</Alert> : null}
      <Button variant="contained" size="large" onClick={() => void submit()} disabled={busy}>
        {busy ? "Сохраняем..." : submitLabel}
      </Button>
    </Stack>
  );
}
