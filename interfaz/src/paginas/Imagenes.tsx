import { useRef } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineOutlined from "@mui/icons-material/DeleteOutlineOutlined";
import FileUploadOutlined from "@mui/icons-material/FileUploadOutlined";
import { api, type Recurso } from "../api";
import { Cargando, Fallo, Panel, useAccion, useAvisos, useCopiar, useDatos, Vacio } from "../componentes/comunes";
import { bytes } from "../formato";
import { useT } from "../i18n";
import { useSesion } from "../sesion";

const enBase64 = (f: File) =>
  new Promise<string>((bien, mal) => {
    const lector = new FileReader();
    lector.onload = () => bien(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => mal(lector.error);
    lector.readAsDataURL(f);
  });

export function Imagenes() {
  const { t, idioma } = useT();
  const { yo } = useSesion();
  const { avisar, confirmar } = useAvisos();
  const { ocupado, hacer } = useAccion();
  const copiar = useCopiar();
  const fichero = useRef<HTMLInputElement>(null);
  const { datos, error, recargar } = useDatos(() => api.get<Recurso[]>("admin/recursos"), []);

  const subir = (f?: File) =>
    f &&
    hacer(async () => {
      const r = await api.post<{ nombre: string }>("admin/recursos", { nombre: f.name, datos: await enBase64(f) });
      avisar(t("imagenes.subida", { x: r.nombre }));
      await recargar();
    });
  const borrar = async (nombre: string) => {
    if (!(await confirmar({ titulo: t("imagenes.borrarTitulo", { x: nombre }), texto: t("imagenes.borrarTexto"), si: t("imagenes.borrar"), peligro: true }))) return;
    await hacer(async () => {
      await api.borrar("admin/recursos/" + encodeURIComponent(nombre));
      await recargar();
    }, "imagenes.borrada");
  };

  return (
    <Stack spacing={2}>
      <Panel>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {t("imagenes.intro")}
        </Typography>
        <Button variant="contained" startIcon={<FileUploadOutlined />} disabled={ocupado} onClick={() => fichero.current?.click()} sx={{ minHeight: 40, width: { xs: "100%", sm: "auto" } }}>
          {t(ocupado ? "imagenes.subiendo" : "imagenes.subir")}
        </Button>
        <input
          ref={fichero}
          type="file"
          hidden
          aria-label={t("imagenes.subir")}
          accept="image/png,image/jpeg,image/gif,image/webp"
          onChange={(e) => {
            void subir(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </Panel>
      {error ? (
        <Fallo texto={error} reintentar={() => void recargar()} />
      ) : !datos ? (
        <Cargando />
      ) : !datos.length ? (
        <Vacio texto={t("imagenes.vacio")} />
      ) : (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(260px, 100%), 1fr))" }}>
          {datos.map((r) => (
            <Paper key={r.nombre} variant="outlined" sx={{ p: 2, minWidth: 0 }}>
              <Box component="img" loading="lazy" src={"r/" + r.nombre} alt={r.nombre} sx={{ width: "100%", height: 150, objectFit: "contain", borderRadius: 1, bgcolor: "action.hover" }} />
              <Typography sx={{ mt: 1, fontWeight: 600, overflowWrap: "anywhere" }}>{r.nombre}</Typography>
              <Typography variant="body2" color="text.secondary">
                {bytes(r.bytes, idioma)}
              </Typography>
              <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
                <Button variant="outlined" startIcon={<ContentCopyOutlined />} onClick={() => copiar(yo.base + "/r/" + r.nombre)} sx={{ minHeight: 40, flex: 1, whiteSpace: "nowrap" }}>
                  {t("imagenes.copiar")}
                </Button>
                <Button variant="outlined" color="error" startIcon={<DeleteOutlineOutlined />} disabled={ocupado} onClick={() => borrar(r.nombre)} sx={{ minHeight: 40 }}>
                  {t("imagenes.borrar")}
                </Button>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}
    </Stack>
  );
}
