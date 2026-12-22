import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, IconButton, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineOutlined from "@mui/icons-material/DeleteOutlineOutlined";
import KeyboardArrowDownOutlined from "@mui/icons-material/KeyboardArrowDownOutlined";
import KeyboardArrowUpOutlined from "@mui/icons-material/KeyboardArrowUpOutlined";
import SendOutlined from "@mui/icons-material/SendOutlined";
import { api } from "../api";
import { CAMPOS, correo, TIPOS, type Bloque, type Tipo } from "../bloques";
import { Acciones, Panel, useAccion, useAvisos, useCopiar, useSinGuardar, Vista } from "../componentes/comunes";
import { useT } from "../i18n";

export function Redactar() {
  const { t, fallo } = useT();
  const { confirmar } = useAvisos();
  const { ocupado, hacer } = useAccion();
  const copiar = useCopiar();
  const [para, setPara] = useState("");
  const [asunto, setAsunto] = useState("");
  const [pie, setPie] = useState("");
  const [bloques, setBloques] = useState<Bloque[]>(() => [
    { n: 1, tipo: "titulo", datos: { texto: t("redactar.ejemploTitulo") } },
    { n: 2, tipo: "texto", datos: { texto: t("redactar.ejemploTexto") } },
  ]);
  const siguiente = useRef(3);
  const [sucio, setSucio] = useState(false);
  useSinGuardar("redactar", sucio);
  const cambiar = (hacerlo: () => void) => {
    setSucio(true);
    hacerlo();
  };

  const actual = useMemo(() => correo(asunto, bloques, pie), [asunto, bloques, pie]);
  // La vista previa la hace el servidor con la misma plantilla que se envía.
  const [vista, setVista] = useState({ html: "", error: "" });
  const turno = useRef(0);
  useEffect(() => {
    const mio = ++turno.current;
    const espera = setTimeout(() => {
      api
        .post<{ html: string }>("admin/vista", actual)
        .then((r) => mio === turno.current && setVista({ html: r.html, error: "" }))
        .catch((e) => mio === turno.current && setVista((v) => ({ ...v, error: fallo(e) })));
    }, 400);
    return () => clearTimeout(espera);
  }, [actual, fallo]);

  const poner = (n: number, clave: string, valor: string) => cambiar(() => setBloques((l) => l.map((b) => (b.n === n ? { ...b, datos: { ...b.datos, [clave]: valor } } : b))));
  const mover = (i: number, a: number) =>
    cambiar(() =>
      setBloques((l) => {
        const x = [...l];
        [x[i], x[a]] = [x[a]!, x[i]!];
        return x;
      }),
    );
  const anadir = (tipo: Tipo) => cambiar(() => setBloques((l) => [...l, { n: siguiente.current++, tipo, datos: {} }]));

  const enviar = async () => {
    if (!(await confirmar({ titulo: t("redactar.confirmar"), texto: t("redactar.confirmarTexto", { x: para.trim() || t("redactar.sinDestino") }), si: t("redactar.enviar") }))) return;
    if (await hacer(() => api.post("admin/probar", { para, ...actual }), "redactar.enviado")) setSucio(false);
  };

  return (
    <Box sx={{ display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))" } }}>
      <Panel>
        <Stack spacing={2}>
          <TextField label={t("redactar.para")} value={para} onChange={(e) => cambiar(() => setPara(e.target.value))} slotProps={{ htmlInput: { inputMode: "email", autoCapitalize: "none" } }} />
          <TextField label={t("redactar.asunto")} value={asunto} onChange={(e) => cambiar(() => setAsunto(e.target.value))} slotProps={{ htmlInput: { maxLength: 250 } }} />
          {bloques.map((b, i) => (
            <Paper key={b.n} variant="outlined" sx={{ p: 1.5, bgcolor: "background.default" }}>
              <Stack direction="row" sx={{ alignItems: "center", mb: CAMPOS[b.tipo].length ? 1.5 : 0 }}>
                <Typography sx={{ flex: 1, fontWeight: 600 }}>{t(`bloque.${b.tipo}`)}</Typography>
                <Tooltip title={t("redactar.subir")}>
                  <span>
                    <IconButton aria-label={t("redactar.subir")} disabled={i === 0} onClick={() => mover(i, i - 1)}>
                      <KeyboardArrowUpOutlined />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title={t("redactar.bajar")}>
                  <span>
                    <IconButton aria-label={t("redactar.bajar")} disabled={i === bloques.length - 1} onClick={() => mover(i, i + 1)}>
                      <KeyboardArrowDownOutlined />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title={t("redactar.quitar")}>
                  <IconButton aria-label={t("redactar.quitar")} color="error" onClick={() => cambiar(() => setBloques((l) => l.filter((x) => x.n !== b.n)))}>
                    <DeleteOutlineOutlined />
                  </IconButton>
                </Tooltip>
              </Stack>
              <Stack spacing={1.5}>
                {CAMPOS[b.tipo].map(([clave, etiqueta, largo]) => (
                  <TextField
                    key={clave}
                    label={t(etiqueta)}
                    value={b.datos[clave] ?? ""}
                    onChange={(e) => poner(b.n, clave, e.target.value)}
                    multiline={largo}
                    minRows={largo ? 3 : undefined}
                    helperText={clave === "items" ? t("campo.capacidadesAyuda") : b.tipo === "texto" ? t("campo.textoAyuda") : undefined}
                  />
                ))}
              </Stack>
            </Paper>
          ))}
          <Box role="group" aria-label={t("redactar.anadir")}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {t("redactar.anadir")}
            </Typography>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
              {TIPOS.map((tipo) => (
                <Button key={tipo} variant="outlined" color="secondary" startIcon={<AddOutlined />} onClick={() => anadir(tipo)} sx={{ minHeight: 40 }}>
                  {t(`bloque.${tipo}`)}
                </Button>
              ))}
            </Stack>
          </Box>
          <TextField label={t("redactar.pie")} value={pie} onChange={(e) => cambiar(() => setPie(e.target.value))} slotProps={{ htmlInput: { maxLength: 500 } }} />
        </Stack>
        <Acciones>
          <Button variant="contained" startIcon={<SendOutlined />} disabled={ocupado} onClick={enviar}>
            {t("redactar.enviar")}
          </Button>
          <Button variant="outlined" startIcon={<ContentCopyOutlined />} onClick={() => copiar(JSON.stringify({ para: para || "alguien@ejemplo.com", ...actual }, null, 2))}>
            {t("redactar.copiar")}
          </Button>
        </Acciones>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t("redactar.copiarAyuda")}
        </Typography>
      </Panel>
      <Box sx={{ minWidth: 0, position: { lg: "sticky" }, top: 84 }}>
        <Panel titulo={t("redactar.vista")}>
          {vista.error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {vista.error}
            </Alert>
          )}
          <Vista titulo={t("redactar.vista")} html={vista.html} />
        </Panel>
      </Box>
    </Box>
  );
}
