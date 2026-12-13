export function App() {
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="/">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <rect x="2" y="4" width="20" height="18" rx="4" />
              <path d="M7 2v5M17 2v5M2 10h20m-14 6 3 3 5-6" />
            </svg>
            Calendar
          </a>
          <a href="/booking">Записаться</a>
        </nav>
      </header>
      {window.location.pathname === "/booking" ? <BookingPage /> : <HomePage />}
    </>
  );
}

function HomePage() {
  return (
    <main>
      <div>
        <p className="eyebrow">Быстрая запись на звонок</p>
        <h1>Calendar</h1>
        <p>
          Выберите тип встречи, удобную дату и свободное время. Запишитесь на звонок за несколько
          простых шагов.
        </p>
        <a className="action" href="/booking">
          Записаться <span aria-hidden="true">→</span>
        </a>
      </div>
      <section>
        <h2>Как это работает</h2>
        <ol>
          <li>Выберите тип встречи.</li>
          <li>Найдите удобную дату и свободное время.</li>
          <li>Укажите контактные данные и подтвердите запись.</li>
        </ol>
      </section>
    </main>
  );
}

function BookingPage() {
  return (
    <main className="booking">
      <div>
        <h1>Запись на звонок</h1>
        <p>Возможность записи скоро появится.</p>
        <a className="action" href="/">
          <span aria-hidden="true">←</span> Вернуться на главную
        </a>
      </div>
    </main>
  );
}
