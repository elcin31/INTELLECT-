import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Ellipsis, BookOpen } from "lucide-react";
import { type Entry, t, go, modal } from "@/lib/db";
import { Icon } from "./ui";
import { classics, readClassic, coverUrl } from "@/lib/books";
export function Cover({ book }: { book: Partial<Entry> }) {
  return (
    <span className="cover">
      {coverUrl(book.cover) ? (
        <Image
          unoptimized
          fill
          src={coverUrl(book.cover)}
          alt=""
          draggable={false}
        />
      ) : (
        <span className="cloth">
          <BookOpen />
          {book.title}
          <small>{book.author}</small>
        </span>
      )}
    </span>
  );
}
export function Tile({
  book,
  index,
}: {
  book: Partial<Entry>;
  index?: number;
}) {
  return (
    <div className="tile">
      <button
        className="plain"
        onClick={() =>
          index !== undefined ? readClassic(index) : go("reader/" + book.id)
        }
      >
        <Cover book={book} />
        <strong>{book.title}</strong>
        <small>{book.author || book.format}</small>
        {book.progress !== undefined && (
          <progress
            value={book.progress}
            max={100}
            aria-label={t("Прогресс", "Progress")}
          />
        )}
      </button>
      {book.id && (
        <Icon
          title={t("О книге", "Book details")}
          onClick={() => modal("book", book)}
        >
          <Ellipsis />
        </Icon>
      )}
    </div>
  );
}
export function Shelf({ books }: { books: Entry[] }) {
  const [start, set] = useState(0),
    count = books.length || classics.length;
  return (
    <section className="shelf">
      <div className="between">
        <h2>
          {books.length
            ? t("Продолжить чтение", "Continue reading")
            : t("Классика для чтения", "Explore the classics")}
        </h2>
        <div className="row arrows">
          {count > 1 && (
            <>
              <Icon
                title={t("Назад", "Previous")}
                onClick={() => set((start + count - 1) % count)}
              >
                <ChevronLeft />
              </Icon>
              <Icon
                title={t("Вперёд", "Next")}
                onClick={() => set((start + 1) % count)}
              >
                <ChevronRight />
              </Icon>
            </>
          )}
        </div>
      </div>
      <div className="shelfgrid">
        {Array.from({ length: Math.min(count, 5) }, (_, i) => {
          const j = (start + i) % count;
          return (
            <Tile
              key={j}
              index={books.length ? undefined : j}
              book={books[j] || classics[j]}
            />
          );
        })}
      </div>
    </section>
  );
}
