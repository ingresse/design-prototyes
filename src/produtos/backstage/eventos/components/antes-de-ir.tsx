import type { AntesDeIr, RespostaAntesDeIr } from "@/plataforma";
import { Dialog, Modal, ModalOverlay, SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { useRef } from "react";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { SeletorDeHora } from "../../components/campos-de-data-e-hora";
import {
    type ContextoAntesDeIr,
    type DetalheDaOpcao,
    type ItemDaPagina,
    type PerguntaAntesDeIr,
    type TemaAntesDeIr,
    DO_CAMPO,
    NAO_INFORMAR,
    TEMAS,
    contatoReconhecido,
    detalheValido,
    itensDaPagina,
    opcaoComDetalhe,
    respondida,
    rotuloDaPergunta,
} from "../data/antes-de-ir";
import { PilulasDeUma, PilulasDeVarias } from "./escolhas-da-ficha";
import { Surgir } from "./movimento";

/*
 * As perguntas do "Antes de ir" (EVT-223) nas pílulas da ficha: uma resposta é um toque. O que a opção pede a mais (o
 * texto dos "Outros") desliza embaixo dela. A hora e o contato são o próprio campo, com as opções ao lado.
 *
 * Opcionais desde o critique de 21/12/2026 com o Wander ("deixar em branco e não informar é a mesma coisa"): saiu a
 * pílula "Não informar" e o erro de pergunta sem resposta. Escolha única desmarca com outro toque (`PilulasDeUma`). Só
 * erra o que foi começado e está errado. Uma resposta antiga com "Não informar" aparece em branco.
 */

// const ESCAPE = { id: NAO_INFORMAR, label: "Não informar" };  (a última pílula de cada pergunta, até 21/12/2026)

const ERRO_DO_DETALHE: Record<DetalheDaOpcao, string> = {
    hora: "Use o formato 00:00.",
    // Até 21/12/2026, um por tipo: "Use um e-mail válido.", "Use o DDD e o número.", "Use o @ do perfil.".
    contato: "Use o @ do perfil, um e-mail ou o WhatsApp com DDD.",
    texto: "Escreva o que é.",
};

// const FALTA_NO_CAMPO = { hora: "Informe o horário", contato: "Informe um contato" } as const;  (até as perguntas ficarem opcionais)

export function RespostaDaPergunta({
    pergunta: p,
    resposta,
    ctx,
    onChange,
    mostrarErro,
    rotuladoPor,
}: {
    pergunta: PerguntaAntesDeIr;
    resposta: RespostaAntesDeIr | undefined;
    ctx: ContextoAntesDeIr;
    onChange: (r: RespostaAntesDeIr) => void;
    mostrarErro: boolean;
    /** O id do rótulo visível da linha, quando há. */
    rotuladoPor?: string;
}) {
    const opcoes = p.opcoes(ctx);
    const rotulo = rotuloDaPergunta(p, ctx);
    const marcadas = (resposta?.opcoes ?? []).filter((id) => id !== NAO_INFORMAR);
    const comDetalhe = opcaoComDetalhe(p, resposta, ctx);
    const ok = respondida(p, resposta, ctx);
    // Em branco não é erro; escolhida a opção, o que pode faltar é o detalhe dela.
    const detalheErrado = mostrarErro && !ok && marcadas.length > 0 && !!comDetalhe?.detalhe;
    // Marcar uma opção que pede texto (os "Outros") leva o cursor direto ao campo dele (22/12/2026): o campo aparece
    // porque a pessoa vai escrever, e tocar nele de novo era um clique a mais.
    const detalheRef = useRef<HTMLDivElement>(null);
    const focarNoDetalhe = () =>
        requestAnimationFrame(() => requestAnimationFrame(() => detalheRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true })));

    // Sim ou não (o documento, 22/12/2026): o checkbox com a frase, no lugar da pílula sozinha.
    if (p.simOuNao && opcoes[0]) {
        const id = opcoes[0].id;
        return (
            <Checkbox
                label={typeof p.simOuNao.rotulo === "function" ? p.simOuNao.rotulo(ctx) : p.simOuNao.rotulo}
                hint={p.simOuNao.hint}
                isSelected={marcadas.includes(id)}
                onChange={(marcar) => onChange({ opcoes: marcar ? [id] : [] })}
            />
        );
    }

    // A resposta é o campo; as opções (o "O fim" do limite) ficam ao lado. Escrever responde, tocar numa pílula limpa o
    // campo, e outro toque nela volta ao branco.
    if (p.campo) {
        const tipo = p.campo;
        const doCampo = marcadas[0] === DO_CAMPO;
        const valor = doCampo ? (resposta?.detalhe ?? "") : "";
        const responder = (v: string) => onChange(v.trim() ? { opcoes: [DO_CAMPO], detalhe: v } : { opcoes: [] });
        const campoErrado = mostrarErro && doCampo && !ok;
        const reconhecido = tipo === "contato" && doCampo ? contatoReconhecido(valor) : null;
        return (
            <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-start gap-2">
                    {tipo === "hora" ? (
                        <SeletorDeHora
                            label={rotulo}
                            rotuloOculto
                            valor={valor}
                            onChange={responder}
                            perto={p.perto?.(ctx)}
                            isInvalid={campoErrado}
                            // A largura da hora do Início e do Fim, na mesma coluna da linha do tempo (21/12/2026). Era `w-32`.
                            className="w-28"
                        />
                    ) : (
                        <div className="w-full sm:w-64">
                            <Input aria-label={rotulo} placeholder="@perfil, e-mail ou WhatsApp" value={valor} onChange={responder} isInvalid={campoErrado} />
                        </div>
                    )}
                    {opcoes.length > 0 && (
                        <PilulasDeVarias
                            rotulo={`${rotulo}: outra resposta`}
                            opcoes={opcoes}
                            valor={doCampo ? [] : marcadas}
                            maximo={opcoes.length}
                            onChange={(ids) => {
                                const nova = ids.find((id) => !marcadas.includes(id));
                                onChange({ opcoes: nova ? [nova] : [] });
                            }}
                        />
                    )}
                </div>
                {campoErrado ? <p className="text-sm text-error-primary">{ERRO_DO_DETALHE[tipo]}</p> : reconhecido ? <p className="text-sm text-tertiary">{reconhecido}</p> : null}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            {p.varias ? (
                <PilulasDeVarias
                    rotulo={rotulo}
                    opcoes={opcoes}
                    valor={marcadas}
                    maximo={opcoes.length}
                    onChange={(ids) => {
                        const detalheFica = ids.some((id) => opcoes.find((o) => o.id === id)?.detalhe);
                        onChange({ opcoes: ids, detalhe: detalheFica ? resposta?.detalhe : undefined });
                        if (ids.some((id) => !marcadas.includes(id) && opcoes.find((o) => o.id === id)?.detalhe === "texto")) focarNoDetalhe();
                    }}
                />
            ) : (
                <PilulasDeUma
                    rotulo={rotulo}
                    rotuladoPor={rotuladoPor}
                    opcoes={opcoes}
                    valor={marcadas[0] ?? ""}
                    // Trocar de opção zera o detalhe: o de uma não vira o de outra.
                    onChange={(id) => onChange({ opcoes: id ? [id] : [], detalhe: id && id === marcadas[0] ? resposta?.detalhe : undefined })}
                />
            )}
            <Surgir visivel={!!comDetalhe}>
                {comDetalhe?.detalhe === "hora" ? (
                    // O rótulo só para o leitor de tela: a linha já diz de que hora se trata.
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
                    <div ref={detalheRef} className="max-w-md">
                        <Input
                            label={comDetalhe.rotuloDoDetalhe ?? comDetalhe.label}
                            placeholder={comDetalhe.placeholder}
                            // Até 21/12/2026 o contato vinha por aqui, com "email" e "tel"; só sobrou o texto ("Outros" dos proibidos).
                            type="text"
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

/* A versão obrigatória, com o "Não informar" em toda pergunta (até o critique de 21/12/2026). Fica até a decisão fechar.
 *
 * /*
 *  * As perguntas do "Antes de ir" (EVT-223) nas pílulas da ficha: uma resposta é um toque, e a última pílula de cada
 *  * pergunta é o "Não informar". O que a opção pede a mais (a hora, o perfil, o texto) desliza embaixo dela. A hora dos
 *  * portões é o campo de hora direto, com o "Não informar" ao lado: um horário é a própria resposta.
 *  * /
 *
 * const ESCAPE = { id: NAO_INFORMAR, label: "Não informar" };
 *
 * const ERRO_DO_DETALHE: Record<DetalheDaOpcao, string> = {
 *     hora: "Use o formato 00:00.",
 *     // Até 21/12/2026, um por tipo: "Use um e-mail válido.", "Use o DDD e o número.", "Use o @ do perfil.".
 *     contato: "Use o @ do perfil, um e-mail ou o WhatsApp com DDD.",
 *     texto: "Escreva o que é.",
 * };
 *
 * const FALTA_NO_CAMPO = { hora: "Informe o horário", contato: "Informe um contato" } as const;
 *
 * export function RespostaDaPergunta({
 *     pergunta: p,
 *     resposta,
 *     ctx,
 *     onChange,
 *     mostrarErro,
 * }: {
 *     pergunta: PerguntaAntesDeIr;
 *     resposta: RespostaAntesDeIr | undefined;
 *     ctx: ContextoAntesDeIr;
 *     onChange: (r: RespostaAntesDeIr) => void;
 *     mostrarErro: boolean;
 * }) {
 *     const opcoes = p.opcoes(ctx);
 *     const rotulo = rotuloDaPergunta(p, ctx);
 *     const marcadas = resposta?.opcoes ?? [];
 *     const comDetalhe = opcaoComDetalhe(p, resposta, ctx);
 *     const ok = respondida(p, resposta, ctx);
 *     // Sem nada escolhido, o erro é das pílulas; escolhida a opção, o que falta é o detalhe dela.
 *     const semEscolha = mostrarErro && !ok && !marcadas.some((id) => id === NAO_INFORMAR || opcoes.some((o) => o.id === id));
 *     const detalheErrado = mostrarErro && !ok && !semEscolha && !!comDetalhe?.detalhe;
 *
 *     // A resposta é o campo; as opções (o "O fim" do limite) e o "Não informar" ficam ao lado. Escrever responde, tocar numa
 *     // pílula limpa o campo (21/12/2026, no lugar da pílula "Um horário" que abria o campo embaixo).
 *     if (p.campo) {
 *         const tipo = p.campo;
 *         const doCampo = marcadas[0] === DO_CAMPO;
 *         const valor = doCampo ? (resposta?.detalhe ?? "") : "";
 *         const responder = (v: string) => onChange(v.trim() ? { opcoes: [DO_CAMPO], detalhe: v } : { opcoes: [] });
 *         const campoErrado = mostrarErro && doCampo && !ok;
 *         const reconhecido = tipo === "contato" && doCampo ? contatoReconhecido(valor) : null;
 *         return (
 *             <div className="flex flex-col gap-1.5">
 *                 <div className="flex flex-wrap items-start gap-2">
 *                     {tipo === "hora" ? (
 *                         <SeletorDeHora
 *                             label={rotulo}
 *                             rotuloOculto
 *                             valor={valor}
 *                             onChange={responder}
 *                             perto={p.perto?.(ctx)}
 *                             isInvalid={semEscolha || campoErrado}
 *                             className="w-32"
 *                         />
 *                     ) : (
 *                         <div className="w-full sm:w-64">
 *                             <Input
 *                                 aria-label={rotulo}
 *                                 placeholder="@perfil, e-mail ou WhatsApp"
 *                                 value={valor}
 *                                 onChange={responder}
 *                                 isInvalid={semEscolha || campoErrado}
 *                             />
 *                         </div>
 *                     )}
 *                     <PilulasDeEscolha
 *                         rotulo={`${rotulo}: outras respostas`}
 *                         opcoes={[...opcoes, ESCAPE]}
 *                         valor={doCampo ? "" : (marcadas[0] ?? "")}
 *                         onChange={(id) => onChange({ opcoes: [id] })}
 *                         isInvalid={semEscolha}
 *                     />
 *                 </div>
 *                 {semEscolha ? (
 *                     <p className="text-sm text-error-primary">
 *                         {FALTA_NO_CAMPO[tipo]}
 *                         {opcoes.length ? " ou escolha uma opção." : " ou escolha não informar."}
 *                     </p>
 *                 ) : campoErrado ? (
 *                     <p className="text-sm text-error-primary">{ERRO_DO_DETALHE[tipo]}</p>
 *                 ) : reconhecido ? (
 *                     <p className="text-sm text-tertiary">{reconhecido}</p>
 *                 ) : null}
 *             </div>
 *         );
 *     }
 *
 *     /* Até 21/12/2026: a hora dos portões (`soHora`), com o "Não informar" ao lado. Virou o caso geral do `campo`.
 *      *     if (p.soHora) {
 *      *         const naoInformar = marcadas.includes(NAO_INFORMAR);
 *      *         return (
 *      *             <div className="flex flex-col gap-1.5">
 *      *                 <div className="flex flex-wrap items-center gap-2">
 *      *                     <SeletorDeHora
 *      *                         label={p.rotulo}
 *      *                         rotuloOculto
 *      *                         valor={naoInformar ? "" : (resposta?.detalhe ?? "")}
 *      *                         onChange={(v) => onChange(v ? { opcoes: ["horario"], detalhe: v } : { opcoes: [] })}
 *      *                         isInvalid={semEscolha || (mostrarErro && !naoInformar && !!resposta?.detalhe && !detalheValido("hora", resposta.detalhe))}
 *      *                         className="w-32"
 *      *                     />
 *      *                     <PilulasDeEscolha rotulo={`${p.rotulo}: não informar`} opcoes={[ESCAPE]} valor={naoInformar ? NAO_INFORMAR : ""} onChange={() => onChange({ opcoes: [NAO_INFORMAR] })} isInvalid={semEscolha} />
 *      *                 </div>
 *      *                 {semEscolha && <p className="text-sm text-error-primary">Informe o horário ou escolha não informar.</p>}
 *      *             </div>
 *      *         );
 *      *     }
 *      * /
 *
 *     // Até 21/12/2026 a forma de acesso não tinha o "Não informar" (`semEscape`); ela saiu, e toda pergunta tem.
 *     const comEscape = [...opcoes, ESCAPE];
 *     return (
 *         <div className="flex flex-col gap-3">
 *             {p.varias ? (
 *                 <PilulasDeVarias
 *                     rotulo={rotulo}
 *                     opcoes={comEscape}
 *                     valor={marcadas}
 *                     maximo={comEscape.length}
 *                     // "Não informar" não divide lugar com uma resposta: marcar um tira o outro.
 *                     onChange={(ids) => {
 *                         const novo = ids.find((id) => !marcadas.includes(id));
 *                         const proximas = novo === NAO_INFORMAR ? [NAO_INFORMAR] : ids.filter((id) => id !== NAO_INFORMAR);
 *                         const detalheFica = proximas.some((id) => opcoes.find((o) => o.id === id)?.detalhe);
 *                         onChange({ opcoes: proximas, detalhe: detalheFica ? resposta?.detalhe : undefined });
 *                     }}
 *                     isInvalid={semEscolha}
 *                 />
 *             ) : (
 *                 <PilulasDeEscolha
 *                     rotulo={rotulo}
 *                     opcoes={comEscape}
 *                     valor={marcadas[0] ?? ""}
 *                     // Trocar de opção zera o detalhe: a hora de uma não vira o perfil de outra.
 *                     onChange={(id) => onChange({ opcoes: [id], detalhe: id === marcadas[0] ? resposta?.detalhe : undefined })}
 *                     isInvalid={semEscolha}
 *                 />
 *             )}
 *             {semEscolha && <p className="text-sm text-error-primary">Escolha uma opção ou não informar.</p>}
 *             <Surgir visivel={!!comDetalhe}>
 *                 {comDetalhe?.detalhe === "hora" ? (
 *                     // O rótulo só para o leitor de tela: a linha já diz de que hora se trata ("Entrada permitida até").
 *                     <SeletorDeHora
 *                         label={comDetalhe.rotuloDoDetalhe ?? "Horário"}
 *                         rotuloOculto
 *                         valor={resposta?.detalhe ?? ""}
 *                         onChange={(v) => onChange({ opcoes: marcadas, detalhe: v })}
 *                         isInvalid={detalheErrado}
 *                         hint={detalheErrado ? ERRO_DO_DETALHE.hora : undefined}
 *                         className="w-40"
 *                     />
 *                 ) : comDetalhe ? (
 *                     <div className="max-w-md">
 *                         <Input
 *                             label={comDetalhe.rotuloDoDetalhe ?? comDetalhe.label}
 *                             placeholder={comDetalhe.placeholder}
 *                             // Até 21/12/2026 o contato vinha por aqui, com "email" e "tel"; só sobrou o texto ("Outros" dos proibidos).
 *                             type="text"
 *                             value={resposta?.detalhe ?? ""}
 *                             onChange={(v) => onChange({ opcoes: marcadas, detalhe: v })}
 *                             isInvalid={detalheErrado}
 *                             hint={detalheErrado ? ERRO_DO_DETALHE[comDetalhe.detalhe!] : undefined}
 *                         />
 *                     </div>
 *                 ) : null}
 *             </Surgir>
 *         </div>
 *     );
 * }
 */

/* ---------------- o bloco na página do evento ---------------- */

/** O que o formulário já tem e o bloco mostra sem perguntar de novo. */
export interface DerivadosDoBloco {
    endereco?: string;
    /** `HH:mm`, só quando o evento tem um fim só (sem sessões). */
    termino?: string;
    classificacao: string;
    /** Tem meia-entrada à venda: a lei vale para todo evento, e a Venda diz quantas (21/12/2026, no lugar da pergunta). */
    meia?: boolean;
}

const ORDEM_DOS_TEMAS: TemaAntesDeIr[] = ["horarios", "acesso", "publico", "regras", "contato"];

/**
 * O "Antes de ir" como a página do evento mostraria, no desenho do esboço do Fran: os destaques no topo (portões,
 * entrada até, término e classificação; o acesso saiu em 21/12/2026) e, embaixo, os itens por tema. Só o que foi respondido; o "Não
 * informar" fica de fora. O endereço, o término e a faixa etária vêm do Onde, do Quando e da Idade mínima.
 */
export function BlocoAntesDeIr({ respostas, ctx, derivados }: { respostas: AntesDeIr; ctx: ContextoAntesDeIr; derivados: DerivadosDoBloco }) {
    const itens = itensDaPagina(respostas, ctx);
    const doId = (id: string) => itens.find((i) => i.id === id);
    const destaques = [
        { titulo: "Abertura dos portões", valor: doId("portoes")?.destaque },
        // Era "Entrada permitida até" (até 21/12/2026, quando virou o fechamento dos portões).
        { titulo: "Fechamento dos portões", valor: doId("limite")?.destaque },
        { titulo: "Término previsto", valor: derivados.termino },
        { titulo: "Classificação", valor: derivados.classificacao },
        // Saiu em 21/12/2026 com a pergunta (a forma de acesso vem do ingresso): { titulo: "Acesso", valor: doId("acesso")?.destaque },
    ].filter((d): d is { titulo: string; valor: string } => !!d.valor);

    const derivadosPorTema: Partial<Record<TemaAntesDeIr, { antes?: ItemDaPagina[]; depois?: ItemDaPagina[] }>> = {
        horarios: { depois: derivados.termino ? [{ id: "termino", titulo: "Término previsto", frase: derivados.termino, tema: "horarios" }] : [] },
        acesso: { antes: derivados.endereco ? [{ id: "endereco", titulo: "Endereço", frase: derivados.endereco, tema: "acesso" }] : [] },
        publico: {
            antes: [
                {
                    id: "faixa",
                    titulo: "Faixa etária",
                    // Até 21/12/2026: "Proibido para menores de X anos." em toda idade, que contradizia quem deixa entrar
                    // com responsável. Abaixo de 18 a classificação recomenda; em 18 proíbe (Portaria MJSP 502/2021).
                    // Em Livre, o ECA (art. 75): menor de 10 só entra acompanhado.
                    // Em 18 também "Não recomendado" desde 22/12/2026: os menores ganharam o checkbox em 18, e a regra de
                    // entrada vem logo depois, no item deles. Era `ctx.idadeMinima === "18" ? "Proibido para menores de 18 anos."`,
                    // que contradiria quem marca que entram acompanhados.
                    frase:
                        ctx.idadeMinima === "0"
                            ? "Livre para todas as idades. Menores de 10 anos só entram com pai, mãe ou responsável legal."
                            : `Não recomendado para menores de ${ctx.idadeMinima} anos.`,
                    tema: "publico",
                },
            ],
            depois: derivados.meia
                ? [
                      {
                          id: "meia",
                          titulo: "Meia-entrada",
                          frase: "Para quem tem direito por lei. Apresente o comprovante original junto com um documento com foto.",
                          tema: "publico",
                      },
                  ]
                : [],
        },
    };
    const temas = ORDEM_DOS_TEMAS.map((t) => ({
        tema: t,
        itens: [...(derivadosPorTema[t]?.antes ?? []), ...itens.filter((i) => i.tema === t), ...(derivadosPorTema[t]?.depois ?? [])],
    })).filter((t) => t.itens.length > 0);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                {/* O nome da seção no formulário desde 22/12/2026. Era "Antes de ir". */}
                <p className="text-sm font-semibold text-brand-secondary">Regras de entrada</p>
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
