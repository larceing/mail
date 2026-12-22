import type { Idioma } from "./i18n";

export type Capitulo = { titulo: string; parrafos: string[] };

export const MANUAL: Record<Idioma, Capitulo[]> = {
  es: [
    { titulo: "Qué es Hermes", parrafos: ["Hermes envía el correo de todas las aplicaciones, con la marca. Cada aplicación dice qué quiere contar y Hermes le pone la cabecera, los colores y la firma.", "Todo lo que sale queda anotado en Enviados, también lo que no se ha podido enviar."] },
    { titulo: "Ver lo enviado", parrafos: ["Enviados enseña los 200 últimos correos. Busca por destinatario o asunto, o elige una aplicación.", "Pulsa uno para verlo tal como llegó. De los adjuntos se guarda solo el nombre."] },
    { titulo: "Escribir un correo", parrafos: ["En Redactar, añade bloques y ordénalos. Al lado ves cómo quedará.", "Un correo enviado no se puede retirar: antes de salir se pide confirmación."] },
    { titulo: "Dar formato al texto", parrafos: ["Una línea en blanco separa párrafos. Las líneas que empiezan por «- » forman una lista. **Dos asteriscos** ponen negrita. Las direcciones se enlazan solas."] },
    { titulo: "Imágenes y vídeos", parrafos: ["Sube la imagen en Imágenes, copia su dirección y pégala en el bloque. Es pública: los programas de correo no cargan las privadas.", "El correo no reproduce vídeo. Usa un GIF de 3-4 MB como mucho que abra el vídeo completo. Outlook de Windows solo enseña su primer fotograma."] },
    { titulo: "Llaves", parrafos: ["Cada aplicación envía con su llave, que se ve una sola vez. Las que ya tienes siguen valiendo.", "Al revocar una llave, esa aplicación deja de poder enviar."] },
    { titulo: "Si algo no sale", parrafos: ["Mira el motivo en Enviados. Si dice que Resend lo ha rechazado, revisa el destinatario. Si dice que falta la clave, hay que ponerla en el servidor.", "Cada llave puede hacer 30 peticiones por minuto. Si se pasa, espera un minuto."] },
    { titulo: "Atajos", parrafos: ["Ctrl + K abre el buscador desde cualquier pantalla. Muévete con las flechas y abre con Intro."] },
  ],
  en: [
    { titulo: "What Hermes is", parrafos: ["Hermes sends the email of every application, with the brand. Each application says what it wants to tell and Hermes adds the header, the colours and the signature.", "Everything that goes out is noted in Sent, including what could not be sent."] },
    { titulo: "See what was sent", parrafos: ["Sent shows the latest 200 emails. Search by recipient or subject, or choose an application.", "Press one to see it as it arrived. Only the name of the attachments is kept."] },
    { titulo: "Write an email", parrafos: ["In Compose, add blocks and put them in order. Beside them you see how it will look.", "A sent email cannot be taken back: you are asked to confirm first."] },
    { titulo: "Format the text", parrafos: ["A blank line separates paragraphs. Lines starting with “- ” make a list. **Two asterisks** make bold. Addresses become links by themselves."] },
    { titulo: "Images and videos", parrafos: ["Upload the image in Images, copy its address and paste it in the block. It is public: email programs do not load private ones.", "Email does not play video. Use a GIF of 3-4 MB at most that opens the full video. Outlook for Windows only shows its first frame."] },
    { titulo: "Keys", parrafos: ["Each application sends with its key, which is shown only once. The ones you already have still work.", "When you revoke a key, that application can no longer send."] },
    { titulo: "If something is not sent", parrafos: ["Look at the reason in Sent. If it says Resend rejected it, check the recipient. If it says the key is missing, it must be set on the server.", "Each key can make 30 requests per minute. If it goes over, wait a minute."] },
    { titulo: "Shortcuts", parrafos: ["Ctrl + K opens search from any page. Move with the arrows and open with Enter."] },
  ],
};
