import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { Alert, Box, Checkbox, IconButton, Skeleton, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { useState } from "react";

import { formatDay, shiftDays } from "../dates";
import { streakEnding } from "../format";
import { useAppStore } from "../store";
import { Tile } from "./Tile";

export function HabitsTile() {
  const habits = useAppStore((state) => state.habits);
  const selectedDate = useAppStore((state) => state.selectedDate);
  const loading = useAppStore((state) => state.loading.habits);
  const error = useAppStore((state) => state.errors.habits);
  const addHabit = useAppStore((state) => state.addHabit);
  const removeHabit = useAppStore((state) => state.removeHabit);
  const toggleHabit = useAppStore((state) => state.toggleHabit);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const [title, setTitle] = useState("");
  const days = Array.from({ length: 14 }, (_, index) => shiftDays(selectedDate, index - 13));

  async function submit() {
    const clean = title.trim();
    if (!clean) return;
    try {
      await addHabit(clean);
      setTitle("");
    } catch {
      // ошибка уже в store
    }
  }

  return (
    <Tile area="habits" kicker="Привычки" title={`На ${formatDay(selectedDate)}`} accent="#d85a30">
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 1.5 }}>
        <TextField
          size="small"
          fullWidth
          label="Новая привычка"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void submit();
          }}
          slotProps={{ htmlInput: { maxLength: 80 } }}
        />
        <IconButton aria-label="Добавить привычку" color="secondary" onClick={() => void submit()} sx={{ alignSelf: "center" }}>
          <AddIcon />
        </IconButton>
      </Stack>
      {error ? (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      ) : null}
      {loading && habits.length === 0 ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={52} />
          <Skeleton variant="rounded" height={52} />
        </Stack>
      ) : null}
      {!loading && habits.length === 0 ? (
        <Box sx={{ py: 1 }}>
          <Typography fontWeight={800}>Пока нет привычек</Typography>
          <Typography color="text.secondary">
            Добавьте первую. Галочка сохранится именно на выбранный день и останется после перезагрузки.
          </Typography>
        </Box>
      ) : null}
      <Stack spacing={1.25}>
        {habits.map((habit) => {
          const done = habit.completions.includes(selectedDate);
          const streak = streakEnding(habit.completions, selectedDate);
          return (
            <Box key={habit.id} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, p: 1 }}>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <Checkbox
                  checked={done}
                  color="secondary"
                  slotProps={{ input: { "aria-label": `Отметить «${habit.title}» за выбранный день` } }}
                  onChange={(event) => void toggleHabit(habit.id, selectedDate, event.target.checked)}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography fontWeight={800} noWrap>
                    {habit.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {streak > 0 ? `Серия к выбранному дню: ${streak}` : "В выбранный день ещё не отмечено"}
                  </Typography>
                </Box>
                <IconButton aria-label={`Удалить привычку ${habit.title}`} onClick={() => void removeHabit(habit.id)}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Stack>
              <Stack direction="row" spacing={0.4} sx={{ pl: 1, pb: 0.5, flexWrap: "wrap" }}>
                {days.map((day) => {
                  const marked = habit.completions.includes(day);
                  return (
                    <Tooltip key={day} title={`${day.split("-").reverse().join(".")}: ${marked ? "сделано" : "нет отметки"}`}>
                      <Box
                        component="button"
                        type="button"
                        aria-label={day}
                        onClick={() => void setSelectedDate(day)}
                        sx={{
                          width: 14,
                          height: 14,
                          p: 0,
                          borderRadius: 0.5,
                          border: "1px solid",
                          borderColor: day === selectedDate ? "text.primary" : "divider",
                          bgcolor: marked ? "secondary.main" : "transparent",
                          cursor: "pointer",
                        }}
                      />
                    </Tooltip>
                  );
                })}
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </Tile>
  );
}
