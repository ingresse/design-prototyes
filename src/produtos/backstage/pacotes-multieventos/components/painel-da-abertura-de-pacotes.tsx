import { useState } from "react";
import { toast } from "sonner";
import { Lock01 } from "@untitledui/icons";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import {
    dataCurtaDoPacote,
    lerPacotesMultieventos,
    pacotesDoMultieventos,
    PUBLICOS_DO_PACOTE,
    publicosDoPacote,
    resumoDaQuantidade,
    resumoDoDesconto,
    salvarAberturaDePacotes,
    situacaoDoPacote,
    type AberturaDePacotes,
    type EstadoDosPacotes,
    type PacoteMultieventos,
    type PublicoDoPacote,
} from "@/plataforma";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { Aviso } from "./aviso";
import { CampoDataHora } from "./campo-data-hora";

/*
 * Abertura de vendas do pacote multieventos (PMV-50 a PMV-56): nome, para quem vender, quais pacotes,
 * canal (só o site) e o período. Pacote sem ingresso do público ou desligado não marca, e diz o
 * porquê; parado marca, com aviso. Mesmo pacote, mesmo público e períodos que se cruzam: conflito.
 * O fim não passa do fim do evento.
 */

const T = {
    nova: "Nova abertura de vendas",
    editar: "Editar abertura de vendas",
    subtitulo: "Escolha para quem vender e quais pacotes.",
    nome: "Nome da abertura",
    nomePlaceholder: "Ex.: Pré-venda Sócio Ouro",
    publico: "Vender para",
    publicoDica: "Só podem ser marcados os pacotes com ingressos para esse público.",
    pacotes: "Pacotes",
    nenhumPacote: "Nenhum pacote ainda. Crie os pacotes em Pacotes.",
    semPublico: (p: string) => `Sem ingressos para ${p}`,
    desligado: "Desligado. Ligue em Pacotes.",
    atencao: "Atenção: ",
    canal: "Canal de venda",
    site: "Site",
    siteDica: "único canal para pacotes nesta versão",
    inicio: "Início",
    fim: "Fim",
    cancelar: "Cancelar",
    salvar: "Salvar abertura",
    corrija: "Corrija para salvar",
    erros: {
        nome: "Digite um nome.",
        pacotes: "Escolha pelo menos um pacote.",
        inicio: "Informe o início.",
        fim: "Informe o fim.",
        fimAntes: "O fim precisa ser depois do início.",
        fimDepois: (data: string) => `O fim passa do fim do evento (${data}).`,
        conflito: (publico: string, abertura: string) => `O mesmo pacote já está à venda para ${publico} na abertura "${abertura}" nesse período. Tire o pacote de uma delas ou ajuste as datas.`,
    },
    salva: "Abertura salva",
    salvaParados: (nomes: string) => `Atenção: ${nomes} está parado e não vai aparecer no site.`,
    salvaPublicado: "Os pacotes aparecem no site no período da abertura.",
    salvaRascunho: "Publique o pacote multieventos para ele aparecer no site.",
};

export function PainelDaAberturaDePacotes({ E, multieventos: m, abertura, onFechar }: { E: EstadoDosPacotes; multieventos: PacoteMultieventos; abertura?: AberturaDePacotes; onFechar: () => void }) {
    const [nome, setNome] = useState(abertura?.nome ?? "");
    const [publico, setPublico] = useState<PublicoDoPacote>(abertura?.publico ?? "geral");
    const [marcados, setMarcados] = useState<Set<string>>(new Set(abertura?.pacotes ?? []));
    const [inicio, setInicio] = useState(abertura?.inicio ?? "");
    const [fim, setFim] = useState(abertura?.fim ?? m.fim);
    const [tentou, setTentou] = useState(false);
    const [alterado, setAlterado] = useState(false);
    const protecao = useProtecaoDoPreenchido({ alterado, onFechar });
    const tocar = <V,>(fn: (v: V) => void) => (v: V) => {
        fn(v);
        setAlterado(true);
    };

    // Sócios só com programa de membros (PMV-51).
    const publicos = (Object.keys(PUBLICOS_DO_PACOTE) as PublicoDoPacote[]).filter((p) => p === "geral" || m.programaDeMembros);
    const pacotes = pacotesDoMultieventos(E, m).map((p) => {
        const s = situacaoDoPacote(E, p);
        const semPublico = !publicosDoPacote(p).includes(publico);
        const bloqueio = semPublico ? T.semPublico(PUBLICOS_DO_PACOTE[publico]) : !p.ativo ? T.desligado : "";
        return { p, s, bloqueio };
    });
    // Pacote que não pode ser marcado sai da seleção (PMV-52).
    const escolhidos = [...marcados].filter((id) => pacotes.some((x) => x.p.id === id && !x.bloqueio));

    const erros: string[] = [];
    const errNome = !nome.trim() ? T.erros.nome : undefined;
    const errPacotes = !escolhidos.length ? T.erros.pacotes : undefined;
    const errInicio = !inicio ? T.erros.inicio : undefined;
    const errFim = !fim ? T.erros.fim : inicio && new Date(fim) <= new Date(inicio) ? T.erros.fimAntes : new Date(fim) > new Date(m.fim) ? T.erros.fimDepois(dataCurtaDoPacote(m.fim)) : undefined;
    const conflito =
        inicio && fim
            ? m.aberturas.find((a) => a.id !== abertura?.id && a.publico === publico && new Date(inicio) < new Date(a.fim) && new Date(fim) > new Date(a.inicio) && a.pacotes.some((id) => escolhidos.includes(id)))
            : undefined;
    [errNome, errPacotes, errInicio, errFim].forEach((e) => e && erros.push(e));
    if (conflito) erros.push(T.erros.conflito(PUBLICOS_DO_PACOTE[publico], conflito.nome));
    const ver = (e?: string) => (tentou ? e : undefined);

    const salvar = () => {
        setTentou(true);
        if (erros.length) return;
        salvarAberturaDePacotes(m.id, { nome: nome.trim(), publico, pacotes: escolhidos, inicio, fim }, abertura?.id);
        const E2 = lerPacotesMultieventos();
        const parados = escolhidos.map((id) => E2.pacotes.find((p) => p.id === id)!).filter((p) => situacaoDoPacote(E2, p).id === "parado");
        if (parados.length) toast.warning(T.salva, { description: T.salvaParados(parados.map((p) => p.nome).join(", ")) });
        else toast.success(T.salva, { description: m.status === "publicado" ? T.salvaPublicado : T.salvaRascunho });
        onFechar();
    };

    return (
        <PainelLateral titulo={abertura ? T.editar : T.nova} subtitulo={T.subtitulo} aoFechar={protecao.pedirParaFechar} fechaClicandoFora={protecao.fechaClicandoFora}>
            <SlideoutMenu.Content>
                <div className="flex flex-col gap-5">
                    {tentou && erros.length > 0 && (
                        <Aviso tom="erro" titulo={T.corrija}>
                            <ul className="list-disc pl-5">
                                {erros.map((e) => (
                                    <li key={e}>{e}</li>
                                ))}
                            </ul>
                        </Aviso>
                    )}
                    <Input label={T.nome} isRequired placeholder={T.nomePlaceholder} value={nome} onChange={tocar(setNome)} isInvalid={!!ver(errNome)} hint={ver(errNome)} />
                    <Select
                        label={T.publico}
                        isRequired
                        hint={T.publicoDica}
                        selectedKey={publico}
                        onSelectionChange={(k) => tocar(setPublico)(k as PublicoDoPacote)}
                        items={publicos.map((p) => ({ id: p, label: PUBLICOS_DO_PACOTE[p] }))}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-1.5 text-sm font-medium text-secondary">
                            {T.pacotes}
                            <span className="text-brand-tertiary">*</span>
                        </legend>
                        {pacotes.length ? (
                            <ul className="divide-y divide-secondary rounded-xl ring-1 ring-secondary">
                                {pacotes.map(({ p, s, bloqueio }) => (
                                    <li key={p.id} className={bloqueio ? "bg-secondary_subtle px-4 py-3" : "px-4 py-3"}>
                                        <Checkbox
                                            isSelected={escolhidos.includes(p.id)}
                                            isDisabled={!!bloqueio}
                                            onChange={(v) => {
                                                const n = new Set(marcados);
                                                if (v) n.add(p.id);
                                                else n.delete(p.id);
                                                setMarcados(n);
                                                setAlterado(true);
                                            }}
                                            label={p.nome}
                                            hint={
                                                <>
                                                    {`${resumoDaQuantidade(p)} · ${resumoDoDesconto(p)}`}
                                                    {bloqueio ? (
                                                        <span className="block">{bloqueio}</span>
                                                    ) : s.id === "parado" ? (
                                                        <span className="block text-warning-primary">
                                                            {T.atencao}
                                                            {s.motivo}
                                                        </span>
                                                    ) : null}
                                                </>
                                            }
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-tertiary">{T.nenhumPacote}</p>
                        )}
                        {ver(errPacotes) && <p className="text-sm text-error-primary">{errPacotes}</p>}
                    </fieldset>
                    <div className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-secondary">{T.canal}</span>
                        <div className="flex items-center gap-2 rounded-lg bg-secondary_subtle px-3 py-2.5 text-sm text-secondary ring-1 ring-secondary">
                            <Lock01 className="size-4 text-fg-quaternary" aria-hidden="true" />
                            <span className="font-medium text-primary">{T.site}</span>
                            <span className="text-tertiary">· {T.siteDica}</span>
                        </div>
                    </div>
                    <CampoDataHora rotulo={T.inicio} valor={inicio} onChange={tocar(setInicio)} erro={ver(errInicio)} />
                    <CampoDataHora rotulo={T.fim} valor={fim} onChange={tocar(setFim)} erro={ver(errFim)} />
                </div>
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button color="secondary" onClick={protecao.pedirParaFechar}>
                    {T.cancelar}
                </Button>
                <Button onClick={salvar}>{T.salvar}</Button>
            </SlideoutMenu.Footer>
            {protecao.confirmacao}
        </PainelLateral>
    );
}
