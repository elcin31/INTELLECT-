import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape from "cytoscape";
import {
  List,
  Network,
  Plus,
  ArrowUpRight,
  PenLine,
  Download,
} from "lucide-react";
import { t, norm, go, modal, openItem, download, type Entry } from "@/lib/db";
import { network, names } from "@/lib/knowledge";
import { Header, Delete, Icon, useSpace, MoreList, Empty } from "./ui";
const colors: Record<string, string> = {
  book: "#395e4e",
  concept: "#a46f38",
  note: "#4d6380",
  research: "#733645",
  character: "#a9503f",
  author: "#72624e",
  lesson: "#517e75",
  event: "#875c84",
};
export function MapView({
  nodes,
  edges,
  onSelect,
  group = false,
}: {
  nodes: Entry[];
  edges: Entry[];
  onSelect: (s: string) => void;
  group?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shown = nodes.slice(0, 350),
      ids = new Set(shown.map((x) => x.id));
    const label = getComputedStyle(document.documentElement).getPropertyValue(
      "--ink",
    );
    const cols = Math.ceil(Math.sqrt(shown.length));
    const cy = cytoscape({
      container: ref.current!,
      minZoom: 0.12,
      maxZoom: 4,
      elements: [
        ...shown.map((n, i) => ({
          position: { x: (i % cols) * 170, y: Math.floor(i / cols) * 155 },
          data: {
            id: n.id,
            label: n.title.slice(0, 36),
            color: colors[n.kind] || "#7e7559",
          },
        })),
        ...edges
          .filter((e) => ids.has(e.parent!) && ids.has(e.target!))
          .map((e) => ({
            data: {
              id: e.id,
              source: e.parent!,
              target: e.target!,
              label: e.title,
            },
          })),
      ],
      style: [
        {
          selector: "node",
          style: {
            width: 24,
            height: 24,
            "text-background-color": getComputedStyle(document.documentElement)
              .getPropertyValue("--surface")
              .trim(),
            "text-background-opacity": 0.95,
            "text-background-padding": "4px",
            "background-color": "data(color)",
            label: "data(label)",
            color: label,
            "font-size": 13,
            "text-valign": "bottom",
            "text-margin-y": 8,
            "text-wrap": "wrap",
            "text-max-width": "115px",
          },
        },
        {
          selector: "edge",
          style: {
            width: 1.6,
            "curve-style": "bezier",
            "target-arrow-shape": "triangle",
            "line-color": "#a3ab9e",
            "target-arrow-color": "#a3ab9e",
            "font-size": 10,
            color: label,
            label: "",
            "text-margin-y": -9,
          },
        },
      ],
      layout:
        shown.length <= 12
          ? { name: "preset", fit: false }
          : group || shown.length > 120
            ? { name: "grid", padding: 45 }
            : {
                name: "cose",
                animate: false,
                padding: 55,
                idealEdgeLength: () => 122,
                nodeRepulsion: () => 15000,
                numIter: 300,
              },
    });
    cy.on("tap", "node", (evt) => onSelect(evt.target.id()));
    const fit = () => {
      cy.resize();
      cy.fit(undefined, 28);
      if (cy.zoom() > 1.22) {
        cy.zoom(1.22);
        cy.center();
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(ref.current!);
    return () => {
      ro.disconnect();
      cy.destroy();
    };
  }, [nodes, edges, group, onSelect]);
  return (
    <div
      ref={ref}
      className="map"
      role="img"
      aria-label={t(
        "Интерактивная сеть. Для клавиатуры выберите список.",
        "Interactive network. For keyboard access choose list view.",
      )}
    />
  );
}
export default function Graph() {
  const { all, id } = useSpace(),
    graph = useMemo(() => network(all), [all]);
  const [q, Q] = useState(""),
    [type, U] = useState(""),
    [list, L] = useState(false),
    [selected, S] = useState(id),
    [depth, D] = useState(0),
    [group, G] = useState(false);
  const { nodes, edges } = useMemo(() => {
    let ns = graph.nodes.filter(
      (n) =>
        (!type || type === n.kind) && (!q || norm(n.title).includes(norm(q))),
    );
    if (selected && depth) {
      const local = new Set([selected]);
      for (let i = 0; i < depth; i++) {
        const prev = new Set(local);
        graph.edges.forEach((e) => {
          if (prev.has(e.parent!)) local.add(e.target!);
          if (prev.has(e.target!)) local.add(e.parent!);
        });
      }
      ns = ns.filter((n) => local.has(n.id));
    }
    if (group)
      ns.sort((a, b) => (a.genre || a.kind).localeCompare(b.genre || b.kind));
    const ids = new Set(ns.map((n) => n.id));
    return {
      nodes: ns,
      edges: graph.edges.filter(
        (e) => ids.has(e.parent!) && ids.has(e.target!),
      ),
    };
  }, [q, type, depth, selected, group, graph]);
  const x = graph.map.get(selected);
  return (
    <>
      <Header title={t("Карта знаний", "Knowledge map")}>
        <Icon
          title="JSON"
          onClick={() =>
            download(
              "graph.json",
              JSON.stringify({ nodes, edges }),
              "application/json",
            )
          }
        >
          <Download />
        </Icon>
        <button className="secondary" onClick={() => modal("concept")}>
          <Plus />
          {names().concept}
        </button>
        <button
          className="primary"
          onClick={() => modal("edge", { parent: x?.id })}
          disabled={graph.nodes.length < 2}
        >
          <Plus />
          {names().edge}
        </button>
      </Header>
      <div className="row filters wrap">
        <input
          type="search"
          aria-label={t("Найти узел", "Find node")}
          placeholder={t("Найти узел", "Find node")}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label={t("Тип", "Type")}
          value={type}
          onChange={(e) => U(e.target.value)}
        >
          <option value="">{t("Все типы", "All types")}</option>
          {Array.from(new Set(graph.nodes.map((n) => n.kind))).map((k) => (
            <option key={k} value={k}>
              {names()[k]}
            </option>
          ))}
        </select>
        <select
          disabled={!x}
          value={depth}
          aria-label={t("Глубина", "Depth")}
          onChange={(e) => D(+e.target.value)}
        >
          <option value={0}>{t("Вся карта", "Global")}</option>
          {[1, 2, 3].map((d) => (
            <option key={d} value={d}>
              {t("Глубина", "Depth")} {d}
            </option>
          ))}
        </select>
        <button
          className={"chip " + (group ? "active" : "")}
          onClick={() => G(!group)}
        >
          {t("По дисциплинам", "By subject")}
        </button>
        <Icon title={t("Вид", "View")} onClick={() => L(!list)}>
          {list ? <Network /> : <List />}
        </Icon>
      </div>
      {!nodes.length ? (
        <Empty>
          {t(
            "Добавьте книги, заметки или концепции, чтобы увидеть их связи.",
            "Add books, notes or concepts to explore connections.",
          )}
        </Empty>
      ) : (
        <div className="graphlayout">
          <div>
            {list ? (
              <MoreList
                items={nodes}
                render={(v) => (
                  <button
                    key={v.id}
                    className="line w-full justify-start"
                    onClick={() => S(v.id)}
                  >
                    <small>
                      {group ? v.genre || names()[v.kind] : names()[v.kind]}
                    </small>
                    {v.title}
                  </button>
                )}
              />
            ) : (
              <>
                <MapView
                  nodes={nodes}
                  edges={edges}
                  onSelect={S}
                  group={group}
                />
                {nodes.length > 350 && (
                  <p>
                    {t(
                      "Показаны первые 350 узлов. Уточните фильтр.",
                      "Showing the first 350 nodes. Refine the filter.",
                    )}
                  </p>
                )}
              </>
            )}
          </div>
          <section className="stack">
            <h3>{x?.title || t("Обзор", "Overview")}</h3>
            <small>
              {t("Узлы", "Nodes")} · {nodes.length}　{t("Связи", "Edges")} ·{" "}
              {edges.length}
            </small>
            {x && !x.id.startsWith("author:") && (
              <button className="secondary" onClick={() => openItem(x)}>
                {t("Открыть", "Open")}
                <ArrowUpRight />
              </button>
            )}
            <MoreList
              items={graph.edges.filter(
                (e) => !x || e.parent === selected || e.target === selected,
              )}
              render={(e) => (
                <div key={e.id} className="line">
                  <button
                    className="plain grow"
                    onClick={() =>
                      S((selected === e.target ? e.parent : e.target)!)
                    }
                  >
                    {graph.map.get(e.parent!)?.title}
                    <small>{e.title} →</small>
                    {graph.map.get(e.target!)?.title}
                  </button>
                  {!!e.created && (
                    <>
                      <Icon
                        title={t("Править", "Edit")}
                        onClick={() => modal("edge", e)}
                      >
                        <PenLine />
                      </Icon>
                      <Delete entry={e} after={() => {}} />
                    </>
                  )}
                </div>
              )}
            />
          </section>
        </div>
      )}
    </>
  );
}
