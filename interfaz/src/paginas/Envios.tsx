import { useEffect, useRef, useState } from "react";
import { Alert, Box, List, ListItem, ListItemButton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, useMediaQuery, type Theme } from "@mui/material";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, type Envio } from "../api";
import { Campos, Cargando, ChipEnvio, Elegir, Fallo, Panel, useDatos, Vacio } from "../componentes/comunes";
import { fechaHora } from "../formato";
import { useT } from "../i18n";
import { useSesion } from "../sesion";

export function Envios() {
  const { t, idioma } = useT();
  const { yo } = useSesion();
  const ir = useNavigate();
  const ancho = useMediaQuery((x: Theme) => x.breakpoints.up("md"));
  const [filtro, setFiltro] = useSearchParams();
  const q = filtro.get("q") ?? "";
  const app = filtro.get("app") ?? "";
  const [texto, setTexto] = useState(q);
  const [apps, setApps] = useState<string[]>([]);
  const { datos, error, recargar } = useDatos(() => api.get<Envio[]>("admin/envios?" + new URLSearchParams({ q, app })), [q, app]);

  const poner = (nuevo: { q?: string; app?: string }) =>
    setFiltro(Object.fromEntries(Object.entries({ q, app, ...nuevo }).filter(([, v]) => v)), { replace: true });
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const buscar = (v: string) => {
    setTexto(v);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => poner({ q: v }), 300);
  };
  useEffect(() => () => clearTimeout(espera.current), []);
  // Las apps del filtro son las que van saliendo.
  useEffect(() => {
    if (datos) setApps((a) => [...new Set([...a, ...datos.map((e) => e.app)])].sort());
  }, [datos]);

  return (
    <Stack spacing={2}>
      {!yo.resendActivo && <Alert severity="warning">{t("envios.sinResend")}</Alert>}
      <Campos>
        <TextField type="search" label={t("envios.buscar")} value={texto} onChange={(e) => buscar(e.target.value)} />
        <Elegir nombre={t("envios.app")} valor={app} cambiar={(v) => poner({ app: v })} opciones={[["", t("envios.todas")], ...[...new Set([...apps, ...(app ? [app] : [])])].map((a): [string, string] => [a, a])]} />
      </Campos>
      <Panel>
        {error ? (
          <Fallo texto={error} reintentar={() => void recargar()} />
        ) : !datos ? (
          <Cargando />
        ) : !datos.length ? (
          <Vacio texto={t(q || app ? "envios.nada" : "envios.vacio")} />
        ) : ancho ? (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {(["envios.cuando", "envios.app", "envios.para", "envios.asunto", "envios.estado"] as const).map((c) => (
                    <TableCell key={c}>{t(c)}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {datos.map((e) => (
                  <TableRow
                    key={e.id}
                    hover
                    tabIndex={0}
                    onClick={() => ir(`/envios/${e.id}`)}
                    onKeyDown={(x) => x.key === "Enter" && ir(`/envios/${e.id}`)}
                    sx={{ cursor: "pointer", "& td": { py: 1.25 } }}
                  >
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{fechaHora(e.creado, idioma)}</TableCell>
                    <TableCell>{e.app}</TableCell>
                    <TableCell sx={{ overflowWrap: "anywhere" }}>{e.para}</TableCell>
                    <TableCell sx={{ overflowWrap: "anywhere", fontWeight: 600 }}>{e.asunto}</TableCell>
                    <TableCell>
                      <ChipEnvio estado={e.estado} />
                      {e.motivo && (
                        <Typography variant="caption" component="p" color="text.secondary">
                          {e.motivo}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <List disablePadding sx={{ m: -1 }}>
            {datos.map((e) => (
              <ListItem key={e.id} disablePadding divider>
                <ListItemButton onClick={() => ir(`/envios/${e.id}`)} sx={{ display: "block", px: 1, py: 1.5 }}>
                  <Box sx={{ display: "flex", gap: 1, justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{e.asunto}</Typography>
                    <ChipEnvio estado={e.estado} />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                    {e.para}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {fechaHora(e.creado, idioma)} · {e.app}
                  </Typography>
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </Panel>
      {datos?.length === 200 && (
        <Typography variant="body2" color="text.secondary">
          {t("envios.ultimos")}
        </Typography>
      )}
    </Stack>
  );
}
