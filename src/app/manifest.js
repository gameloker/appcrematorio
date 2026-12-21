export default function manifest() {
  return {
    name: "PetMemories — Actas y Estadísticas",
    short_name: "PetMemories",
    description:
      "Sistema móvil de registro de Actas de Recepción de Mascotas y estadísticas.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F4",
    theme_color: "#2B241E",
    icons: [
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };
}
