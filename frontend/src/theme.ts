import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: { main: "#0f6e62", contrastText: "#f6f1e7" },
    secondary: { main: "#d85a30", contrastText: "#fffaf4" },
    background: { default: "#efe6d6", paper: "#f7f1e6" },
    text: { primary: "#1c1915", secondary: "#5e564c" },
    divider: "#e0d4c2",
    error: { main: "#9d3b32" },
    success: { main: "#0f6e62" },
    warning: { main: "#a15c12" },
    info: { main: "#2d5f73" },
  },
  typography: {
    fontFamily: '"Manrope", "Segoe UI", sans-serif',
    h1: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 700, letterSpacing: "-0.04em" },
    h2: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 600, letterSpacing: "-0.03em" },
    h3: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 600, letterSpacing: "-0.03em" },
    h4: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 500 },
    h5: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 500 },
    h6: { fontFamily: '"Unbounded", "Manrope", sans-serif', fontWeight: 500 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  shape: { borderRadius: 18 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          backgroundColor: "#efe6d6",
          backgroundImage:
            "radial-gradient(1000px 420px at -10% -10%, rgba(216, 90, 48, 0.14), transparent 55%), radial-gradient(900px 380px at 110% 0%, rgba(15, 110, 98, 0.16), transparent 50%)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 16 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 700 },
      },
    },
  },
});
