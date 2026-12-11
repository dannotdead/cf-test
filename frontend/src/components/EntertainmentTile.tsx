import CasinoIcon from "@mui/icons-material/Casino";
import StyleIcon from "@mui/icons-material/Style";
import { Alert, Box, Button, Skeleton, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";

import { formatDay } from "../dates";
import { useAppStore } from "../store";
import { Tile } from "./Tile";

export function EntertainmentTile() {
  const entertainment = useAppStore((state) => state.entertainment);
  const selectedDate = useAppStore((state) => state.selectedDate);
  const loading = useAppStore((state) => state.loading.entertainment);
  const error = useAppStore((state) => state.errors.entertainment);
  const pendingDraw = useAppStore((state) => state.pendingDraw);
  const drawTarot = useAppStore((state) => state.drawTarot);
  const rollDice = useAppStore((state) => state.rollDice);
  const [face, setFace] = useState<number | null>(null);

  useEffect(() => {
    if (pendingDraw !== "dice") return;
    const timer = window.setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 80);
    return () => window.clearInterval(timer);
  }, [pendingDraw]);

  const shownFace = pendingDraw === "dice" ? face : (entertainment?.dice?.value ?? null);

  return (
    <Tile area="fun" kicker="Развлечения" title={`На ${formatDay(selectedDate)}`} accent="#6d4b7a">
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading && !entertainment ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={72} />
          <Skeleton variant="rounded" height={120} />
        </Stack>
      ) : null}
      {entertainment ? (
        <Stack spacing={1.5}>
          <Alert severity="info" icon={false}>
            {entertainment.disclaimer}
          </Alert>
          {entertainment.birthday ? <Alert severity="success">В выбранный день — день рождения.</Alert> : null}
          <Box>
            <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: "0.12em" }}>
              {entertainment.affirmation.label}
            </Typography>
            <Typography>{entertainment.affirmation.text}</Typography>
          </Box>
          <Box>
            <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: "0.12em" }}>
              {entertainment.horoscope.label} · {entertainment.horoscope.sign}
            </Typography>
            <Typography>{entertainment.horoscope.text}</Typography>
          </Box>
          <Stack spacing={1.25} sx={{ minWidth: 0 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "72px minmax(0, 1fr)",
                columnGap: 1.5,
                alignItems: "start",
              }}
            >
              <Box
                sx={{
                  width: 72,
                  height: 96,
                  borderRadius: 2,
                  px: 0.75,
                  color: entertainment.tarot ? "#f6f1e7" : "#f3e7f6",
                  background: entertainment.tarot
                    ? "linear-gradient(165deg, #24584f 0%, #17352f 100%)"
                    : "repeating-linear-gradient(135deg, #6d4b7a 0 8px, #5c3f68 8px 16px)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  overflow: "hidden",
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 800, lineHeight: 1.25, color: "inherit" }}>
                  {entertainment.tarot ? entertainment.tarot.name : pendingDraw === "tarot" ? "..." : "Рубашка"}
                </Typography>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="overline" sx={{ display: "block", fontWeight: 800, letterSpacing: "0.08em", lineHeight: 1.4 }}>
                  {entertainment.tarot ? `Старший аркан · розыгрыш ${entertainment.tarot.draws}` : "Карта Таро"}
                </Typography>
                {entertainment.tarot ? (
                  <Typography fontWeight={800} sx={{ lineHeight: 1.3 }}>
                    {entertainment.tarot.name}
                  </Typography>
                ) : null}
                <Typography variant="body2" sx={{ mt: 0.5, mb: 1 }}>
                  {entertainment.tarot
                    ? entertainment.tarot.meaning
                    : pendingDraw === "tarot"
                      ? "Перемешиваем колоду..."
                      : "Карта скрыта, пока вы её не вытянете."}
                </Typography>
                <Button
                  size="small"
                  variant="contained"
                  color="secondary"
                  startIcon={<StyleIcon />}
                  disabled={pendingDraw !== null}
                  onClick={() => void drawTarot(Boolean(entertainment.tarot))}
                  sx={{ alignSelf: "flex-start" }}
                >
                  {entertainment.tarot ? "Вытянуть другую" : "Вытянуть карту"}
                </Button>
              </Box>
            </Box>
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
              <Box
                aria-live="polite"
                sx={{
                  width: 72,
                  height: 72,
                  flexShrink: 0,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "#fffaf4",
                  display: "grid",
                  placeItems: "center",
                  fontFamily: "Unbounded, sans-serif",
                  fontSize: 36,
                  animation: pendingDraw === "dice" ? "shake 0.16s linear infinite" : "none",
                  "@keyframes shake": {
                    "0%": { transform: "rotate(-8deg)" },
                    "50%": { transform: "rotate(8deg)" },
                    "100%": { transform: "rotate(-8deg)" },
                  },
                }}
              >
                {shownFace ?? "·"}
              </Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2">
                  {entertainment.dice ? entertainment.dice.note : "Кубик молчит, пока вы его не бросите."}
                </Typography>
                {entertainment.dice ? (
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75 }}>
                    Бросков за этот день: {entertainment.dice.rolls}
                  </Typography>
                ) : null}
                <Button
                  size="small"
                  variant="outlined"
                  color="secondary"
                  startIcon={<CasinoIcon />}
                  disabled={pendingDraw !== null}
                  onClick={() => void rollDice(Boolean(entertainment.dice))}
                >
                  {entertainment.dice ? "Бросить ещё" : "Бросить кубик"}
                </Button>
              </Box>
            </Stack>
          </Stack>
          <Typography variant="caption" color="text.secondary">
            {entertainment.draw_rules}
          </Typography>
        </Stack>
      ) : null}
    </Tile>
  );
}
