import { Box, IconButton, Stack, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useEffect, useState } from "react";

import { formatLong, monthCells, monthLabel, parseISODate, toISODate, todayISO } from "../dates";
import { useAppStore } from "../store";
import { Tile } from "./Tile";

export function CalendarTile() {
  const selectedDate = useAppStore((state) => state.selectedDate);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const habits = useAppStore((state) => state.habits);
  const birthDate = useAppStore((state) => state.profile?.birth_date ?? "");
  const picked = parseISODate(selectedDate);
  const [cursor, setCursor] = useState(() => new Date(picked.getFullYear(), picked.getMonth(), 1));

  useEffect(() => {
    const next = parseISODate(selectedDate);
    setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
  }, [selectedDate]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const today = todayISO();
  const cells = monthCells(year, month);

  return (
    <Tile
      area="calendar"
      kicker="Календарь"
      title={formatLong(selectedDate)}
      accent="#1c1915"
      action={
        <Stack direction="row" spacing={0.5}>
          <IconButton aria-label="Предыдущий месяц" size="small" onClick={() => setCursor(new Date(year, month - 1, 1))}>
            <ChevronLeftIcon />
          </IconButton>
          <IconButton aria-label="Следующий месяц" size="small" onClick={() => setCursor(new Date(year, month + 1, 1))}>
            <ChevronRightIcon />
          </IconButton>
        </Stack>
      }
    >
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {monthLabel(year, month)}
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, mb: 0.75 }}>
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label) => (
          <Typography key={label} variant="caption" align="center" color="text.secondary" sx={{ fontWeight: 800 }}>
            {label}
          </Typography>
        ))}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5 }}>
        {cells.map((date) => {
          const iso = toISODate(date);
          const inMonth = date.getMonth() === month;
          const selected = iso === selectedDate;
          const isToday = iso === today;
          const done = habits.filter((habit) => habit.completions.includes(iso)).length;
          const ratio = habits.length === 0 ? null : done / habits.length;
          const birthday = Boolean(birthDate) && birthDate.slice(5) === iso.slice(5);
          return (
            <Box
              key={iso}
              component="button"
              type="button"
              onClick={() => void setSelectedDate(iso)}
              aria-label={iso}
              aria-pressed={selected}
              sx={{
                border: "1px solid",
                borderColor: isToday ? "secondary.main" : "transparent",
                borderRadius: 1.5,
                minHeight: 46,
                bgcolor: selected ? "primary.main" : "transparent",
                color: selected ? "primary.contrastText" : inMonth ? "text.primary" : "text.disabled",
                cursor: "pointer",
                font: "inherit",
                fontWeight: 700,
              }}
            >
              {date.getDate()}
              {birthday ? " *" : ""}
              {ratio === null ? null : (
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    mx: "auto",
                    mt: 0.25,
                    bgcolor: ratio === 0 ? "transparent" : selected ? "#f6f1e7" : "secondary.main",
                    border: "1px solid",
                    borderColor: selected ? "#f6f1e7" : ratio === 0 ? "divider" : "secondary.main",
                    opacity: ratio === 0 ? 0.7 : 0.45 + ratio * 0.55,
                  }}
                />
              )}
            </Box>
          );
        })}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.25 }}>
        Точка — доля закрытых привычек за день. Звёздочка — день рождения. Отметки ниже относятся только к выбранной дате: {selectedDate.split("-").reverse().join(".")}.
      </Typography>
    </Tile>
  );
}
