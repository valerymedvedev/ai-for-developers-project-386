import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Configuration, HealthApi } from "./generated";
import "./style.css";

const api = new HealthApi(new Configuration({ basePath: "" }));

function App() {
  const [status, setStatus] = useState("Проверяем связь с сервером…");

  useEffect(() => {
    const controller = new AbortController();
    void api.health({ signal: controller.signal }).then(
      () => setStatus("Сервер доступен"),
      () => {
        if (!controller.signal.aborted) setStatus("Сервер недоступен");
      },
    );
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>Запись на звонок</h1>
      <p role="status">{status}</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
