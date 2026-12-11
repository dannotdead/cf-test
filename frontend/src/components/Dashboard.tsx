import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Snackbar, Stack, Typography } from "@mui/material";

import { formatLong, todayISO } from "../dates";
import { useAppStore } from "../store";
import { AdaptationDrawer } from "./AdaptationDrawer";
import { CalendarTile } from "./CalendarTile";
import { EntertainmentTile } from "./EntertainmentTile";
import { HabitsTile } from "./HabitsTile";
import { NewsTile } from "./NewsTile";
import { ProfileCard } from "./ProfileCard";
import { ProfileForm } from "./ProfileForm";

export function Dashboard() {
  const profile = useAppStore((state) => state.profile);
  const meta = useAppStore((state) => state.meta);
  const selectedDate = useAppStore((state) => state.selectedDate);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const news = useAppStore((state) => state.news);
  const profileOpen = useAppStore((state) => state.profileOpen);
  const setProfileOpen = useAppStore((state) => state.setProfileOpen);
  const setAdaptationOpen = useAppStore((state) => state.setAdaptationOpen);
  const saveProfile = useAppStore((state) => state.saveProfile);
  const busy = useAppStore((state) => state.loading.profile);
  const serverError = useAppStore((state) => state.errors.profile);
  const toast = useAppStore((state) => state.toast);
  const setToast = useAppStore((state) => state.setToast);
  const today = todayISO();
  const drifted =
    (news?.ranking.active_feedback_count ?? 0) > 0 || (news?.ranking.interests.some((row) => row.delta !== 0) ?? false);

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 1.5, md: 3 }, py: { xs: 2, md: 3 } }}>
      <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={2} sx={{ mb: 2.5 }}>
        <Box>
          <Typography variant="overline" sx={{ letterSpacing: "0.2em", color: "secondary.main", fontWeight: 800 }}>
            Личный день
          </Typography>
          <Typography variant="h3" sx={{ fontSize: { xs: "2.1rem", md: "3rem" }, lineHeight: 1 }}>
            Сутки
          </Typography>
          <Typography color="text.secondary">{formatLong(selectedDate)}</Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
          {selectedDate !== today ? (
            <Button variant="outlined" onClick={() => void setSelectedDate(today)}>
              Сегодня
            </Button>
          ) : null}
          <Button variant={drifted ? "contained" : "outlined"} onClick={() => setAdaptationOpen(true)}>
            {drifted ? "Адаптация включена" : "Адаптация"}
          </Button>
          <Button variant="text" onClick={() => setProfileOpen(true)}>
            Профиль
          </Button>
        </Stack>
      </Stack>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          alignItems: "start",
          gridTemplateColumns: { xs: "1fr", lg: "300px minmax(0, 1fr) minmax(320px, 1.15fr)" },
          gridTemplateAreas: {
            xs: `"profile" "calendar" "habits" "fun" "news"`,
            lg: `
              "profile calendar news"
              "profile habits news"
              "profile fun news"
            `,
          },
        }}
      >
        <ProfileCard />
        <CalendarTile />
        <NewsTile />
        <HabitsTile />
        <EntertainmentTile />
      </Box>
      <AdaptationDrawer />
      <Dialog open={profileOpen} onClose={() => setProfileOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Профиль</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Новые интересы получают стартовый вес 1.00. Старые отметки продолжают влиять только на те интересы, которые остались в профиле.
          </Alert>
          {profile ? (
            <ProfileForm
              key={profile.updated_at}
              initial={profile}
              presets={meta?.presets ?? []}
              submitLabel="Сохранить и пересчитать"
              busy={busy}
              serverError={serverError}
              onSubmit={saveProfile}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        message={toast ?? ""}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Box>
  );
}
