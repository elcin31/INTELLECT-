import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { t } from "@/lib/db";
import { reviewSummary } from "@/lib/review";
import { MoreList, useSpace } from "./ui";

export function ReviewToday() {
  const { all } = useSpace();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 10000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const { total, due, books } = reviewSummary(all, now);
  const one = books.length === 1 && books[0][1] === due;
  return (
    <section className="review-today" aria-labelledby="due-title">
      <div className="between wrap">
        <h2 id="due-title">
          {t("К повторению сегодня", "Due for review")} <span>{due}</span>
        </h2>
        {!!due && !one && (
          <a className="primary" href="#memory">
            {t("Повторить всё", "Review all")} <ArrowRight />
          </a>
        )}
      </div>
      {!total ? (
        <p>
          {t(
            "Выделите фрагмент в книге или откройте заметку, чтобы создать первую карточку.",
            "Select a passage in a book or open a note to make your first card.",
          )}
        </p>
      ) : !due ? (
        <p>
          {t(
            "Пока всё повторено. Следующие карточки появятся по расписанию.",
            "You’re caught up. More cards will appear when due.",
          )}
        </p>
      ) : null}
      <MoreList
        items={books}
        step={3}
        render={([book, count]) => (
          <a
            key={book.id}
            className="book-review between"
            href={"#memory/book/" + book.id}
          >
            <span>{book.title}</span>
            <strong>
              {one ? t("Повторить", "Review") : count} <ArrowRight />
            </strong>
          </a>
        )}
      />
    </section>
  );
}
