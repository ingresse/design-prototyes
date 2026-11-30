/* Lista de sessões › grupos › ingressos › lotes, no desenho da tela de Ingressos de 30/10
   (sem arrastar para reordenar nem duplicar: fora do escopo do experimento). */

import { useState, type FC } from "react";
import { ChevronDown, ChevronRight, Copy01, Edit01, Key01, Plus, QrCode01, Trash01 } from "@untitledui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { brl, diaDaSemana, plural, type Grupo, type Ingresso, type Sessao } from "../data/estrutura";

const COL = { virada: "w-40", preco: "w-28", emissoes: "w-40", acoes: "w-36" };
const EASE = [0.4, 0, 0.2, 1] as const;

function Acao({ icon, label }: { icon: FC<{ className?: string }>; label: string }) {
    return <ButtonUtility size="xs" color="tertiary" icon={icon} tooltip={label} tooltipPlacement="top" />;
}

export function ArvoreIngressos({ sessoes }: { sessoes: Sessao[] }) {
    // Abre o primeiro grupo da primeira sessão importada (ou da primeira sessão), como a tela abria o primeiro grupo.
    const [abertos, setAbertos] = useState<Set<string>>(() => {
        const s = sessoes.find((x) => x.importada) ?? sessoes[0];
        return new Set(s?.grupos[0] ? [s.grupos[0].id] : []);
    });
    const alternar = (id: string) =>
        setAbertos((p) => {
            const n = new Set(p);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });

    return (
        <div className="flex flex-col gap-6">
            {sessoes.map((sessao) => (
                <motion.section
                    key={sessao.id}
                    layout="position"
                    initial={sessao.importada ? { opacity: 0, y: 8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className={cx("rounded-2xl bg-secondary p-4 ring-1 ring-border-secondary md:p-5", sessao.importada && "ring-border-primary")}
                    aria-label={`Sessão ${sessao.data} às ${sessao.hora}`}
                >
                    <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-primary">
                        <span>
                            {sessao.data} às {sessao.hora} <span className="font-normal text-tertiary">({diaDaSemana(sessao.data)})</span>
                        </span>
                        {sessao.importada && (
                            <Badge size="sm" type="pill-color" color="success">
                                Importada agora
                            </Badge>
                        )}
                    </h2>
                    <div className="mt-4 flex flex-col gap-4">
                        {sessao.grupos.map((g) => (
                            <GrupoCard key={g.id} grupo={g} aberto={abertos.has(g.id)} onAlternar={() => alternar(g.id)} />
                        ))}
                    </div>
                </motion.section>
            ))}
        </div>
    );
}

function GrupoCard({ grupo, aberto, onAlternar }: { grupo: Grupo; aberto: boolean; onAlternar: () => void }) {
    const reduzir = useReducedMotion();
    const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
    const estoque = grupo.ingressos.reduce((n, i) => n + i.lotes.reduce((m, l) => m + l.estoque, 0), 0);

    return (
        <div className="relative flex flex-col rounded-xl bg-primary ring-1 ring-border-secondary">
            <button type="button" onClick={onAlternar} aria-expanded={aberto} className="flex items-center justify-between gap-3 px-4 py-4 text-left">
                <div className="flex min-w-0 items-center gap-3">
                    <QrCode01 className="size-5 shrink-0 text-fg-secondary" aria-hidden="true" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-md font-semibold text-primary">{grupo.nome}</span>
                        <span className="flex flex-wrap gap-x-5 gap-y-0.5 text-sm text-tertiary">
                            <span>
                                Emissões: <span className="text-secondary">0 de {estoque.toLocaleString("pt-BR")}</span>
                            </span>
                            <span>
                                Pendentes: <span className="text-secondary">0</span>
                            </span>
                            <span>{plural(grupo.ingressos.length, "ingresso", "ingressos")}</span>
                        </span>
                    </div>
                </div>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md text-fg-quaternary">
                    <ChevronDown className={cx("size-5 transition-transform duration-200", aberto && "rotate-180")} aria-hidden="true" />
                </span>
            </button>

            <AnimatePresence initial={false}>
                {aberto && (
                    <motion.div
                        key="conteudo"
                        initial={reduzir ? false : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduzir ? undefined : { height: 0, opacity: 0 }}
                        transition={{ height: { duration: 0.3, ease: EASE }, opacity: { duration: 0.2 } }}
                        className="overflow-hidden"
                    >
                        <div className="overflow-x-auto">
                            <div className="min-w-[760px]">
                                <div className="flex items-center gap-3 border-y border-secondary bg-secondary/40 px-4 py-2.5">
                                    <span className="flex-1 text-xs font-semibold text-tertiary">Status</span>
                                    <span className={cx("shrink-0 text-xs font-semibold text-tertiary", COL.virada)}>Virada de lote</span>
                                    <span className={cx("shrink-0 text-xs font-semibold text-tertiary", COL.preco)}>Preço</span>
                                    <span className={cx("shrink-0 text-xs font-semibold text-tertiary", COL.emissoes)}>Emissões e estoque</span>
                                    <span className={cx("shrink-0 text-right text-xs font-semibold text-tertiary", COL.acoes)}>Ações</span>
                                </div>
                                {grupo.ingressos.map((i) => (
                                    <LinhaIngresso
                                        key={i.id}
                                        ingresso={i}
                                        expandido={expandidos.has(i.id)}
                                        onAlternar={() =>
                                            setExpandidos((p) => {
                                                const n = new Set(p);
                                                if (n.has(i.id)) n.delete(i.id);
                                                else n.add(i.id);
                                                return n;
                                            })
                                        }
                                    />
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <button
                type="button"
                className="flex items-center gap-2 rounded-b-xl border-t border-secondary px-4 py-3.5 text-left text-sm font-semibold text-brand-secondary transition duration-100 ease-linear hover:bg-tertiary hover:text-brand-secondary_hover"
            >
                <Plus className="size-4" aria-hidden="true" />
                Novo ingresso
            </button>
        </div>
    );
}

function LinhaIngresso({ ingresso, expandido, onAlternar }: { ingresso: Ingresso; expandido: boolean; onAlternar: () => void }) {
    const [ativo, setAtivo] = useState(true);
    const precos = ingresso.lotes.map((l) => l.valor);
    const estoque = ingresso.lotes.reduce((n, l) => n + l.estoque, 0);
    return (
        <div>
            <div className="flex items-center gap-3 border-b border-secondary px-4 py-3.5">
                <button
                    type="button"
                    onClick={onAlternar}
                    aria-label={expandido ? "Recolher lotes" : "Expandir lotes"}
                    className="flex size-5 shrink-0 items-center justify-center text-fg-quaternary transition duration-100 ease-linear hover:text-fg-secondary"
                >
                    <ChevronRight className={cx("size-4 transition-transform duration-200", expandido && "rotate-90")} aria-hidden="true" />
                </button>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Toggle size="sm" isSelected={ativo} onChange={setAtivo} aria-label={`${ingresso.nome} à venda`} />
                    <div className="flex min-w-0 flex-col">
                        <span className="text-sm font-semibold text-primary">{ingresso.nome}</span>
                        <span className="truncate text-sm text-tertiary">1 de {plural(ingresso.lotes.length, "lote", "lotes")} à venda</span>
                    </div>
                </div>
                <div className={cx("shrink-0", COL.virada)}>
                    <Badge size="sm" type="modern" color="gray">
                        Individual
                    </Badge>
                </div>
                <div className={cx("flex shrink-0 flex-col", COL.preco)}>
                    <span className="text-sm text-secondary">{brl(Math.min(...precos))}</span>
                    {precos.length > 1 && <span className="text-xs text-tertiary">até {brl(Math.max(...precos))}</span>}
                </div>
                <div className={cx("flex shrink-0 flex-col", COL.emissoes)}>
                    <span className="text-sm text-secondary">0 de {estoque.toLocaleString("pt-BR")}</span>
                    <span className="text-xs text-tertiary">0 pendente</span>
                </div>
                <div className={cx("flex shrink-0 items-center justify-end gap-0.5", COL.acoes)}>
                    <Acao icon={Edit01} label="Editar" />
                    <Acao icon={Copy01} label="Duplicar" />
                    <Acao icon={Key01} label="Vincular códigos" />
                    <Acao icon={Trash01} label="Excluir" />
                </div>
            </div>
            <AnimatePresence initial={false}>
                {expandido && (
                    <motion.div
                        key="lotes"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ height: { duration: 0.28, ease: EASE }, opacity: { duration: 0.18 } }}
                        className="overflow-hidden"
                    >
                        {ingresso.lotes.map((l, k) => (
                            <div key={l.id} className="flex items-center gap-3 border-b border-secondary py-3 pr-4 pl-24">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <Toggle size="sm" defaultSelected={k === 0} aria-label={`${l.nome} à venda`} />
                                    <span className="truncate text-sm text-primary">{l.nome}</span>
                                </div>
                                <div className={cx("shrink-0", COL.virada)}>
                                    <span className="text-sm text-tertiary">
                                        {l.dataLimite ? `até ${l.dataLimite.replace(" ", " às ")}` : "Sem data limite"}
                                    </span>
                                </div>
                                <div className={cx("shrink-0", COL.preco)}>
                                    <span className="text-sm text-secondary">{brl(l.valor)}</span>
                                </div>
                                <div className={cx("shrink-0", COL.emissoes)}>
                                    <span className="text-sm text-secondary">0 de {l.estoque.toLocaleString("pt-BR")}</span>
                                </div>
                                <div className={cx("flex shrink-0 items-center justify-end", COL.acoes)}>
                                    <Acao icon={Key01} label="Vincular códigos" />
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
