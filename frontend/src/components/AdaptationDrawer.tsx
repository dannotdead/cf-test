import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { signed } from "../format";
import { useAppStore } from "../store";

export function AdaptationDrawer() {
  const open = useAppStore((state) => state.adaptationOpen);
  const setOpen = useAppStore((state) => state.setAdaptationOpen);
  const adaptation = useAppStore((state) => state.adaptation);
  const loading = useAppStore((state) => state.loading.adaptation);
  const error = useAppStore((state) => state.errors.adaptation);
  const resetAdaptation = useAppStore((state) => state.resetAdaptation);
  const [confirm, setConfirm] = useState(false);
  const config = adaptation?.config;

  return (
    <Drawer anchor="right" open={open} onClose={() => setOpen(false)} PaperProps={{ sx: { width: { xs: "100%", sm: 440 }, p: 2.5 } }}>
      <Typography variant="overline" sx={{ letterSpacing: "0.16em", color: "secondary.main", fontWeight: 800 }}>
        Адаптация
      </Typography>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Что двигает ленту
      </Typography>
      {loading ? <LinearProgress sx={{ mb: 2 }} /> : null}
      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {adaptation && config ? (
        <Stack spacing={2}>
          <Typography variant="body2">{adaptation.summary}</Typography>
          <Alert severity="info">{adaptation.reset_hint}</Alert>
          <Box>
            <Typography fontWeight={800} sx={{ mb: 0.75 }}>Стартовые правила</Typography>
            <Typography variant="body2" color="text.secondary">
              Вес интереса начинается с {config.interest_weight_initial.toFixed(2)} и живёт в диапазоне {config.interest_weight_min.toFixed(2)}–{config.interest_weight_max.toFixed(2)}.
              Отметка «интересно» добавляет {config.interest_bump_up.toFixed(2)} к каждому интересу, который нашёлся в тексте на момент отметки, и {config.source_bump_up.toFixed(2)} к источнику.
              «Не интересно» снимает {config.interest_bump_down.toFixed(2)} и {config.source_bump_down.toFixed(2)}.
              Вес источника начинается с {config.source_weight_initial.toFixed(2)}, диапазон {config.source_weight_min.toFixed(2)}–{config.source_weight_max.toFixed(2)}.
              Сама карточка получает {signed(config.article_bonus_up)} или {signed(-config.article_bonus_down)}.
              Совпадение интереса даёт вес × {config.match_unit.toFixed(2)}, каждое дополнительное слово до {config.max_extra_keywords} добавляет {config.extra_keyword.toFixed(2)} × вес.
              Если интерес не совпал, карточка получает {config.no_match_score.toFixed(2)} вместо тематического балла.
              Свежесть: {config.recency.map((bucket) => `до ${bucket.within_hours} ч → ${signed(bucket.bonus)}`).join("; ")}.
              Повторное нажатие той же отметки снимает её, и веса пересчитываются заново.
            </Typography>
          </Box>
          <Box>
            <Typography fontWeight={800} sx={{ mb: 1 }}>Веса интересов</Typography>
            <Stack spacing={1}>
              {adaptation.interests.map((row) => (
                <Box key={row.interest}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2">{row.interest}</Typography>
                    <Typography variant="body2" fontWeight={800}>
                      {row.weight.toFixed(2)} ({signed(row.delta)})
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (row.weight / config.interest_weight_max) * 100)}
                    sx={{ height: 8, borderRadius: 99, mt: 0.5 }}
                  />
                </Box>
              ))}
            </Stack>
          </Box>
          {adaptation.sources.length > 0 ? (
            <Box>
              <Typography fontWeight={800} sx={{ mb: 0.75 }}>Веса источников</Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                {adaptation.sources.map((row) => (
                  <Chip key={row.source} label={`${row.source} ${row.weight.toFixed(2)} (${signed(row.delta)})`} />
                ))}
              </Stack>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">Веса источников пока равны стартовым 1.00.</Typography>
          )}
          <Box>
            <Typography fontWeight={800} sx={{ mb: 0.75 }}>Активные отметки: {adaptation.active_feedback_count}</Typography>
            <Stack spacing={0.75}>
              {adaptation.active_feedback.map((item) => (
                <Typography key={item.url} variant="body2">
                  {item.verdict === "interesting" ? "Интересно" : "Не интересно"} · {item.title}
                  {item.matched_interests.length ? ` · совпало: ${item.matched_interests.join(", ")}` : " · без совпадения с интересами"}
                </Typography>
              ))}
              {adaptation.active_feedback_count === 0 ? (
                <Typography variant="body2" color="text.secondary">Отметок нет, лента идёт от интересов и свежести.</Typography>
              ) : null}
            </Stack>
          </Box>
          <Divider />
          <Box>
            <Typography fontWeight={800} sx={{ mb: 0.75 }}>Журнал сигналов</Typography>
            <Stack spacing={1.25}>
              {adaptation.log.map((event) => (
                <Box key={event.id}>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(event.created_at).toLocaleString("ru-RU")} · {event.kind}
                  </Typography>
                  <Typography variant="body2">{event.message}</Typography>
                </Box>
              ))}
              {adaptation.log.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Журнал пуст.</Typography>
              ) : null}
            </Stack>
          </Box>
          <Button variant="contained" color="secondary" onClick={() => setConfirm(true)}>
            Сбросить адаптацию
          </Button>
        </Stack>
      ) : null}
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Сбросить веса и отметки?</DialogTitle>
        <DialogContent>
          <Typography>
            Профиль, список интересов и привычки останутся. Отметки «интересно» и «не интересно» перестанут влиять на порядок, веса вернутся к стартовым.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Оставить</Button>
          <Button
            color="secondary"
            variant="contained"
            onClick={() => {
              setConfirm(false);
              void resetAdaptation();
            }}
          >
            Сбросить
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
}
