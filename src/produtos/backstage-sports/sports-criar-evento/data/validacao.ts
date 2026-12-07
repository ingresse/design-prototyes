import { agoraIsoLocal, CAMPO } from "./campos";
import { regrasDe, vagasDaCategoria } from "./modelos";
import { MSG } from "./opcoes";
import { aberturasDaCategoria, aberturasDe, categoriasDaConfiguracao } from "./vendas";
import { idsDasCategorias, precisaDefinirEstoque, temOpcoes } from "./perguntas";
import type { Categoria, Pendencia, Pergunta, Rascunho, SecaoId } from "./tipos";
import type { Vocabulario } from "./vocabulario";

/* ------------------------------------------------------------------ */
/*  Validação (SCE-20 a SCE-39)                                        */
/*  Uma lista de pendências serve aos dois usos: o erro de cada campo  */
/*  (HintText) e a lista "Falta para abrir as inscrições" (RN-06).     */
/* ------------------------------------------------------------------ */

const vazio = (s: string) => s.trim() === "";
const chave = (s: string) => s.trim().toLowerCase();
const nomeOu = (s: string, padrao: string) => (vazio(s) ? padrao : s.trim());

export function validar(r: Rascunho, t: Vocabulario): Pendencia[] {
    const p: Pendencia[] = [];
    const agora = agoraIsoLocal();
    const add = (secao: SecaoId, campo: string, texto: string, extra: Partial<Pendencia> = {}) => p.push({ secao, campo, texto, ...extra });

    /* 1. Evento */
    if (vazio(r.nome)) add("evento", CAMPO.nome, MSG.nomeDoEvento);
    if (!r.esporte) add("evento", CAMPO.esporte, MSG.esporte);
    if (!r.largada) add("evento", CAMPO.largada, MSG.dataInvalida);
    else if (r.largada <= agora) add("evento", CAMPO.largada, MSG.dataPassada);
    // v0.10 (SCE-206): descrição de até 30.000 caracteres (contados sem as marcações).
    if (r.descricao && r.descricao.replace(/<[^>]*>/g, "").length > 30000) add("evento", CAMPO.descricao, MSG.descricaoLonga);
    // v0.9 (SCE-200): término da prova, depois da largada.
    if (!r.termino) add("evento", CAMPO.termino, MSG.terminoVazio);
    else if (r.largada && r.termino <= r.largada) add("evento", CAMPO.termino, MSG.terminoAntes);
    const idadeDoEvento = Number(r.idadeMinima) || 0;
    if (!r.local) add("evento", CAMPO.local, MSG.localVazio);
    // v0.19 (SCE-238): regras da inscrição do evento.
    const regras = regrasDe(r);
    // v0.20 (SCE-242): inscrição única por atleta e sem compra para outro atleta: o limite só pode ser 1.
    const limiteUnico = !regras.variasPorCpf && regras.atribuicao === "comprador";
    if (!(regras.limitePorComprador && regras.limitePorComprador >= 1)) add("evento", CAMPO.limitePorComprador, MSG.limiteDoEvento);
    else if (limiteUnico && regras.limitePorComprador > 1) add("evento", CAMPO.limitePorComprador, MSG.limiteUnico);
    // v0.20 (SCE-241): período da troca de titularidade, dentro do evento (futuro e até a largada).
    // v0.73 (SCE-352): datas opcionais (em branco = desde a compra / até a largada); só valida o que foi informado.
    const periodoDaTroca = (ligada: boolean | undefined, inicio: string | undefined, fim: string | undefined, campoInicio: string, campoFim: string) => {
        if (!ligada) return;
        if (inicio && inicio <= agora) add("evento", campoInicio, MSG.trocaInicioPassado);
        if (fim && inicio && fim <= inicio) add("evento", campoFim, MSG.trocaFimAntes);
        else if (fim && r.largada && fim > r.largada) add("evento", campoFim, MSG.trocaDepoisDaLargada);
    };
    periodoDaTroca(regras.trocaDeTitularidade, regras.trocaInicio, regras.trocaFim, CAMPO.trocaInicio, CAMPO.trocaFim);
    periodoDaTroca(regras.trocaDeInscricao, regras.trocaInscricaoInicio, regras.trocaInscricaoFim, CAMPO.trocaInscricaoInicio, CAMPO.trocaInscricaoFim);
    // Imagem é opcional: não entra nas pendências de publicar (SCE-14).

    /* 2. Modalidades e categorias (RN-01) */
    if (r.modalidades.length === 0) add("modalidades", CAMPO.modalidades, t.msgSemNivel1);
    const nomesDeModalidade = new Set<string>();
    for (const m of r.modalidades) {
        const mod = vazio(m.nome) ? t.nivel1SemNome : t.contextoNivel1(m.nome.trim());
        if (vazio(m.nome)) add("modalidades", CAMPO.modNome(m.id), t.msgNomeNivel1, { contexto: mod });
        else if (nomesDeModalidade.has(chave(m.nome))) add("modalidades", CAMPO.modNome(m.id), t.msgNivel1Repetida, { contexto: mod });
        nomesDeModalidade.add(chave(m.nome));
        if (!m.tipo) add("modalidades", CAMPO.modTipo(m.id), t.msgTipoNivel1, { contexto: mod });
        if (!(m.vagas && m.vagas > 0)) add("modalidades", CAMPO.modVagas(m.id), m.vagas == null ? MSG.vagasDaModalidade : MSG.maiorQueZero, { contexto: `${mod}, vagas` });
        if (m.categorias.length === 0) add("modalidades", CAMPO.modCategorias(m.id), t.msgSemNivel2, { contexto: mod });

        const nomesDeCategoria = new Set<string>();
        for (const c of m.categorias) {
            const ctx = t.contextoNivel2(nomeOu(m.nome, t.nivel1SemNome), nomeOu(c.nome, "sem nome"));
            const cat = { contexto: ctx, categoria: { modalidadeId: m.id, categoriaId: c.id } };
            if (vazio(c.nome)) add("modalidades", CAMPO.catNome(c.id), t.msgNomeNivel2, cat);
            else if (nomesDeCategoria.has(chave(c.nome))) add("modalidades", CAMPO.catNome(c.id), t.msgNivel2Repetida, cat);
            nomesDeCategoria.add(chave(c.nome));
            if (c.idadeMin != null && c.idadeMax != null && c.idadeMin > c.idadeMax) add("modalidades", CAMPO.catIdade(c.id), MSG.faixaEtaria, cat);
            // v0.9 (SCE-201): a faixa da categoria respeita a idade mínima do evento (sem faixa, vale a do evento).
            else if (idadeDoEvento > 0 && ((c.idadeMin != null && c.idadeMin < idadeDoEvento) || (c.idadeMax != null && c.idadeMax < idadeDoEvento)))
                add("modalidades", CAMPO.catIdade(c.id), MSG.idadeAbaixoDoEvento(idadeDoEvento), cat);
            // v0.21 (SCE-243): sem campo de vagas na categoria; as vagas são a soma dos lotes (cada lote já exige quantidade).
            // v0.19 (SCE-239): limite próprio da categoria é opcional; o do evento é o teto.
            if (c.limiteComprador != null) {
                if (!(c.limiteComprador >= 1)) add("modalidades", CAMPO.catMaximo(c.id), MSG.umOuMais, { ...cat, contexto: `${ctx}, limite por comprador` });
                else if (regras.limitePorComprador && c.limiteComprador > regras.limitePorComprador)
                    add("modalidades", CAMPO.catMaximo(c.id), MSG.limiteAcimaDoEvento(regras.limitePorComprador), { ...cat, contexto: `${ctx}, limite por comprador` });
            }
            if (c.lotes.length === 0) add("modalidades", CAMPO.catLotes(c.id), t.msgSemLote, cat);
            if (c.pcd && !r.formularioParticipacao) add("modalidades", `campo-cat-${c.id}-pcd`, MSG.formularioPcdInativo, cat);
            c.lotes.forEach((l, i) => {
                const lote = { ...cat, contexto: `${ctx}, ${nomeOu(l.nome, "lote sem nome")}` };
                if (vazio(l.nome)) add("modalidades", CAMPO.loteNome(l.id), MSG.nomeDoLote, lote);
                if (l.valor == null || Number.isNaN(l.valor) || l.valor < 0) add("modalidades", CAMPO.loteValor(l.id), MSG.valorInvalido, lote);
                // v0.70 (SCE-341): quantidade opcional (em branco, usa as vagas da modalidade); preenchida, de 1 até as vagas da modalidade.
                if (l.vagas != null && !(l.vagas > 0)) add("modalidades", CAMPO.loteVagas(l.id), MSG.maiorQueZero, { ...lote, contexto: `${lote.contexto}, quantidade` });
                else if (l.vagas != null && m.vagas && l.vagas > m.vagas) add("modalidades", CAMPO.loteVagas(l.id), MSG.loteAcimaDaModalidade(m.vagas, nomeOu(m.nome, t.nivel1SemNome)), { ...lote, contexto: `${lote.contexto}, quantidade` });
                // v0.71 (SCE-342): com mais de um lote, o lote sem quantidade (usa as vagas da modalidade) precisa de data limite
                // para o próximo começar; com quantidade, a data é opcional (vira quando a quantidade acaba). Datas em ordem crescente.
                const ultimo = i === c.lotes.length - 1;
                const anterior = c.lotes.slice(0, i).reverse().find((x) => x.dataLimite)?.dataLimite;
                if (!l.dataLimite && !ultimo && l.vagas == null) add("modalidades", CAMPO.loteLimite(l.id), MSG.dataLimiteObrigatoria, lote);
                else if (l.dataLimite && l.dataLimite <= agora) add("modalidades", CAMPO.loteLimite(l.id), MSG.dataLimitePassada, lote);
                else if (l.dataLimite && anterior && l.dataLimite <= anterior) add("modalidades", CAMPO.loteLimite(l.id), MSG.dataLimiteForaDeOrdem, lote);
            });
        }
    }

    /* 3. Formulário de inscrição */
    const existentes = new Set(idsDasCategorias(r.modalidades));
    for (const q of r.perguntas) {
        const ctx = { contexto: `Pergunta ${nomeOu(q.titulo, "sem título")}`, pergunta: q.id };
        if (vazio(q.titulo)) add("inscricao", CAMPO.perguntaTexto(q.id), MSG.textoDaPergunta, ctx);
        if (temOpcoes(q.tipo)) {
            if (q.opcoes.length === 0) add("inscricao", CAMPO.perguntaOpcoes(q.id), MSG.semOpcao, ctx);
            for (const o of q.opcoes) if (vazio(o.nome)) add("inscricao", CAMPO.opcaoNome(o.id), MSG.opcaoVazia, ctx);
            // Bloqueante só isto: obrigatória em alguma categoria com todas as opções esgotadas (SCE-111).
            const obrigatoria = Object.entries(q.vinculos).some(([c, v]) => existentes.has(c) && v === "obrigatoria");
            if (obrigatoria && q.opcoes.length > 0 && q.opcoes.every((o) => o.quantidade === 0)) add("inscricao", CAMPO.perguntaOpcoes(q.id), MSG.opcoesEsgotadas, ctx);
        }
    }

    /* 4. Aberturas de vendas (v0.51, SCE-307) */
    const aberturas = aberturasDe(r);
    if (!aberturas.length) add("vendas", CAMPO.aberturas, MSG.semAbertura);
    for (const a of aberturas) {
        const ctx = { contexto: nomeOu(a.nome, "Abertura sem nome") };
        if (vazio(a.nome)) add("vendas", CAMPO.aberturaNome(a.id), MSG.aberturaNome, ctx);
        if (!a.inicio) add("vendas", CAMPO.aberturaInicio(a.id), MSG.aberturaInicio, ctx);
        if (!a.fim) add("vendas", CAMPO.aberturaFim(a.id), MSG.aberturaFim, ctx);
        else if (a.inicio && a.fim <= a.inicio) add("vendas", CAMPO.aberturaFim(a.id), MSG.aberturaFimAntes, ctx);
        a.configuracoes.forEach((c, i) => {
            const cctx = { contexto: a.configuracoes.length > 1 ? `${ctx.contexto}, configuração ${i + 1}` : ctx.contexto };
            if (!c.publico) add("vendas", CAMPO.cfgPublico(a.id, c.id), MSG.cfgPublico, cctx);
            if (!categoriasDaConfiguracao(c, r.modalidades).length) add("vendas", CAMPO.cfgCategorias(a.id, c.id), t.vendaNenhumaCategoria, cctx);
            if (!c.canais.length) add("vendas", CAMPO.cfgCanais(a.id, c.id), MSG.cfgCanais, cctx);
        });
    }

    return p;
}

/** Primeiro erro de cada campo, para o HintText. */
export const errosPorCampo = (pendencias: Pendencia[]) => {
    const e: Record<string, string> = {};
    for (const p of pendencias) e[p.campo] ??= p.texto;
    return e;
};

export const pendenciasDaSecao = (pendencias: Pendencia[], secao: SecaoId) => pendencias.filter((p) => p.secao === secao);

/** Pendências de uma categoria (para o selo na linha da categoria). */
export const pendenciasDaCategoria = (pendencias: Pendencia[], categoriaId: string) => pendencias.filter((p) => p.categoria?.categoriaId === categoriaId);

/* ------------------------------------------------------------------ */
/*  Avisos: não impedem publicar (SCE-112, RN-12)                      */
/* ------------------------------------------------------------------ */

const ehNumero = (v: number | null) => v != null && !Number.isNaN(v);

/** RN-12: o nome da categoria sugere uma regra que não está configurada. */
export function regraSugerida(c: Categoria): { tipo: "idade" | "sexo" | "pcd"; idadeMin?: number; idadeMax?: number; sexo?: "feminino" | "masculino" } | null {
    const nome = c.nome.toLowerCase();
    const semFaixa = c.idadeMin == null && c.idadeMax == null;
    if (semFaixa) {
        const mais = /(\d{1,2})\s*\+|\+\s*(\d{1,2})|(\d{1,2})\s*anos\s*ou\s*mais/.exec(nome);
        if (mais) return { tipo: "idade", idadeMin: Number(mais[1] ?? mais[2] ?? mais[3]) };
        const faixa = /(\d{1,2})\s*(?:a|-|–|até)\s*(\d{1,2})/.exec(nome);
        if (faixa) return Number(faixa[1]) <= Number(faixa[2]) ? { tipo: "idade", idadeMin: Number(faixa[1]), idadeMax: Number(faixa[2]) } : { tipo: "idade" };
        const ate = /até\s*(\d{1,2})/.exec(nome);
        if (ate) return { tipo: "idade", idadeMax: Number(ate[1]) };
        if (/idos|\banos\b|master|sênior|senior/.test(nome)) return { tipo: "idade" };
    }
    if (c.sexo === "todos") {
        if (/feminin|mulher/.test(nome)) return { tipo: "sexo", sexo: "feminino" };
        if (/masculin|homem|homens/.test(nome)) return { tipo: "sexo", sexo: "masculino" };
    }
    // v0.18 (SCE-236): PCD é regra de quem pode se inscrever (lista aprovada pelo formulário de participação).
    if (/\bpcd\b|deficien/.test(nome) && !c.pcd) return { tipo: "pcd" };
    return null;
}

export const textoDaRegraSugerida = (t: Vocabulario, regra: NonNullable<ReturnType<typeof regraSugerida>>) =>
    regra.tipo === "idade" ? t.alertaIdade : regra.tipo === "sexo" ? t.alertaSexo(regra.sexo!) : t.alertaPcd;

/** Quantas inscrições cabem nas categorias em que a pergunta aparece (Infinity = sem limite). */
const capacidade = (r: Rascunho, q: Pergunta) => {
    let total = 0;
    for (const m of r.modalidades) {
        const ligadas = m.categorias.filter((c) => q.vinculos[c.id]);
        if (!ligadas.length) continue;
        const somaCategorias = ligadas.reduce((s, c) => s + vagasDaCategoria(c, m.vagas), 0);
        const daModalidade = m.vagas ?? 0;
        total += Math.min(somaCategorias, daModalidade);
    }
    return total;
};

/** v0.55 (SCE-315): nome que ainda tem "cópia" (vem de duplicar ou copiar). */
export const temCopiaNoNome = (nome: string) => /c[oó]pia/i.test(nome);

export function avisos(r: Rascunho, t: Vocabulario): Pendencia[] {
    const lista: Pendencia[] = [];
    // v0.55 (SCE-315): "cópia" no nome do que o atleta vê (modalidade, categoria, pergunta, abertura). Não impede publicar.
    const MSG_COPIA = 'O nome tem "cópia". Troque por um nome que o atleta entenda';
    for (const m of r.modalidades) {
        if (temCopiaNoNome(m.nome)) lista.push({ secao: "modalidades", campo: CAMPO.modNome(m.id), texto: MSG_COPIA, contexto: t.contextoNivel1(m.nome.trim()) });
        for (const c of m.categorias)
            if (!c.nova && temCopiaNoNome(c.nome))
                lista.push({ secao: "modalidades", campo: CAMPO.catNome(c.id), texto: MSG_COPIA, contexto: t.contextoNivel2(nomeOu(m.nome, t.nivel1SemNome), c.nome.trim()), categoria: { modalidadeId: m.id, categoriaId: c.id } });
    }
    for (const q of r.perguntas) if (temCopiaNoNome(q.titulo)) lista.push({ secao: "inscricao", campo: CAMPO.perguntaTexto(q.id), texto: MSG_COPIA, contexto: `Pergunta ${q.titulo.trim()}`, pergunta: q.id });
    // v0.57 (SCE-322): mesma categoria em duas configurações da abertura, com o mesmo público e um canal em comum.
    for (const a of aberturasDe(r))
        a.configuracoes.forEach((c, i) => {
            const outras = a.configuracoes.slice(0, i).filter((o) => c.publico && o.publico === c.publico && o.canais.some((x) => c.canais.includes(x)));
            if (outras.some((o) => o.categorias.some((id) => c.categorias.includes(id))))
                lista.push({ secao: "vendas", campo: CAMPO.cfgCategorias(a.id, c.id), texto: t.vendaRepetida, contexto: `${a.nome.trim() || "Abertura"}, configuração ${i + 1}` });
        });
    // v0.61 (SCE-328): Vendas em grupo sem o módulo fica no bloco "Necessário para o que você escolheu" da revisão (sem repetir aqui).
    for (const a of aberturasDe(r)) if (temCopiaNoNome(a.nome)) lista.push({ secao: "vendas", campo: CAMPO.aberturaNome(a.id), texto: MSG_COPIA, contexto: a.nome.trim() });
    for (const m of r.modalidades)
        for (const c of m.categorias) {
            const cat = { categoria: { modalidadeId: m.id, categoriaId: c.id }, contexto: t.contextoNivel2(nomeOu(m.nome, t.nivel1SemNome), nomeOu(c.nome, "sem nome")) };
            // v0.8 (SCE-191): lote copiado ou duplicado ainda não revisado.
            for (const l of c.lotes)
                if (l.revisar) lista.push({ secao: "modalidades", campo: CAMPO.loteNome(l.id), texto: MSG.loteARevisar, ajuste: true, ...cat, contexto: `${cat.contexto}, ${nomeOu(l.nome, "lote sem nome")}` });
            // v0.70 (SCE-342): o último lote vira antes do fim das vendas: a categoria para de vender antes da hora.
            const ultimoLote = c.lotes[c.lotes.length - 1];
            const fimDasVendas = aberturasDaCategoria(r, c).reduce((f, a) => (a.fim > f ? a.fim : f), "");
            if (ultimoLote?.dataLimite && fimDasVendas && ultimoLote.dataLimite < fimDasVendas)
                lista.push({ secao: "modalidades", campo: CAMPO.loteLimite(ultimoLote.id), texto: MSG.ultimoLoteAntesDoFim, ...cat, contexto: `${cat.contexto}, ${nomeOu(ultimoLote.nome, "lote sem nome")}` });
            const regra = regraSugerida(c);
            if (regra) lista.push({ secao: "modalidades", campo: CAMPO.catNome(c.id), texto: textoDaRegraSugerida(t, regra), ...cat });
            if (r.perguntas.length > 0 && !r.perguntas.some((q) => q.vinculos[c.id])) lista.push({ secao: "inscricao", campo: CAMPO.catPerguntas(c.id), texto: t.avisoNivel2SemPergunta, ...cat });
        }
    const existentes = new Set(idsDasCategorias(r.modalidades));
    // v0.17 (SCE-227): formulário sem nenhuma pergunta é aviso (não impede publicar).
    if (r.perguntas.length === 0) lista.push({ secao: "inscricao", campo: "secao-inscricao", texto: t.avisoFormularioVazio });
    for (const q of r.perguntas) {
        const ctx = { contexto: `Pergunta ${nomeOu(q.titulo, "sem título")}`, pergunta: q.id };
        // v0.5 (SCE-172): estoque de opção que veio de outro evento pede revisão (não impede publicar).
        if (precisaDefinirEstoque(q)) lista.push({ secao: "inscricao", campo: CAMPO.perguntaOpcoes(q.id), texto: t.avisoRevisarQuantidade, ...ctx });
        if (existentes.size && !Object.keys(q.vinculos).some((c) => existentes.has(c)))
            lista.push({ secao: "inscricao", campo: CAMPO.perguntaVinculo(q.id), texto: t.avisoPerguntaSemVinculo, ...ctx });
        else if (temOpcoes(q.tipo) && q.opcoes.length && q.opcoes.every((o) => ehNumero(o.quantidade)) && q.opcoes.some((o) => (o.quantidade ?? 0) > 0)) {
            const soma = q.opcoes.reduce((s, o) => s + (o.quantidade ?? 0), 0);
            const cap = capacidade(r, q);
            if (cap === Infinity) lista.push({ secao: "inscricao", campo: CAMPO.perguntaOpcoes(q.id), texto: t.avisoQuantidadeSemLimite, ...ctx });
            else if (soma < cap) lista.push({ secao: "inscricao", campo: CAMPO.perguntaOpcoes(q.id), texto: t.avisoQuantidade(soma, cap), ...ctx });
        }
    }
    return lista;
}
