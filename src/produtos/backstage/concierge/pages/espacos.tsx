import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Edit01 } from "@untitledui/icons";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha } from "../../components/tabela";
import { EscolhaDaNoite, MolduraDoConcierge } from "../components/moldura";
import { NOITES, salvarEspaco, useConcierge, type Espaco } from "../data/concierge";
import { genero, brl, plural } from "../utils/formato";

/* Produtor: capacidade, o que inclui, preço, sinal e prazo do saldo por noite (CNC-60 a CNC-63). */

const paraTexto = (centavos: number) => String(centavos / 100).replace(".", ",");
const paraCentavos = (texto: string) => Math.round(Number(texto.replace(/\./g, "").replace(",", ".")) * 100);

function Edicao({ espaco, noiteId, aoFechar }: { espaco: Espaco; noiteId: string; aoFechar: () => void }) {
    const condicao = espaco.condicoes[noiteId];
    const inicial = {
        capacidade: String(espaco.capacidade),
        inclui: espaco.inclui,
        preco: paraTexto(condicao.preco),
        sinal: paraTexto(condicao.sinal),
        dias: String(condicao.saldoDiasAntes),
        aVenda: condicao.aVenda,
    };
    const [f, setF] = useState(inicial);
    const alterado = JSON.stringify(f) !== JSON.stringify(inicial);
    const { pedirParaFechar, confirmacao } = useProtecaoDoPreenchido({
        alterado,
        onFechar: aoFechar,
        avisarAoRecarregar: false,
    });
    const capacidade = Number(f.capacidade);
    const preco = paraCentavos(f.preco);
    const sinal = paraCentavos(f.sinal);
    const erros = {
        capacidade: !(Number.isInteger(capacidade) && capacidade >= 1 && capacidade <= 30) && "Informe de 1 a 30 pessoas.",
        preco: !(preco > 0) && "Informe um preço maior que zero.",
        sinal: !(sinal > 0 && sinal <= preco) && "Informe um sinal entre zero e o preço.",
        dias: !(Number.isInteger(Number(f.dias)) && Number(f.dias) >= 0) && "Informe os dias em número inteiro.",
    };
    const salvar = () => {
        if (Object.values(erros).some(Boolean)) return;
        salvarEspaco({
            ...espaco,
            capacidade,
            inclui: f.inclui.trim(),
            condicoes: {
                ...espaco.condicoes,
                [noiteId]: {
                    preco,
                    sinal,
                    saldoDiasAntes: Number(f.dias),
                    aVenda: f.aVenda,
                },
            },
        });
        toast.success(`${espaco.nome} ${genero(espaco.tipo, "salv")}.`, {
            description: "Pedidos já feitos mantêm o valor combinado.",
        });
        aoFechar();
    };
    const noite = NOITES.find((n) => n.id === noiteId)!;
    return (
        <PainelLateral titulo={espaco.nome} subtitulo={espaco.setor} aoFechar={pedirParaFechar} fechaClicandoFora={!alterado}>
            <SlideoutMenu.Content>
                <h3 className="text-sm font-semibold text-primary">Em todas as noites</h3>
                <Input
                    label="Capacidade"
                    isRequired
                    inputMode="numeric"
                    value={f.capacidade}
                    onChange={(v) => setF({ ...f, capacidade: v })}
                    isInvalid={!!erros.capacidade}
                    hint={erros.capacidade || "Pessoas que entram com o espaço."}
                />
                <Input label="O que inclui" value={f.inclui} onChange={(v) => setF({ ...f, inclui: v })} hint="O comprador vê este texto antes de pagar." />
                <h3 className="border-t border-secondary pt-4 text-sm font-semibold text-primary">Só em {noite.rotulo}</h3>
                <Input
                    label="Preço do espaço em reais"
                    isRequired
                    inputMode="decimal"
                    value={f.preco}
                    onChange={(v) => setF({ ...f, preco: v })}
                    isInvalid={!!erros.preco}
                    hint={erros.preco || undefined}
                />
                <Input
                    label="Sinal em reais"
                    isRequired
                    inputMode="decimal"
                    value={f.sinal}
                    onChange={(v) => setF({ ...f, sinal: v })}
                    isInvalid={!!erros.sinal}
                    hint={erros.sinal || undefined}
                />
                <Input
                    label="Saldo vence quantos dias antes"
                    isRequired
                    inputMode="numeric"
                    value={f.dias}
                    onChange={(v) => setF({ ...f, dias: v })}
                    isInvalid={!!erros.dias}
                    hint={erros.dias || undefined}
                />
                <Checkbox label="À venda nesta noite" isSelected={f.aVenda} onChange={(v) => setF({ ...f, aVenda: v })} />
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="flex justify-end gap-3">
                <Button color="secondary" onClick={pedirParaFechar}>
                    Cancelar
                </Button>
                <Button onClick={salvar}>Salvar espaço</Button>
            </SlideoutMenu.Footer>
            {confirmacao}
        </PainelLateral>
    );
}

export function EspacosDoConcierge() {
    const estado = useConcierge();
    const navigate = useNavigate();
    const [noiteId, setNoiteId] = useState(NOITES[0].id);
    const [editando, setEditando] = useState<Espaco | null>(null);
    return (
        <MolduraDoConcierge aba="espacos">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <EscolhaDaNoite noiteId={noiteId} onChange={setNoiteId} />
                <Button color="secondary" onClick={() => navigate("/backstage/ajustes/mapas")}>
                    Editar o desenho do mapa
                </Button>
            </div>
            <CartaoDaTabela>
                <CabecalhoDaTabela>
                    <span className="flex-1">Espaço</span>
                    <span className="w-28 text-right">Preço</span>
                    <span className="w-24 text-right">Sinal</span>
                    <span className="w-28">Saldo até</span>
                    <span className="w-28">Venda</span>
                    <span className="w-9" />
                </CabecalhoDaTabela>
                <ul className="divide-y divide-secondary">
                    {estado.espacos.map((e) => {
                        const c = e.condicoes[noiteId];
                        return (
                            <LinhaDaTabela key={e.id} className="flex-col @min-[44rem]:flex-row">
                                <TituloDaLinha titulo={e.nome} apoio={`${plural(e.capacidade, "pessoa", "pessoas")}, ${e.setor}`} />
                                <Celula rotulo="Preço" numero className="@min-[44rem]:w-28">
                                    {brl(c.preco)}
                                </Celula>
                                <Celula rotulo="Sinal" numero className="@min-[44rem]:w-24">
                                    {brl(c.sinal)}
                                </Celula>
                                <Celula rotulo="Saldo até" className="@min-[44rem]:w-28">
                                    {plural(c.saldoDiasAntes, "dia antes", "dias antes")}
                                </Celula>
                                <Celula rotulo="Venda" className="@min-[44rem]:w-28">
                                    <BadgeWithDot size="sm" type="pill-color" color={c.aVenda ? "success" : "gray"}>
                                        {c.aVenda ? "À venda" : "Fora"}
                                    </BadgeWithDot>
                                </Celula>
                                <ButtonUtility size="sm" color="tertiary" icon={Edit01} tooltip={`Editar ${e.nome}`} onClick={() => setEditando(e)} />
                            </LinhaDaTabela>
                        );
                    })}
                </ul>
            </CartaoDaTabela>
            {editando && <Edicao key={`${editando.id}-${noiteId}`} espaco={editando} noiteId={noiteId} aoFechar={() => setEditando(null)} />}
        </MolduraDoConcierge>
    );
}
