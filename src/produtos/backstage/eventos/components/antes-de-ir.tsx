import type { AntesDeIr, RespostaAntesDeIr } from "@/plataforma";
import { Dialog, Modal, ModalOverlay, SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SeletorDeHora } from "../../components/campos-de-data-e-hora";
import {
    type ContextoAntesDeIr,
    type DetalheDaOpcao,
    type ItemDaPagina,
    type PerguntaAntesDeIr,
    type TemaAntesDeIr,
    NAO_INFORMAR,
    TEMAS,
    detalheValido,
    itensDaPagina,
    opcaoComDetalhe,
    respondida,
} from "../data/antes-de-ir";
import { PilulasDeEscolha, PilulasDeVarias } from "./escolhas-da-ficha";
import { Surgir } from "./movimento";

/*
 * As perguntas do "Antes de ir" (EVT-223) nas pílulas da ficha: uma resposta é um toque, e a última pílula de cada
 * pergunta é o "Não informar". O que a opção pede a mais (a hora, o perfil, o texto) desliza embaixo dela. A hora dos
 * portões é o campo de hora direto, com o "Não informar" ao lado: um horário é a própria resposta.
 */

const ESCAPE = { id: NAO_INFORMAR, label: "Não informar" };

const ERRO_DO_DETALHE: Record<DetalheDaOpcao, string> = {
    hora: "Use o formato 00:00.",
    email: "Use um e-mail válido.",
    whatsapp: "Use o DDD e o número.",
    instagram: "Use o @ do perfil.",
    texto: "Escreva o que é.",
};

export function RespostaDaPergunta({
    pergunta: p,
    resposta,
    ctx,
    onChange,
    mostrarErro,
}: {
    pergunta: PerguntaAntesDeIr;
    resposta: RespostaAntesDeIr | undefined;
    ctx: ContextoAntesDeIr;
    onChange: (r: RespostaAntesDeIr) => void;
    mostrarErro: boolean;
}) {
    const opcoes = p.opcoes(ctx);
    const marcadas = resposta?.opcoes ?? [];
    const comDetalhe = opcaoComDetalhe(p, resposta, ctx);
    const ok = respondida(p, resposta, ctx);
    // Sem nada escolhido, o erro é das pílulas; escolhida a opção, o que falta é o detalhe dela.
    const semEscolha = mostrarErro && !ok && !marcadas.some((id) => id === NAO_INFORMAR || opcoes.some((o) => o.id === id));
    const detalheErrado = mostrarErro && !ok && !semEscolha && !!comDetalhe?.detalhe;

    if (p.soHora) {
        const naoInformar = marcadas.includes(NAO_INFORMAR);
        return (
            <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <SeletorDeHora
                        label={p.rotulo}
                        rotuloOculto
                        valor={naoInformar ? "" : (resposta?.detalhe ?? "")}
                        onChange={(v) => onChange(v ? { opcoes: ["horario"], detalhe: v } : { opcoes: [] })}
                        isInvalid={semEscolha || (mostrarErro && !naoInformar && !!resposta?.detalhe && !detalheValido("hora", resposta.detalhe))}
                        className="w-32"
                    />
                    <PilulasDeEscolha rotulo={`${p.rotulo}: não informar`} opcoes={[ESCAPE]} valor={naoInformar ? NAO_INFORMAR : ""} onChange={() => onChange({ opcoes: [NAO_INFORMAR] })} isInvalid={semEscolha} />
                </div>
                {semEscolha && <p className="text-sm text-error-primary">Informe o horário ou escolha não informar.</p>}
            </div>
        );
    }

    const comEscape = p.semEscape ? opcoes : [...opcoes, ESCAPE];
    return (
        <div className="flex flex-col gap-3">
            {p.varias ? (
                <PilulasDeVarias
                    rotulo={p.rotulo}
                    opcoes={comEscape}
                    valor={marcadas}
                    maximo={comEscape.length}
                    // "Não informar" não divide lugar com uma resposta: marcar um tira o outro.
                    onChange={(ids) => {
                        const novo = ids.find((id) => !marcadas.includes(id));
                        const proximas = novo === NAO_INFORMAR ? [NAO_INFORMAR] : ids.filter((id) => id !== NAO_INFORMAR);
                        const detalheFica = proximas.some((id) => opcoes.find((o) => o.id === id)?.detalhe);
                        onChange({ opcoes: proximas, detalhe: detalheFica ? resposta?.detalhe : undefined });
                    }}
                    isInvalid={semEscolha}
                />
            ) : (
                <PilulasDeEscolha
                    rotulo={p.rotulo}
                    opcoes={comEscape}
                    valor={marcadas[0] ?? ""}
                    // Trocar de opção zera o detalhe: a hora de uma não vira o perfil de outra.
                    onChange={(id) => onChange({ opcoes: [id], detalhe: id === marcadas[0] ? resposta?.detalhe : undefined })}
                    isInvalid={semEscolha}
                />
            )}
            {semEscolha && <p className="text-sm text-error-primary">{p.semEscape ? "Escolha uma opção." : "Escolha uma opção ou não informar."}</p>}
            <Surgir visivel={!!comDetalhe}>
                {comDetalhe?.detalhe === "hora" ? (
                    // O rótulo só para o leitor de tela: a linha já diz de que hora se trata ("Entrada permitida até").
                    <SeletorDeHora
                        label={comDetalhe.rotuloDoDetalhe ?? "Horário"}
                        rotuloOculto
                        valor={resposta?.detalhe ?? ""}
                        onChange={(v) => onChange({ opcoes: marcadas, detalhe: v })}
                        isInvalid={detalheErrado}
                        hint={detalheErrado ? ERRO_DO_DETALHE.hora : undefined}
                        className="w-40"
                    />
                ) : comDetalhe ? (
                    <div className="max-w-md">
                        <Input
                            label={comDetalhe.rotuloDoDetalhe ?? comDetalhe.label}
                            placeholder={comDetalhe.placeholder}
                            type={comDetalhe.detalhe === "email" ? "email" : comDetalhe.detalhe === "whatsapp" ? "tel" : "text"}
                            value={resposta?.detalhe ?? ""}
                            onChange={(v) => onChange({ opcoes: marcadas, detalhe: v })}
                            isInvalid={detalheErrado}
                            hint={detalheErrado ? ERRO_DO_DETALHE[comDetalhe.detalhe!] : undefined}
                        />
                    </div>
                ) : null}
            </Surgir>
        </div>
    );
}

/* ---------------- o bloco na página do evento ---------------- */

/** O que o formulário já tem e o bloco mostra sem perguntar de novo. */
export interface DerivadosDoBloco {
    endereco?: string;
    /** `HH:mm`, só quando o evento tem um fim só (sem sessões). */
    termino?: string;
    classificacao: string;
}

const ORDEM_DOS_TEMAS: TemaAntesDeIr[] = ["horarios", "acesso", "publico", "regras", "contato"];

/**
 * O "Antes de ir" como a página do evento mostraria, no desenho do esboço do Fran: os destaques no topo (portões,
 * entrada até, término, classificação e acesso) e, embaixo, os itens por tema. Só o que foi respondido; o "Não
 * informar" fica de fora. O endereço, o término e a faixa etária vêm do Onde, do Quando e da Idade mínima.
 */
export function BlocoAntesDeIr({ respostas, ctx, derivados }: { respostas: AntesDeIr; ctx: ContextoAntesDeIr; derivados: DerivadosDoBloco }) {
    const itens = itensDaPagina(respostas, ctx);
    const doId = (id: string) => itens.find((i) => i.id === id);
    const destaques = [
        { titulo: "Abertura dos portões", valor: doId("portoes")?.destaque },
        { titulo: "Entrada permitida até", valor: doId("limite")?.destaque },
        { titulo: "Término previsto", valor: derivados.termino },
        { titulo: "Classificação", valor: derivados.classificacao },
        { titulo: "Acesso", valor: doId("acesso")?.destaque },
    ].filter((d): d is { titulo: string; valor: string } => !!d.valor);

    const derivadosPorTema: Partial<Record<TemaAntesDeIr, { antes?: ItemDaPagina[]; depois?: ItemDaPagina[] }>> = {
        horarios: { depois: derivados.termino ? [{ id: "termino", titulo: "Término previsto", frase: derivados.termino, tema: "horarios" }] : [] },
        acesso: { antes: derivados.endereco ? [{ id: "endereco", titulo: "Endereço", frase: derivados.endereco, tema: "acesso" }] : [] },
        publico: {
            antes: [
                {
                    id: "faixa",
                    titulo: "Faixa etária",
                    frase: ctx.idadeMinima === "0" ? "Livre para todas as idades." : `Proibido para menores de ${ctx.idadeMinima} anos.`,
                    tema: "publico",
                },
            ],
        },
    };
    const temas = ORDEM_DOS_TEMAS.map((t) => ({
        tema: t,
        itens: [...(derivadosPorTema[t]?.antes ?? []), ...itens.filter((i) => i.tema === t), ...(derivadosPorTema[t]?.depois ?? [])],
    })).filter((t) => t.itens.length > 0);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-brand-secondary">Antes de ir</p>
                <h3 className="text-display-xs font-semibold text-primary">Tudo o que você precisa saber</h3>
            </div>
            {destaques.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {destaques.map((d) => (
                        // Escuros no esboço do Fran; aqui no cinza do DS, que acompanha o tema sem inverter o branco no escuro.
                        <div key={d.titulo} className="flex flex-col gap-1 rounded-xl bg-secondary p-4">
                            <span className="text-sm text-tertiary">{d.titulo}</span>
                            <span className="text-lg font-semibold text-primary">{d.valor}</span>
                        </div>
                    ))}
                </div>
            )}
            {temas.map((t) => (
                <section key={t.tema} className="flex flex-col gap-4">
                    <h4 className="text-md font-semibold text-primary">{TEMAS[t.tema]}</h4>
                    <dl className="flex flex-col gap-4">
                        {t.itens.map((i) => (
                            <div key={i.id} className="flex flex-col gap-1">
                                <dt className="text-sm font-semibold text-secondary">{i.titulo}</dt>
                                <dd className="text-sm text-tertiary">
                                    {i.etiquetas?.length ? (
                                        <span className="flex flex-wrap gap-1.5 pt-0.5">
                                            {i.etiquetas.map((e) => (
                                                <Badge key={e} color="gray" size="md">
                                                    {e}
                                                </Badge>
                                            ))}
                                        </span>
                                    ) : (
                                        i.frase
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            ))}
        </div>
    );
}

/**
 * A prévia do bloco num slideout, aberta pelo "Ver na página" da seção: quem responde vê o que vai para a página e
 * que o "Não informar" some dela. O slideout é o padrão do Backstage para conferir sem sair do formulário.
 */
export function PreviaAntesDeIr({
    aberto,
    onFechar,
    respostas,
    ctx,
    derivados,
}: {
    aberto: boolean;
    onFechar: () => void;
    respostas: AntesDeIr;
    ctx: ContextoAntesDeIr;
    derivados: DerivadosDoBloco;
}) {
    return (
        <ModalOverlay isOpen={aberto} onOpenChange={(a) => !a && onFechar()} isDismissable>
            <Modal className="max-w-[640px]">
                <Dialog aria-labelledby="titulo-previa-antes-de-ir">
                    <SlideoutMenu.Header onClose={onFechar} className="flex flex-col gap-1 pr-14 pb-5 md:pr-16">
                        <h2 id="titulo-previa-antes-de-ir" className="text-lg font-semibold text-primary">
                            Na página do evento
                        </h2>
                        <p className="text-sm text-tertiary">O que você não informar fica de fora.</p>
                    </SlideoutMenu.Header>
                    <SlideoutMenu.Content className="pb-6">
                        <BlocoAntesDeIr respostas={respostas} ctx={ctx} derivados={derivados} />
                    </SlideoutMenu.Content>
                    <SlideoutMenu.Footer className="mt-auto flex justify-end">
                        <Button color="secondary" size="md" onClick={onFechar}>
                            Fechar
                        </Button>
                    </SlideoutMenu.Footer>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
