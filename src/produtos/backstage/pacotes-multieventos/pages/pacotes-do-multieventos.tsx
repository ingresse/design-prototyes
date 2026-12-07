import { useNavigate } from "react-router";
import { Copy01, DotsVertical, Edit01, Eye, Package, Plus } from "@untitledui/icons";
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
    resumoDoDesconto,
    rotuloDoPublico,
    segueComRestantes,
    situacaoDoPacote,
    ultimoJogo,
} from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { useAcoesDoPacote } from "../components/acoes-do-pacote";
import { Aviso } from "../components/aviso";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { SeloDeSituacao } from "../components/selo-de-situacao";
import { rotaDoPacote, useMultieventosDaRota } from "../data/plataforma";

/*
 * Pacotes do pacote multieventos (PMV-05, PMV-40 a PMV-46): a tabela com Ligado, Pacote, Público,
 * Jogos por compra, Desconto, Situação (com o motivo) e Vendidos; o aviso dos pacotes parados; e
 * "Novo pacote". Encerrado é só consulta: sem ligar, editar ou duplicar.
 */

const T = {
    titulo: "Pacotes",
    vigente: (n: number, data: string, faltam: number) => `${n} jogos · vigente até ${data} (último jogo) · faltam ${faltam} ${faltam === 1 ? "jogo" : "jogos"}`,
    encerrado: (n: number, data: string) => `${n} jogos · encerrado em ${data}`,
    novo: "Novo pacote",
    parados: (n: number) => (n === 1 ? "1 pacote parou de vender" : `${n} pacotes pararam de vender`),
    vazio: "Nenhum pacote ainda",
    vazioDica: "Crie as opções que o torcedor vai comprar. Ex.: 5 jogos · Inteira, 10 jogos · Sócio Ouro.",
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
                    !encerrado && (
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
                    <>
                        <CabecalhoDaTabela>
                            {!encerrado && <span className="w-14 shrink-0">{T.colunas.ligado}</span>}
                            <span className="min-w-0 flex-[2]">{T.colunas.pacote}</span>
                            <span className="w-32 shrink-0">{T.colunas.publico}</span>
                            <span className="w-32 shrink-0">{T.colunas.jogos}</span>
                            <span className="w-44 shrink-0">{T.colunas.desconto}</span>
                            <span className="min-w-0 flex-[1.5]">{T.colunas.situacao}</span>
                            <span className="w-20 shrink-0 text-right">{T.colunas.vendidos}</span>
                            <span className="w-9 shrink-0" />
                        </CabecalhoDaTabela>
                        <ul className="divide-y divide-secondary">
                            {pacotes.map(({ p, s }) => (
                                <LinhaDaTabela key={p.id} interativa className="flex-wrap @min-[44rem]:flex-nowrap">
                                    {!encerrado && (
                                        <div className="w-14 shrink-0">
                                            <Toggle
                                                size="sm"
                                                isSelected={p.ativo}
                                                aria-label={p.ativo ? T.desligar(p.nome) : T.ligar(p.nome)}
                                                onChange={(v) => (v ? acoes.ligar(p) : acoes.pedirParaDesligar(p))}
                                            />
                                        </div>
                                    )}
                                    <button type="button" onClick={() => navegar(rotaDoPacote(m.id, p.id))} className="min-w-0 flex-[2] cursor-pointer rounded-md text-left outline-focus-ring focus-visible:outline-2">
                                        <TituloDaLinha titulo={p.nome} apoio={T.apoio(p.ingressos.length, p.jogos.length)} />
                                    </button>
                                    <Celula rotulo={T.colunas.publico} className="w-full shrink-0 @min-[44rem]:w-32">
                                        {rotuloDoPublico(p)}
                                    </Celula>
                                    <Celula rotulo={T.colunas.jogos} className="w-full shrink-0 @min-[44rem]:w-32">
                                        {resumoDaQuantidade(p)}
                                        {segueComRestantes(p) && <span className="block text-xs text-tertiary">{T.restantes}</span>}
                                    </Celula>
                                    <Celula rotulo={T.colunas.desconto} className="w-full shrink-0 @min-[44rem]:w-44">
                                        {resumoDoDesconto(p)}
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
                        {!encerrado && (
                            <div className="border-t border-secondary px-5 py-3 md:px-6">
                                <Button color="link-color" size="sm" iconLeading={Plus} onClick={novo}>
                                    {T.novo}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </CartaoDaTabela>
            {acoes.modal}
        </MolduraDoMultieventos>
    );
}
