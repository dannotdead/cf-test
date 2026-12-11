import { Box, Button, CircularProgress, Paper, Typography } from "@mui/material";
import { useEffect } from "react";

import { Dashboard } from "./components/Dashboard";
import { Onboarding } from "./components/Onboarding";
import { useAppStore } from "./store";

export function App() {
  const init = useAppStore((state) => state.init);
  const retry = useAppStore((state) => state.retry);
  const profileLoaded = useAppStore((state) => state.profileLoaded);
  const profile = useAppStore((state) => state.profile);
  const bootError = useAppStore((state) => state.bootError);

  useEffect(() => {
    void init();
  }, [init]);

  if (!profileLoaded) {
    return (
      <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", gap: 2 }}>
        <CircularProgress color="primary" />
        <Typography>Открываем сутки...</Typography>
      </Box>
    );
  }

  if (bootError) {
    return (
      <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", px: 2 }}>
        <Paper elevation={0} sx={{ p: 4, maxWidth: 480, border: "1px solid", borderColor: "divider" }}>
          <Typography variant="h5" sx={{ mb: 1 }}>
            Сервер не ответил
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {bootError}
          </Typography>
          <Button variant="contained" onClick={() => void retry()}>
            Повторить
          </Button>
        </Paper>
      </Box>
    );
  }

  if (!profile) return <Onboarding />;
  return <Dashboard />;
}
