import { useEffect, useMemo, useState } from "react";
import { Plus } from "@untitledui/icons";
import { ComboBox } from "@/components/base/select/combobox";
import { Select } from "@/components/base/select/select";
import type { Opcao } from "../data/opcoes-evento";

/* ------------------------------------------------------------------ */
/*  Campo de lista da organização (EVT-132)                            */
/*                                                                     */
/*  Escolhe numa lista (times, campeonatos, programas, políticas) e,   */
/*  com `onAdicionar`, quando o que a pessoa digitou não está nela,    */
/*  oferece "Adicionar": a opção nova é gravada na organização e volta */
/*  nas próximas vezes. Sem `onAdicionar`, só vale o que está na lista */
/*  (times e campeonatos, que vêm do back-end, EVT-187).               */
/* ------------------------------------------------------------------ */

const NOVA = "__nova__";
/** Linha "nada encontrado" da lista que não aceita opção nova: aparece, mas não se escolhe. */
const NADA = "__nada__";

/**
 * Erro no ComboBox e no Select do DS com o mesmo desenho do Input do DS: contorno `error_subtle` e, com foco,
 * `ring-2 ring-error`. Os dois do DS só pintam o texto de apoio de vermelho; o campo ficava com o contorno
 * normal ao lado de Inputs com contorno de erro. Vai no elemento em volta do campo, só quando há erro.
 */
export const CONTORNO_DE_ERRO =
    "[&_[role=group]]:ring-error_subtle [&_[role=group]:focus-within]:ring-2 [&_[role=group]:focus-within]:ring-error [&_button[aria-haspopup]]:ring-error_subtle [&_button[aria-haspopup][data-focused]]:ring-2 [&_button[aria-haspopup][data-focused]]:ring-error [&_button[aria-haspopup][aria-expanded=true]]:ring-2 [&_button[aria-haspopup][aria-expanded=true]]:ring-error";

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Ordem da busca (EVT-187): primeiro o nome que começa com o que foi digitado, depois o que tem uma palavra
 * começando assim, depois o resto (o apelido de `termos` conta como palavra). Dentro de cada grupo, a ordem
 * da lista, que nos times é o ranking da CBF: "bot" traz Botafogo antes de Botafogo-SP.
 */
function buscar(opcoes: Opcao[], digitado: string): Opcao[] {
    const q = semAcento(digitado);
    const grau = (o: Opcao) => {
        const nome = semAcento(o.label);
        if (nome.startsWith(q)) return 0;
        const palavras = `${nome} ${semAcento(o.termos ?? "")}`.split(/[\s-]+/);
        if (palavras.some((p) => p.startsWith(q))) return 1;
        return nome.includes(q) || semAcento(o.termos ?? "").includes(q) ? 2 : -1;
    };
    return opcoes
        .map((o, i) => ({ o, i, g: grau(o) }))
        .filter((x) => x.g >= 0)
        .sort((a, b) => a.g - b.g || a.i - b.i)
        .map((x) => x.o);
}

interface CampoOpcaoDaOrganizacaoProps {
    label: string;
    opcoes: Opcao[];
    valor: string;
    onChange: (id: string) => void;
    /** Grava a opção nova na organização e devolve o id (ou `null` se não gravou). Sem ele, só vale o que está na lista. */
    onAdicionar?: (nome: string) => Promise<string | null>;
    /** Lista fechada: a linha que aparece quando a busca não acha nada (ex.: "Nenhum time com esse nome."). */
    nada?: string;
    /** Sair do campo com texto que não virou opção acusa este erro na linha de apoio (EVT-176). */
    erroSolto?: string;
    /** Avisa a tela quando há texto que não virou opção, para ela segurar o envio (EVT-187). */
    onSolto?: (solto: boolean) => void;
    placeholder?: string;
    hint?: string;
    erro?: string;
    isRequired?: boolean;
    isDisabled?: boolean;
    /** Apagar o texto volta ao vazio (campo opcional). `false` em campo com padrão, como a política (EVT-68). */
    permiteVazio?: boolean;
    /** Busca de time (EVT-176): a lista abre a partir de `minimo` letras e mostra até `maximo` opções. */
    busca?: { minimo: number; maximo: number };
    id?: string;
}

export function CampoOpcaoDaOrganizacao({ label, opcoes, valor, onChange, onAdicionar, nada, erroSolto: avisoSolto, onSolto, placeholder, hint, erro, isRequired, isDisabled, permiteVazio = true, busca, id }: CampoOpcaoDaOrganizacaoProps) {
    const selecionada = opcoes.find((o) => o.id === valor);
    const [texto, setTexto] = useState(selecionada?.label ?? "");
    const [gravando, setGravando] = useState(false);
    // Saiu do campo com texto solto: só vale o que foi escolhido da lista (EVT-176).
    const [solto, setSolto] = useState(false);

    // Valor trocado de fora (descartar, sugestão) ou opção recém-gravada que chegou do banco: o campo mostra o nome.
    useEffect(() => {
        if (!valor) setTexto((t) => (opcoes.some((o) => o.label === t) ? "" : t));
        else if (selecionada) setTexto(selecionada.label);
    }, [valor, selecionada?.label]);

    const digitado = texto.trim();
    const mostrandoEscolhida = !!selecionada && texto === selecionada.label;
    const rotuloNovo = `Adicionar “${digitado}”`;
    const itens = useMemo(() => {
        // Na busca de time, a lista só abre a partir de duas letras e mostra no máximo dez (EVT-176).
        const curto = !!busca && !mostrandoEscolhida && digitado.length < busca.minimo;
        const filtradas = curto ? [] : (mostrandoEscolhida || !digitado ? opcoes : buscar(opcoes, digitado)).slice(0, busca?.maximo ?? Infinity);
        // A escolhida fica na coleção: sem ela, o ComboBox apagaria a escolha (mesmo cuidado do campo Local, EVT-83).
        const comEscolhida = selecionada && !filtradas.includes(selecionada) ? [selecionada, ...filtradas] : filtradas;
        const existe = opcoes.some((o) => semAcento(o.label) === semAcento(digitado));
        const lista: Opcao[] = comEscolhida.map((o) => ({ id: o.id, label: o.label, supportingText: o.supportingText }));
        if (digitado && !existe && !mostrandoEscolhida && !curto) {
            if (onAdicionar) lista.push({ id: NOVA, label: rotuloNovo, icon: Plus });
            else if (!lista.length && nada) lista.push({ id: NADA, label: nada });
        }
        return lista;
    }, [opcoes, digitado, mostrandoEscolhida, selecionada, rotuloNovo, busca, onAdicionar, nada]);
    const erroSolto = avisoSolto && solto && digitado && !mostrandoEscolhida ? avisoSolto : undefined;
    const textoSolto = !!digitado && !mostrandoEscolhida;
    useEffect(() => onSolto?.(textoSolto), [textoSolto]);
    // Campo que sai da tela (troca de tipo) não deixa a criação presa num texto que ninguém vê.
    useEffect(() => () => onSolto?.(false), []);
    const erroMostrado = erroSolto ?? erro;

    return (
        <div
            id={id}
            data-erro={erroMostrado ? "" : undefined}
            className={erroMostrado ? CONTORNO_DE_ERRO : undefined}
            onBlur={(e) => {
                if (avisoSolto && !e.currentTarget.contains(e.relatedTarget as Node | null)) setSolto(true);
            }}
        >
        <ComboBox
            label={label}
            isRequired={isRequired}
            isDisabled={isDisabled || gravando}
            placeholder={placeholder}
            shortcut={false}
            allowsEmptyCollection
            // Quem filtra é o campo (acima), para incluir a linha "Adicionar".
            defaultFilter={() => true}
            inputValue={texto}
            onInputChange={(v) => {
                if (v === rotuloNovo) return;
                setTexto(v);
                // Apagar o texto limpa a escolha (campo opcional); nos outros, sair do campo devolve o nome.
                if (!v.trim() && valor && permiteVazio && !isRequired) onChange("");
            }}
            selectedKey={valor || null}
            onSelectionChange={(k) => {
                if (k == null || k === NADA) return;
                if (k === NOVA && onAdicionar) {
                    const nome = digitado;
                    setTexto(nome);
                    setGravando(true);
                    void onAdicionar(nome)
                        .then((id) => id && onChange(id))
                        .finally(() => setGravando(false));
                    return;
                }
                const o = opcoes.find((x) => x.id === k);
                if (!o) return;
                onChange(o.id);
                setTexto(o.label);
            }}
            items={itens}
            isInvalid={!!erroMostrado}
            hint={erroMostrado ?? hint}
        >
            {(item) => (
                <Select.Item id={item.id} supportingText={item.supportingText} icon={item.icon} isDisabled={item.id === NADA}>
                    {item.label}
                </Select.Item>
            )}
        </ComboBox>
        </div>
    );
}
