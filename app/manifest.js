export default function manifest() {
  return {
    name: "Tilanga Ji Ka Mashahur Peda Dukan",
    short_name: "Tilanga Ji",
    description: "Bihar's famous peda since 1975 — order online, delivered fresh across Bihar.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FBF6E4",
    theme_color: "#3D5A1C",
    // ?v= changes when the artwork does, so installed apps pick up the new icon.
    icons: [
      { src: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
