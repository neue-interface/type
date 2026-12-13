import { Archivo } from "next/font/google";
import FieldCanvas from "./field-canvas";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
});

export default function TypeFieldPage() {
  return (
    <main className="flow-page">
      <FieldCanvas fontClassName={archivo.variable} />
    </main>
  );
}
