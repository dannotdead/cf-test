import { Box, Paper, Typography } from "@mui/material";

import { useAppStore } from "../store";
import { ProfileForm } from "./ProfileForm";

export function Onboarding() {
  const meta = useAppStore((state) => state.meta);
  const saveProfile = useAppStore((state) => state.saveProfile);
  const busy = useAppStore((state) => state.loading.profile);
  const serverError = useAppStore((state) => state.errors.profile);

  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", px: 2, py: 4 }}>
      <Paper elevation={0} sx={{ width: "100%", maxWidth: 680, p: { xs: 2.5, md: 4 }, border: "1px solid", borderColor: "divider" }}>
        <Typography variant="overline" sx={{ letterSpacing: "0.18em", color: "secondary.main", fontWeight: 800 }}>
          Личный день
        </Typography>
        <Typography variant="h3" sx={{ mt: 0.5, mb: 1, fontSize: { xs: "2rem", md: "2.6rem" } }}>
          Сутки
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 560 }}>
          Одна страница для привычек, календаря, новостей и игровых ритуалов. Дата рождения считает возраст и знак.
          Интересы задают, какие реальные новости окажутся выше.
        </Typography>
        <ProfileForm
          presets={meta?.presets ?? []}
          submitLabel="Открыть сутки"
          busy={busy}
          serverError={serverError}
          onSubmit={saveProfile}
        />
      </Paper>
    </Box>
  );
}
