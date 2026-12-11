import RefreshIcon from "@mui/icons-material/Refresh";
import ThumbDownAltOutlinedIcon from "@mui/icons-material/ThumbDownAltOutlined";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  LinearProgress,
  Link,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { hostOf, publishedLabel, signed, usefulSummary } from "../format";
import { useAppStore } from "../store";
import type { NewsPayload } from "../types";
import { Tile } from "./Tile";

function alertSeverity(status: NewsPayload["status"]): "error" | "warning" | "info" | null {
  if (status === "unavailable") return "error";
  if (status === "stale_cache" || status === "partial") return "warning";
  if (status === "cached") return "info";
  return null;
}

export function NewsTile() {
  const news = useAppStore((state) => state.news);
  const loading = useAppStore((state) => state.loading.news);
  const error = useAppStore((state) => state.errors.news);
  const feedbackUrl = useAppStore((state) => state.feedbackUrl);
  const refreshNews = useAppStore((state) => state.refreshNews);
  const setFeedback = useAppStore((state) => state.setFeedback);
  const setAdaptationOpen = useAppStore((state) => state.setAdaptationOpen);
  const [openUrl, setOpenUrl] = useState<string | null>(null);
  const severity = news ? alertSeverity(news.status) : null;

  return (
    <Tile
      area="news"
      kicker="Новости"
      title="Подборка по интересам"
      accent="#0f6e62"
      action={
        <IconButton aria-label="Обновить ленту" onClick={() => void refreshNews()} disabled={loading}>
          <RefreshIcon />
        </IconButton>
      }
    >
      <Box
        sx={{
          position: { lg: "sticky" },
          top: 16,
          maxHeight: { lg: "calc(100vh - 32px)" },
          overflow: { lg: "auto" },
          pr: { lg: 0.5 },
        }}
      >
        {loading ? <LinearProgress sx={{ mb: 1.5 }} /> : null}
        {error ? (
          <Alert severity="error" sx={{ mb: 1.5 }} action={<Button onClick={() => void refreshNews()}>Повторить</Button>}>
            {error}
          </Alert>
        ) : null}
        {news && severity && news.message ? (
          <Alert severity={severity} sx={{ mb: 1.5 }}>
            {news.message}
          </Alert>
        ) : null}
        {news?.status === "live" ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            Свежая загрузка из RSS. Это реальные материалы со ссылками на источники, не сгенерированный текст.
          </Typography>
        ) : null}
        {loading && !news ? (
          <Stack spacing={1}>
            <Skeleton variant="rounded" height={28} />
            <Skeleton variant="rounded" height={120} />
            <Skeleton variant="rounded" height={120} />
          </Stack>
        ) : null}
        {news ? (
          <Stack spacing={1.25}>
            <Box sx={{ p: 1.25, borderRadius: 2, bgcolor: "rgba(15, 110, 98, 0.08)" }}>
              <Typography variant="body2">{news.ranking.summary}</Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1, flexWrap: "wrap" }}>
                {news.ranking.interests.map((row) => (
                  <Chip
                    key={row.interest}
                    size="small"
                    color={row.delta === 0 ? "default" : row.delta > 0 ? "primary" : "secondary"}
                    label={`${row.interest} ${row.weight.toFixed(2)} (${signed(row.delta)})`}
                  />
                ))}
              </Stack>
              <Button size="small" sx={{ mt: 0.5, px: 0 }} onClick={() => setAdaptationOpen(true)}>
                Как менялись веса
              </Button>
            </Box>
            {news.items.length === 0 ? (
              <Box sx={{ py: 2 }}>
                <Typography fontWeight={800}>В подборке нет материалов</Typography>
                <Typography color="text.secondary">
                  Если источник недоступен, пустое место остаётся пустым: выдуманные новости сюда не подставляются.
                </Typography>
              </Box>
            ) : null}
            {news.items.map((item, index) => (
              <Box key={item.url} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, p: 1.5 }}>
                <Stack direction="row" justifyContent="space-between" spacing={1}>
                  <Typography variant="caption" color="text.secondary">
                    {index + 1} · {item.source} · {hostOf(item.url)} · {publishedLabel(item.published_at)} · счёт {item.score.toFixed(2)}
                  </Typography>
                </Stack>
                <Link href={item.url} target="_blank" rel="noopener noreferrer" underline="hover" color="inherit" sx={{ display: "inline-block", mt: 0.5, fontFamily: "Unbounded, sans-serif", fontWeight: 500 }}>
                  {item.title}
                </Link>
                {usefulSummary(item.title, item.summary) ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                    {usefulSummary(item.title, item.summary)}
                  </Typography>
                ) : null}
                <Stack direction="row" spacing={0.5} useFlexGap sx={{ mt: 1, flexWrap: "wrap" }}>
                  {item.matched_interests.map((interest) => (
                    <Chip key={interest} size="small" variant="outlined" label={interest} />
                  ))}
                </Stack>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {item.reason}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                  <Button
                    size="small"
                    variant={item.verdict === "interesting" ? "contained" : "outlined"}
                    startIcon={<ThumbUpAltOutlinedIcon />}
                    disabled={feedbackUrl === item.url}
                    onClick={() => void setFeedback(item.url, "interesting")}
                  >
                    Интересно
                  </Button>
                  <Button
                    size="small"
                    variant={item.verdict === "not_interesting" ? "contained" : "outlined"}
                    color="secondary"
                    startIcon={<ThumbDownAltOutlinedIcon />}
                    disabled={feedbackUrl === item.url}
                    onClick={() => void setFeedback(item.url, "not_interesting")}
                  >
                    Не интересно
                  </Button>
                  <Button size="small" onClick={() => setOpenUrl(openUrl === item.url ? null : item.url)}>
                    {openUrl === item.url ? "Скрыть счёт" : "Почему здесь"}
                  </Button>
                </Stack>
                <Collapse in={openUrl === item.url}>
                  <Table size="small" sx={{ mt: 1 }}>
                    <TableBody>
                      {item.factors.map((factor) => (
                        <TableRow key={factor.label}>
                          <TableCell sx={{ pl: 0 }}>{factor.label}</TableCell>
                          <TableCell sx={{ color: factor.value < 0 ? "secondary.main" : "primary.main", fontWeight: 800 }}>
                            {signed(factor.value)}
                          </TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{factor.detail}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Collapse>
              </Box>
            ))}
          </Stack>
        ) : null}
      </Box>
    </Tile>
  );
}
