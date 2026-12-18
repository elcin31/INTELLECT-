import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { t, download, en } from "@/lib/db";
import { indicators, type Hit } from "@/lib/api/registry";
const countries =
  "USA:US DEU:DE AZE:AZ ARM:AM GEO:GE FRA:FR ITA:IT GBR:GB ESP:ES PRT:PT TUR:TR RUS:RU UKR:UA KAZ:KZ UZB:UZ CAN:CA MEX:MX BRA:BR ARG:AR IND:IN CHN:CN JPN:JP KOR:KR AUS:AU ZAF:ZA EGY:EG SWE:SE NOR:NO FIN:FI POL:PL NLD:NL CHE:CH AUT:AT ISR:IL SAU:SA ARE:AE IDN:ID SGP:SG NZL:NZ"
    .split(" ")
    .map((s) => s.split(":"));
function country(code: string) {
  const iso = countries.find((c) => c[0] === code)?.[1];
  return iso
    ? new Intl.DisplayNames([t("ru", "en")], { type: "region" }).of(iso) || code
    : code;
}
export function Countries({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  const codes = value.split(";");
  return (
    <div className="countries">
      {[0, 1].map((i) => (
        <label key={i}>
          {i ? t("Сравнить с", "Compare with") : t("Страна", "Country")}
          <select
            value={codes[i] || ""}
            onChange={(e) => {
              codes[i] = e.target.value;
              change(codes.filter(Boolean).join(";"));
            }}
          >
            {!!i && (
              <option value="">{t("Без сравнения", "No comparison")}</option>
            )}
            {countries.map(([k]) => (
              <option key={k} value={k} disabled={codes[1 - i] === k}>
                {country(k)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
export function Comparison({ rows, mode }: { rows: Hit[]; mode: string }) {
  const [from, F] = useState("2000"),
    [to, T] = useState(() => String(new Date().getFullYear()));
  const series = rows.map((x) => ({
    name:
      mode === "fred"
        ? x.title
        : country(new URL(x.url).searchParams.get("locations") || ""),
    points: new Map(x.series),
  }));
  const dates = [
    ...new Set(rows.flatMap((r) => r.series?.map(([date]) => date) || [])),
  ]
    .sort()
    .filter((d) => d.slice(0, 4) >= from && (!to || d.slice(0, 4) <= to));
  if (mode !== "fred" && dates.length) {
    const end = Number(dates.at(-1)),
      start = Number(dates[0]);
    dates.splice(
      0,
      dates.length,
      ...Array.from({ length: Math.min(200, end - start + 1) }, (_, i) =>
        String(start + i),
      ),
    );
  }
  const scale =
    mode === "NY.GDP.MKTP.CD" ? 1e12 : mode === "SP.POP.TOTL" ? 1e6 : 1;
  const unit =
    scale === 1e12
      ? t("трлн долл.", "trillion USD")
      : scale === 1e6
        ? t("млн чел.", "million people")
        : mode === "NY.GDP.PCAP.CD"
          ? "USD"
          : mode === "fred"
            ? "FRED"
            : mode.endsWith(".GD.ZS") || mode.endsWith(".GNFS.ZS")
              ? t("% ВВП", "% GDP")
              : "%";
  const data = dates.map((date) => ({
    date,
    ...Object.fromEntries(
      series.map(({ points }, i) => [
        i,
        points.has(date) ? points.get(date)! / scale : null,
      ]),
    ),
  }));
  const colors = ["var(--accent)", "var(--bronze)"];
  const fmt = (n: number) =>
    n.toLocaleString(t("ru", "en"), { maximumSignificantDigits: 5 });
  function exportData() {
    const lines = [
      [
        "Date",
        ...series.map(
          (s) => s.name.replace(/^(?=\s*[=+@-])/, "'") + " (" + mode + ")",
        ),
      ],
      ...dates.map((d) => [d, ...series.map((s) => s.points.get(d) ?? "")]),
    ];
    download(
      "series.csv",
      "\ufeff" +
        lines
          .map((row) =>
            row
              .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
              .join(","),
          )
          .join("\r\n"),
      "text/csv",
    );
  }
  return (
    <section className="comparison">
      <h2>
        {en()
          ? rows[0].title.split(" · ").at(-1)
          : indicators[mode as keyof typeof indicators]?.split(" · ")[0] ||
            rows[0].title}{" "}
        · {unit}
      </h2>
      <div className="row wrap">
        {[from, to].map((v, i) => (
          <label key={i}>
            {i ? t("По год", "Through") : t("С года", "From")}
            <input
              style={{ width: 96 }}
              inputMode="numeric"
              maxLength={4}
              value={v}
              onChange={(e) => (i ? T : F)(e.target.value.replace(/\D/g, ""))}
            />
          </label>
        ))}
        <button
          className="secondary"
          disabled={!dates.length}
          onClick={exportData}
        >
          CSV
        </button>
      </div>
      {!dates.length ? (
        <p>
          {t("Нет данных за этот период", "No observations in this period")}
        </p>
      ) : (
        <>
          <div className="row wrap">
            {series.map((s, i) => (
              <span
                key={s.name}
                style={{
                  borderBottom:
                    "3px " + (i ? "dashed" : "solid") + " " + colors[i],
                }}
              >
                {s.name}
              </span>
            ))}
          </div>
          <div style={{ height: 285, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 12, right: 16, bottom: 22, left: 0 }}
              >
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis
                  dataKey="date"
                  minTickGap={20}
                  fontSize={12}
                  label={{
                    value: t("Год", "Year"),
                    position: "insideBottom",
                    offset: -14,
                  }}
                />
                <YAxis
                  label={{
                    value: unit,
                    angle: -90,
                    position: "insideLeft",
                    style: { textAnchor: "middle" },
                  }}
                  width={66}
                  fontSize={11}
                  tickFormatter={fmt}
                />
                <Tooltip
                  formatter={(v) => fmt(Number(v)) + " " + unit}
                  contentStyle={{ background: "var(--surface)" }}
                />
                {series.map((s, i) => (
                  <Line
                    key={s.name}
                    name={s.name}
                    dataKey={String(i)}
                    isAnimationActive={false}
                    connectNulls={false}
                    dot={{ r: 2 }}
                    strokeWidth={2}
                    strokeDasharray={i ? "6 3" : undefined}
                    stroke={colors[i]}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>
              {t(
                "Точные значения · исходные единицы",
                "Exact values · original units",
              )}
            </summary>
            <p>{mode}</p>
            <table>
              <thead>
                <tr>
                  <th>{t("Год", "Year")}</th>
                  {series.map((s) => (
                    <th key={s.name}>{s.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.map((d) => (
                  <tr key={d}>
                    <th>{d}</th>
                    {series.map((s) => (
                      <td key={s.name}>{s.points.get(d) ?? "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
