import { Box, Button, Stack, Typography } from "@mui/material";
import ArrowBackOutlined from "@mui/icons-material/ArrowBackOutlined";
import { useNavigate, useParams } from "react-router-dom";
import { api, type EnvioEntero } from "../api";
import { Cargando, ChipEnvio, Fallo, Panel, useDatos, Vista } from "../componentes/comunes";
import { fechaHora } from "../formato";
import { useT } from "../i18n";

export function Envio() {
  const { t, idioma } = useT();
  const { id } = useParams();
  const ir = useNavigate();
  const { datos: e, error, recargar } = useDatos(() => api.get<EnvioEntero>(`admin/envios/${id}`), [id]);
  // Atrás conserva la búsqueda; si se ha entrado por un enlace, va a la lista.
  const volver = () => (window.history.state?.idx > 0 ? ir(-1) : ir("/"));
  return (
    <Stack spacing={2}>
      <Box>
        <Button variant="outlined" color="secondary" startIcon={<ArrowBackOutlined />} onClick={volver} sx={{ minHeight: 40 }}>
          {t("envios.volver")}
        </Button>
      </Box>
      {error ? (
        <Fallo texto={error} reintentar={() => void recargar()} />
      ) : !e ? (
        <Cargando />
      ) : (
        <Panel titulo={e.asunto} accion={<ChipEnvio estado={e.estado} />}>
          <Box component="dl" sx={{ m: 0, mb: 2, display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 2, rowGap: 0.75 }}>
            {(
              [
                ["envios.cuando", fechaHora(e.creado, idioma)],
                ["envios.app", e.app],
                ["envios.para", e.para],
                ["envios.adjuntos", e.adjuntos],
                ["envios.motivo", e.motivo],
              ] as const
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Box key={k} sx={{ display: "contents" }}>
                  <Typography component="dt" variant="body2" color="text.secondary">
                    {t(k)}
                  </Typography>
                  <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: "anywhere" }}>
                    {v}
                  </Typography>
                </Box>
              ))}
          </Box>
          <Vista titulo={t("envios.correo")} html={e.html} />
        </Panel>
      )}
    </Stack>
  );
}
