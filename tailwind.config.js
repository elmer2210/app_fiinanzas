/** @type {import('tailwindcss').Config} */
// Los colores de la app NO se definen aquí: la única fuente de verdad de la
// paleta es src/theme/colors.ts y se aplican vía style={{ color: C.x }}.
// NativeWind se usa para layout, espaciado y tipografía.
module.exports = {
  content: ["./App.tsx", "./index.ts", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
};
