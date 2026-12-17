import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Copy01, DotsVertical, Edit01, Eye, Package, Plus } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Toggle } from "@/components/base/toggle/toggle";
import {
    dataLongaDoPacote,
    jogosRestantes,
    multieventosEncerrado,
    pacotesDoMultieventos,
    resumoDaQuantidade,
    faixasDoDesconto,
    resumoDoDesconto,
    rotuloDoPublico,
    segueComRestantes,
    situacaoDoPacote,
    ultimoJogo,
} from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { ListaDaTabela } from "../../relatorios/components/TabelaLista";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, VazioDaTabela } from "../../components/tabela";
import { useAcoesDoPacote } from "../components/acoes-do-pacote";
import { Aviso } from "../components/aviso";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { SeloDeSituacao } from "../components/selo-de-situacao";
import { rotaDoPacote, useMultieventosDaRota } from "../data/plataforma";
import { cx } from "@/utils/cx";

/*
 * Pacotes do pacote multieventos (PMV-05, PMV-40 a PMV-46): a tabela com Ligado, Pacote, Público,
 * Jogos por compra, Desconto, Situação (com o motivo) e Vendidos; o aviso dos pacotes parados; e
 * "Novo pacote". Encerrado é só consulta: sem ligar, editar ou duplicar.
 */

const T = {
    titulo: "Pacotes",
    vigente: (n: number, data: string, faltam: number) => `${n} jogos, vigente até ${data} (último jogo). ${faltam === 1 ? "Falta 1 jogo" : `Faltam ${faltam} jogos`}.`,
    encerrado: (n: number, data: string) => `${n} jogos, encerrado em ${data}.`,
    novo: "Novo pacote",
    novoSelo: "Novo",
    parados: (n: number) => (n === 1 ? "1 pacote parou de vender" : `${n} pacotes pararam de vender`),
    vazio: "Nenhum pacote ainda",
    vazioDica: "Crie as opções que o torcedor vai comprar, como 5 jogos de Inteira ou 10 jogos para Sócio Ouro.",
    lista: "Pacotes",
    apoioDoCelular: (quantidade: string, desconto: string) => `${quantidade}, ${desconto}`,
    vendidosNoCelular: (n: string) => `${n} vendidos`,
    colunas: { ligado: "Ligado", pacote: "Pacote", publico: "Público", jogos: "Jogos por compra", desconto: "Desconto", situacao: "Situação", vendidos: "Vendidos" },
    apoio: (ingressos: number, jogos: number) => `${ingressos} ingressos em ${jogos} jogos`,
    restantes: "segue com os restantes",
    ligar: (nome: string) => `Pacote ${nome} desligado. Ligar`,
    desligar: (nome: string) => `Pacote ${nome} ligado. Desligar`,
    acoes: (nome: string) => `Ações do pacote ${nome}`,
    verDetalhes: "Ver detalhes",
    editar: "Editar",
    duplicar: "Duplicar",
};

export function PacotesDoMultieventos() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const navegar = useNavigate();
    const acoes = useAcoesDoPacote();
    // Pacote recém-criado (PMV-32): a linha chega em destaque, a tela rola até ela e o destaque some sozinho.
    const pacoteNovo = (useLocation().state as { pacoteNovo?: string } | null)?.pacoteNovo;
    const [realce, setRealce] = useState(pacoteNovo);
    useEffect(() => {
        if (!pacoteNovo) return;
        setRealce(pacoteNovo);
        const alvo = [...document.querySelectorAll<HTMLElement>("[data-pacote-novo]")].find((e) => e.offsetParent);
        alvo?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        const t = window.setTimeout(() => setRealce(undefined), 4000);
        return () => window.clearTimeout(t);
    }, [pacoteNovo]);
    if (!m) return null;
    const encerrado = multieventosEncerrado(m);
    const ultimo = ultimoJogo(m);
    const pacotes = pacotesDoMultieventos(E, m).map((p) => ({ p, s: situacaoDoPacote(E, p) }));
    const parados = encerrado ? [] : pacotes.filter((x) => x.s.id === "parado");
    const novo = () => navegar(`/backstage/pacotes/${m.id}/pacotes/novo`);

    return (
        <MolduraDoMultieventos multieventos={m} atual="pacotes">
            <CabecalhoDaPagina
                titulo={T.titulo}
                subtitulo={ultimo ? (encerrado ? T.encerrado(m.jogos.length, dataLongaDoPacote(ultimo.data)) : T.vigente(m.jogos.length, dataLongaDoPacote(ultimo.data), jogosRestantes(m))) : undefined}
                acoes={
                    !encerrado &&
                    pacotes.length > 0 && (
                        <Button size="md" iconLeading={Plus} onClick={novo}>
                            {T.novo}
                        </Button>
                    )
                }
            />

            {parados.length > 0 && (
                <Aviso tom="alerta" titulo={T.parados(parados.length)}>
                    <ul className="flex flex-col gap-1">
                        {parados.map(({ p, s }) => (
                            <li key={p.id}>
                                <Button color="link-color" size="sm" onClick={() => navegar(rotaDoPacote(m.id, p.id))}>
                                    {p.nome}
                                </Button>
                                : {s.motivo}
                            </li>
                        ))}
                    </ul>
                </Aviso>
            )}

            <CartaoDaTabela>
                {pacotes.length > 0 && (
                    // Celular: tabela-lista (UI-MOB-005). O toque abre o detalhe, com todas as colunas e o liga e desliga.
                    <ListaDaTabela
                        rotulo={T.lista}
                        itens={pacotes}
                        chave={({ p }) => p.id}
                        titulo={({ p }) => p.nome}
                        apoio={({ p }) => T.apoioDoCelular(resumoDaQuantidade(p), resumoDoDesconto(p))}
                        destaque={({ p, s }) => (
                            <>
                                {p.id === pacoteNovo && (
                                    <span data-pacote-novo>
                                        <Badge size="sm" color="brand" type="pill-color">
                                            {T.novoSelo}
                                        </Badge>
                                    </span>
                                )}
                                <SeloDeSituacao situacao={s} comMotivo={false} />
                                <span className="text-xs text-tertiary">{T.vendidosNoCelular(p.vendidos.toLocaleString("pt-BR"))}</span>
                            </>
                        )}
                        onAbrir={({ p }) => navegar(rotaDoPacote(m.id, p.id))}
                    />
                )}
                {!pacotes.length ? (
                    <VazioDaTabela
                        icone={Package}
                        titulo={T.vazio}
                        texto={T.vazioDica}
                        acao={
                            !encerrado && (
                                <Button iconLeading={Plus} onClick={novo}>
                                    {T.novo}
                                </Button>
                            )
                        }
                    />
                ) : (
                    <div className="max-md:hidden">
                        <CabecalhoDaTabela>
                            {!encerrado && <span className="w-12 shrink-0">{T.colunas.ligado}</span>}
                            <span className="min-w-0 flex-[2]">{T.colunas.pacote}</span>
                            <span className="w-28 shrink-0">{T.colunas.publico}</span>
                            <span className="w-28 shrink-0">{T.colunas.jogos}</span>
                            <span className="w-36 shrink-0">{T.colunas.desconto}</span>
                            <span className="min-w-0 flex-[1.5]">{T.colunas.situacao}</span>
                            <span className="w-20 shrink-0 text-right">{T.colunas.vendidos}</span>
                            <span className="w-9 shrink-0" />
                        </CabecalhoDaTabela>
                        <ul className="divide-y divide-secondary">
                            {pacotes.map(({ p, s }) => (
                                <LinhaDaTabela key={p.id} interativa className={cx("flex-wrap transition-colors duration-700 @min-[44rem]:flex-nowrap", p.id === realce && "bg-brand-primary_alt")}>
                                    {!encerrado && (
                                        <div className="w-12 shrink-0">
                                            <Toggle
                                                size="sm"
                                                isSelected={p.ativo}
                                                aria-label={p.ativo ? T.desligar(p.nome) : T.ligar(p.nome)}
                                                onChange={(v) => (v ? acoes.ligar(p) : acoes.pedirParaDesligar(p))}
                                            />
                                        </div>
                                    )}
                                    {/* O nome inteiro, quebrando linha: truncado, "Todos os jogos · I…" não dizia qual pacote era. */}
                                    <button type="button" onClick={() => navegar(rotaDoPacote(m.id, p.id))} className="flex min-w-0 flex-[2] cursor-pointer flex-col rounded-md text-left outline-focus-ring focus-visible:outline-2">
                                        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold break-words text-primary" data-pacote-novo={p.id === pacoteNovo || undefined}>
                                            {p.nome}
                                            {p.id === pacoteNovo && (
                                                <Badge size="sm" color="brand" type="pill-color">
                                                    {T.novoSelo}
                                                </Badge>
                                            )}
                                        </span>
                                        <span className="text-sm text-tertiary">{T.apoio(p.ingressos.length, p.jogos.length)}</span>
                                    </button>
                                    <Celula rotulo={T.colunas.publico} className="w-full shrink-0 @min-[44rem]:w-28">
                                        {rotuloDoPublico(p)}
                                    </Celula>
                                    <Celula rotulo={T.colunas.jogos} className="w-full shrink-0 @min-[44rem]:w-28">
                                        {resumoDaQuantidade(p)}
                                        {segueComRestantes(p) && <span className="block text-xs text-tertiary">{T.restantes}</span>}
                                    </Celula>
                                    <Celula rotulo={T.colunas.desconto} className="w-full shrink-0 @min-[44rem]:w-36">
                                        {faixasDoDesconto(p).map((f) => (
                                            <span key={f} className="block whitespace-nowrap">
                                                {f}
                                            </span>
                                        ))}
                                    </Celula>
                                    <div className="w-full min-w-0 @min-[44rem]:w-auto @min-[44rem]:flex-[1.5]">
                                        <SeloDeSituacao situacao={s} />
                                    </div>
                                    <Celula rotulo={T.colunas.vendidos} numero className="shrink-0 @min-[44rem]:w-20">
                                        {p.vendidos.toLocaleString("pt-BR")}
                                    </Celula>
                                    <div className="w-9 shrink-0">
                                        <Dropdown.Root>
                                            <ButtonUtility size="sm" color="tertiary" icon={DotsVertical} tooltip={T.acoes(p.nome)} />
                                            <Dropdown.Popover className="w-44" placement="bottom end">
                                                <Dropdown.Menu>
                                                    <Dropdown.Item id="ver" icon={Eye} label={T.verDetalhes} onAction={() => navegar(rotaDoPacote(m.id, p.id))} />
                                                    {!encerrado && <Dropdown.Item id="editar" icon={Edit01} label={T.editar} onAction={() => navegar(`${rotaDoPacote(m.id, p.id)}/editar`)} />}
                                                    {!encerrado && <Dropdown.Item id="duplicar" icon={Copy01} label={T.duplicar} onAction={() => acoes.duplicar(p)} />}
                                                </Dropdown.Menu>
                                            </Dropdown.Popover>
                                        </Dropdown.Root>
                                    </div>
                                </LinhaDaTabela>
                            ))}
                        </ul>
                    </div>
                )}
            </CartaoDaTabela>
            {acoes.modal}
        </MolduraDoMultieventos>
    );
}
