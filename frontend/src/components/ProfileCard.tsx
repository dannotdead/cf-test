import { Box, Button, Chip, Stack, Typography } from "@mui/material";

import { ZODIAC_MARK } from "../format";
import { useAppStore } from "../store";
import { Tile } from "./Tile";

export function ProfileCard() {
  const profile = useAppStore((state) => state.profile);
  const setProfileOpen = useAppStore((state) => state.setProfileOpen);
  if (!profile) return null;
  const mark = ZODIAC_MARK[profile.zodiac_id] ?? "✧";

  return (
    <Tile
      area="profile"
      kicker="Профиль"
      title={profile.name || "Гость"}
      accent="#0f6e62"
      action={
        <Button size="small" variant="text" onClick={() => setProfileOpen(true)}>
          Изменить
        </Button>
      }
    >
      <Stack spacing={1.25}>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
          <Typography sx={{ fontFamily: '"Segoe UI Symbol", "Segoe UI", sans-serif', fontSize: 42, lineHeight: 1, color: "primary.main" }}>
            {mark}
          </Typography>
          <Box>
            <Typography variant="h5">{profile.zodiac}</Typography>
            <Typography color="text.secondary">{profile.age_label}</Typography>
          </Box>
        </Box>
        <Typography variant="body2" color="text.secondary">
          {`Дата рождения ${profile.birth_date.split("-").reverse().join(".")}${
            profile.is_birthday_today ? ". Сегодня день рождения." : "."
          }`}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
          {profile.interests.map((interest) => (
            <Chip key={interest} size="small" label={interest} />
          ))}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Смена интересов сразу пересчитывает порядок новостей. Привычки и отметки дней при этом не сбрасываются.
        </Typography>
      </Stack>
    </Tile>
  );
}
