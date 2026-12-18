"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>INTELLECT</h1>
      <p>
        {typeof document !== "undefined" &&
        document.documentElement.lang === "en"
          ? "Could not open your workspace. Check browser storage."
          : "Не удалось открыть пространство. Проверьте доступность хранилища браузера."}
      </p>
      <button
        className="primary"
        onClick={() => {
          location.hash = "home";
          reset();
        }}
      >
        ↻ INTELLECT
      </button>
    </main>
  );
}
