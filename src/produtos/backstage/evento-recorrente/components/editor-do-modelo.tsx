import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Plus, RefreshCcw01, Trash01 } from "@untitledui/icons";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { useTransicao } from "@/components/foundations/transicao";
import { novoId, type Beneficio, type Evento, type GrupoDoModelo, type IngressoDoModelo, type Recorrencia } from "@/plataforma";
import { CampoNumero } from "../../components/campo-numero";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { CampoPreco } from "../../itens/components/comuns";
import { gravarRecorrencia } from "../data/acoes";
import {
    aplicarModelo,
    contarSessoes,
    impactoDoModelo,
    ingressosDoModelo,
    LIMITES,
    novaTarefa,
    plural,
    todasAsSessoes,
    vendidosDaSessao,
    type ImpactoDoModelo,
} from "../data/recorrencia";
import { formatarNumero } from "../data/textos";

/*
 * Editor do modelo de ingressos (REC-20 a REC-24). Grupos e ingressos num painel só, sem cartão dentro de
 * cartão. Ao salvar uma mudança de preço, estoque ou venda, o produtor vê quantas sessões recebem e
 * escolhe incluir as que já têm vendas (REC-22). Ingresso com venda em alguma sessão não sai do modelo:
 * desliga a venda dele (REC-23). O total de ingressos (sessões x ingressos do modelo) passa pelo limite
 * antes de salvar (REC-30).
 */

const TIPOS: { id: Beneficio; label: string }[] = [
    { id: "inteira", label: "Inteira" },
    { id: "meia-entrada", label: "Meia-entrada" },
];

const ingressoNovo = (nome = ""): IngressoDoModelo => ({ id: novoId("ing"), nome, beneficio: "inteira", preco: 0, estoque: 100, limitePorPedido: null, ativo: true });
const grupoNovo = (nome = ""): GrupoDoModelo => ({ id: novoId("grp"), nome, ingressos: [ingressoNovo()] });

type Erros = Map<string, string>;

function validar(modelo: GrupoDoModelo[]): Erros {
    const e: Erros = new Map();
    for (const g of modelo) {
        if (!g.nome.trim()) e.set(`${g.id}:nome`, "Dê um nome ao grupo.");
        if (!g.ingressos.length) e.set(`${g.id}:ingressos`, "Adicione ao menos um ingresso ao grupo.");
        for (const t of g.ingressos) {
            if (!t.nome.trim()) e.set(`${t.id}:nome`, "Dê um nome ao ingresso.");
            if (t.estoque < 1) e.set(`${t.id}:estoque`, "O estoque por sessão precisa ser de ao menos 1.");
            if (t.limitePorPedido && t.limitePorPedido > t.estoque) e.set(`${t.id}:limite`, "O máximo por pedido não pode passar do estoque.");
        }
    }
    return e;
}

export function EditorDoModelo({ evento, recorrencia: r, agora, onFechar }: { evento: Evento; recorrencia: Recorrencia; agora: string; onFechar: () => void }) {
    const transicao = useTransicao();
    const criando = r.modelo.length === 0;
    const [inicial] = useState<GrupoDoModelo[]>(() => (criando ? [grupoNovo("Ingressos")] : structuredClone(r.modelo)));
    const [modelo, setModelo] = useState<GrupoDoModelo[]>(inicial);
    const [tentou, setTentou] = useState(false);
    const [gravando, setGravando] = useState(false);
    const [impacto, setImpacto] = useState<ImpactoDoModelo | null>(null);
    const [incluirComVendas, setIncluirComVendas] = useState(false);
    const alterado = JSON.stringify(modelo) !== JSON.stringify(inicial);
    const protecao = useProtecaoDoPreenchido({ alterado, onFechar, titulo: "Descartar as mudanças no modelo?", descricao: "O que você mudou no modelo ainda não foi salvo." });

    // Ingressos com venda em alguma sessão (REC-23): calculado uma vez ao abrir, não a cada tecla.
    const comVendas = useMemo(() => {
        const ids = new Set<string>();
        if (!r.venda || criando) return ids;
        for (const s of todasAsSessoes(evento.id, r)) for (const [id, n] of vendidosDaSessao(evento, s, agora)) if (n > 0) ids.add(id);
        return ids;
    }, [evento, r, agora, criando]);

    const erros = useMemo(() => (tentou ? validar(modelo) : new Map<string, string>()), [modelo, tentou]);
    const sessoes = contarSessoes(r);
    const tipos = ingressosDoModelo(modelo).length;
    const totalDeIngressos = sessoes * tipos;
    const acimaDoLimite = totalDeIngressos > LIMITES.ingressos;
    const pertoDoLimite = !acimaDoLimite && totalDeIngressos > LIMITES.ingressos * LIMITES.alerta;

    const mudarGrupo = (id: string, mudanca: Partial<GrupoDoModelo>) => setModelo((m) => m.map((g) => (g.id === id ? { ...g, ...mudanca } : g)));
    const mudarIngresso = (grupoId: string, id: string, mudanca: Partial<IngressoDoModelo>) =>
        setModelo((m) => m.map((g) => (g.id === grupoId ? { ...g, ingressos: g.ingressos.map((t) => (t.id === id ? { ...t, ...mudanca } : t)) } : g)));
    const focarUltimo = (seletor: string) => requestAnimationFrame(() => [...document.querySelectorAll<HTMLInputElement>(seletor)].at(-1)?.focus());

    const gravar = async (novo: GrupoDoModelo[], incluir: boolean) => {
        setGravando(true);
        try {
            if (criando) {
                // Primeiro modelo: entra em toda sessão que ainda não aconteceu, na ordem da agenda.
                const futuras = todasAsSessoes(evento.id, r).filter((s) => s.inicio > agora).length;
                const tarefa = futuras ? novaTarefa("aplicar-modelo", futuras, `Modelo de ingressos aplicado em ${plural(futuras, "sessão", "sessões")}.`) : undefined;
                await gravarRecorrencia(evento.id, (atual) => ({ ...atual, modelo: novo }), tarefa);
            } else {
                const { ajustes, recebem, estoqueNoVendido } = aplicarModelo(evento, novo, incluir, agora);
                const tarefa = recebem.length ? novaTarefa("aplicar-modelo", recebem.length, `Modelo novo aplicado em ${plural(recebem.length, "sessão", "sessões")}.`, recebem) : undefined;
                await gravarRecorrencia(evento.id, (atual) => ({ ...atual, modelo: novo, ajustes }), tarefa);
                if (!tarefa) toast.success("Modelo de ingressos salvo.");
                if (estoqueNoVendido)
                    toast.info(`Em ${plural(estoqueNoVendido, "sessão", "sessões")}, o estoque ficou igual ao que já foi vendido, porque o novo era menor.`);
            }
            onFechar();
        } catch {
            toast.error("Não foi possível salvar o modelo. Tente de novo.");
        } finally {
            setGravando(false);
        }
    };

    const salvar = () => {
        setTentou(true);
        if (validar(modelo).size || acimaDoLimite) {
            requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-erro-modelo]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
            return;
        }
        const novo = modelo.map((g) => ({ ...g, nome: g.nome.trim(), ingressos: g.ingressos.map((t) => ({ ...t, nome: t.nome.trim() })) }));
        if (criando) return void gravar(novo, false);
        const antigos = new Set(ingressosDoModelo(r.modelo).map((t) => t.id));
        const temNovo = ingressosDoModelo(novo).some((t) => !antigos.has(t.id));
        const calculado = impactoDoModelo(evento, novo, agora);
        // Só nome ou grupo mudou: vale em toda sessão na hora, sem perguntar.
        if (!calculado.mudouAlgo && !temNovo) return void gravar(novo, false);
        setIncluirComVendas(false);
        setImpacto(calculado);
    };

    const recebem = impacto ? impacto.semVendas + (incluirComVendas ? impacto.comVendas : 0) : 0;

    return (
        <PainelLateral
            titulo={criando ? "Criar modelo de ingressos" : "Editar modelo de ingressos"}
            subtitulo={`Vale para as ${formatarNumero(sessoes)} sessões. Preço e estoque são de cada sessão.`}
            aoFechar={protecao.pedirParaFechar}
            fechaClicandoFora={protecao.fechaClicandoFora}
            largura="md:max-w-[720px]"
        >
            <SlideoutMenu.Content>
                <div className="flex flex-col gap-8">
                    <AnimatePresence initial={false}>
                        {modelo.map((g, gi) => {
                            const grupoComVendas = g.ingressos.some((t) => comVendas.has(t.id));
                            return (
                                <motion.section
                                    key={g.id}
                                    layout
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={transicao}
                                    aria-label={g.nome || `Grupo ${gi + 1}`}
                                    className="flex flex-col gap-4 overflow-hidden border-t border-secondary pt-6 first:border-t-0 first:pt-0"
                                >
                                    <div className="flex items-start gap-2">
                                        <div className="min-w-0 flex-1" data-erro-modelo={erros.has(`${g.id}:nome`) ? "" : undefined}>
                                            <Input
                                                label="Nome do grupo"
                                                isRequired
                                                placeholder="Ex.: Visitação"
                                                value={g.nome}
                                                onChange={(v) => mudarGrupo(g.id, { nome: v })}
                                                isInvalid={erros.has(`${g.id}:nome`)}
                                                hint={erros.get(`${g.id}:nome`)}
                                                data-nome-grupo
                                            />
                                        </div>
                                        <ButtonUtility
                                            size="sm"
                                            color="tertiary"
                                            icon={Trash01}
                                            tooltip={grupoComVendas ? "Tem vendas: desligue a venda dos ingressos em vez de remover" : "Remover grupo"}
                                            isDisabled={grupoComVendas || modelo.length === 1}
                                            onClick={() => setModelo((m) => m.filter((x) => x.id !== g.id))}
                                            className="mt-7"
                                        />
                                    </div>

                                    <ul className="flex flex-col">
                                        <AnimatePresence initial={false}>
                                            {g.ingressos.map((t) => {
                                                const vendido = comVendas.has(t.id);
                                                return (
                                                    <motion.li
                                                        key={t.id}
                                                        layout
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: "auto" }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={transicao}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="flex flex-col gap-4 border-l-2 border-secondary py-3 pl-4">
                                                            <div className="flex items-start gap-2">
                                                                <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-[1fr_11rem]">
                                                                    <div data-erro-modelo={erros.has(`${t.id}:nome`) ? "" : undefined}>
                                                                        <Input
                                                                            label="Nome do ingresso"
                                                                            isRequired
                                                                            placeholder="Ex.: Inteira"
                                                                            value={t.nome}
                                                                            onChange={(v) => mudarIngresso(g.id, t.id, { nome: v })}
                                                                            isInvalid={erros.has(`${t.id}:nome`)}
                                                                            hint={erros.get(`${t.id}:nome`)}
                                                                            data-nome-ingresso
                                                                        />
                                                                    </div>
                                                                    <Select
                                                                        label="Tipo"
                                                                        items={TIPOS}
                                                                        selectedKey={t.beneficio ?? "inteira"}
                                                                        onSelectionChange={(k) => mudarIngresso(g.id, t.id, { beneficio: k as Beneficio })}
                                                                    >
                                                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                                                    </Select>
                                                                </div>
                                                                <ButtonUtility
                                                                    size="sm"
                                                                    color="tertiary"
                                                                    icon={Trash01}
                                                                    tooltip={vendido ? "Tem vendas: desligue a venda em vez de remover" : "Remover ingresso"}
                                                                    isDisabled={vendido}
                                                                    onClick={() => mudarGrupo(g.id, { ingressos: g.ingressos.filter((x) => x.id !== t.id) })}
                                                                    className="mt-7"
                                                                />
                                                            </div>
                                                            <div className="grid grid-cols-1 gap-4 pr-10 sm:grid-cols-3">
                                                                <CampoPreco label="Preço" valor={t.preco} onChange={(v) => mudarIngresso(g.id, t.id, { preco: v })} hint={t.preco ? undefined : "Gratuito"} />
                                                                <div data-erro-modelo={erros.has(`${t.id}:estoque`) ? "" : undefined}>
                                                                    <CampoNumero
                                                                        label="Estoque por sessão"
                                                                        isRequired
                                                                        valor={t.estoque}
                                                                        minimo={0}
                                                                        onChange={(v) => mudarIngresso(g.id, t.id, { estoque: v ?? 0 })}
                                                                        isInvalid={erros.has(`${t.id}:estoque`)}
                                                                        hint={erros.get(`${t.id}:estoque`)}
                                                                    />
                                                                </div>
                                                                <div data-erro-modelo={erros.has(`${t.id}:limite`) ? "" : undefined}>
                                                                    <CampoNumero
                                                                        label="Máximo por pedido"
                                                                        vazio
                                                                        placeholder="Sem limite"
                                                                        valor={t.limitePorPedido ?? undefined}
                                                                        minimo={1}
                                                                        onChange={(v) => mudarIngresso(g.id, t.id, { limitePorPedido: v ?? null })}
                                                                        isInvalid={erros.has(`${t.id}:limite`)}
                                                                        hint={erros.get(`${t.id}:limite`)}
                                                                    />
                                                                </div>
                                                            </div>
                                                            <Toggle
                                                                size="sm"
                                                                label="À venda nas sessões"
                                                                hint={t.ativo ? undefined : "Não vende em nenhuma sessão, a não ser nas que você ligar uma a uma."}
                                                                isSelected={t.ativo}
                                                                onChange={(v) => mudarIngresso(g.id, t.id, { ativo: v })}
                                                            />
                                                        </div>
                                                    </motion.li>
                                                );
                                            })}
                                        </AnimatePresence>
                                    </ul>
                                    {erros.has(`${g.id}:ingressos`) && (
                                        <p data-erro-modelo="" className="text-sm text-error-primary">
                                            {erros.get(`${g.id}:ingressos`)}
                                        </p>
                                    )}
                                    <div>
                                        <Button
                                            color="link-color"
                                            size="sm"
                                            iconLeading={Plus}
                                            onClick={() => {
                                                mudarGrupo(g.id, { ingressos: [...g.ingressos, ingressoNovo()] });
                                                focarUltimo("[data-nome-ingresso]");
                                            }}
                                        >
                                            Adicionar ingresso
                                        </Button>
                                    </div>
                                </motion.section>
                            );
                        })}
                    </AnimatePresence>
                    <div className="border-t border-secondary pt-6">
                        <Button
                            color="secondary"
                            size="sm"
                            iconLeading={Plus}
                            onClick={() => {
                                setModelo((m) => [...m, grupoNovo()]);
                                focarUltimo("[data-nome-grupo]");
                            }}
                        >
                            Adicionar grupo
                        </Button>
                    </div>
                </div>
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="mt-auto flex flex-col gap-3">
                {/* O total passa pelo limite antes de salvar, nunca depois (REC-30). */}
                <p
                    data-erro-modelo={acimaDoLimite && tentou ? "" : undefined}
                    className={acimaDoLimite ? "text-sm text-error-primary" : pertoDoLimite ? "text-sm text-warning-primary" : "text-sm text-tertiary"}
                >
                    {acimaDoLimite
                        ? `São ${formatarNumero(totalDeIngressos)} ingressos (${formatarNumero(sessoes)} sessões com ${tipos} cada), acima do limite de ${formatarNumero(LIMITES.ingressos)} por evento. Tire ingressos do modelo.`
                        : `${formatarNumero(totalDeIngressos)} ingressos no evento, de ${formatarNumero(LIMITES.ingressos)} possíveis.${pertoDoLimite ? " Está perto do limite." : ""}`}
                </p>
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Button color="secondary" size="md" onClick={protecao.pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="md" onClick={salvar} isLoading={gravando && !impacto} showTextWhileLoading>
                        {criando ? "Criar modelo" : "Salvar modelo"}
                    </Button>
                </div>
            </SlideoutMenu.Footer>
            {protecao.confirmacao}

            <ModalDeConfirmacao
                aberto={!!impacto}
                titulo="Aplicar o modelo novo?"
                icone={RefreshCcw01}
                confirmar={recebem ? `Aplicar em ${plural(recebem, "sessão", "sessões")}` : "Salvar modelo"}
                carregando={gravando}
                onFechar={() => setImpacto(null)}
                onConfirmar={() => {
                    const novo = modelo.map((g) => ({ ...g, nome: g.nome.trim(), ingressos: g.ingressos.map((t) => ({ ...t, nome: t.nome.trim() })) }));
                    void gravar(novo, incluirComVendas).then(() => setImpacto(null));
                }}
                descricao={
                    impacto && (
                        <div className="flex flex-col gap-3">
                            <p>
                                {impacto.semVendas
                                    ? `${plural(impacto.semVendas, "sessão futura sem vendas recebe", "sessões futuras sem vendas recebem")} a mudança.`
                                    : "Nenhuma sessão futura sem vendas recebe a mudança."}
                            </p>
                            {impacto.comVendas > 0 && (
                                <Checkbox
                                    isSelected={incluirComVendas}
                                    onChange={setIncluirComVendas}
                                    label={`Incluir as ${plural(impacto.comVendas, "sessão", "sessões")} com vendas`}
                                    hint="O preço novo vale só para as próximas vendas. O estoque nunca fica abaixo do que já foi vendido."
                                />
                            )}
                            {impacto.personalizadas > 0 && (
                                <p>{plural(impacto.personalizadas, "sessão tem valor próprio no que mudou e o mantém", "sessões têm valor próprio no que mudou e o mantêm")}.</p>
                            )}
                            {impacto.realizadas > 0 && <p>Sessões realizadas não mudam.</p>}
                        </div>
                    )
                }
            />
        </PainelLateral>
    );
}
