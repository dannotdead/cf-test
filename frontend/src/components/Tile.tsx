import { Box, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

export function Tile({
  kicker,
  title,
  action,
  children,
  accent = "#0f6e62",
  area,
}: {
  kicker: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  accent?: string;
  area?: string;
}) {
  return (
    <Paper
      component="section"
      elevation={0}
      sx={{
        gridArea: area,
        p: { xs: 2, md: 2.5 },
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        minWidth: 0,
        borderLeft: `4px solid ${accent}`,
        boxShadow: "0 16px 40px rgba(70, 48, 24, 0.05)",
      }}
    >
      <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="overline"
            sx={{ display: "block", letterSpacing: "0.16em", color: accent, fontWeight: 800, lineHeight: 1.4 }}
          >
            {kicker}
          </Typography>
          <Typography variant="h6" sx={{ fontSize: { xs: "1.02rem", md: "1.12rem" } }}>
            {title}
          </Typography>
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}
