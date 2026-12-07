import { useEffect, useState } from "react";
import { HeaderMegaMenu } from "./components/layout/HeaderMegaMenu.tsx";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export default function App() {
  const [result, setResult] = useState<string>("Loading...");

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setResult(JSON.stringify(data, null, 2)))
      .catch((err) => setResult(`Error: ${err.message}`));
  }, []);

  return (
    <><HeaderMegaMenu /><main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-100 p-6">
      <h1 className="text-2xl font-bold">API Health Check</h1>
      <pre className="rounded bg-white p-4 shadow text-sm">{result}</pre>
    </main></>
  );
}