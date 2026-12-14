import Link from "next/link";
import { Archivo } from "next/font/google";
import VariableText from "./variable-text";
import DemoList from "./demo-list";

const archivo = Archivo({ subsets: ["latin"], weight: "variable", axes: ["wdth"] });

export default function Home() {
  return (
    <div className="home">
      <header className="home-header">
        <Link href="/">Neue Interface</Link>
        <a href="https://github.com/neue-interface/type">GitHub</a>
      </header>
      <main className="home-content">
        <div className="home-inner">
          <VariableText fontClassName={archivo.className} />
          <DemoList />
        </div>
      </main>
    </div>
  );
}
