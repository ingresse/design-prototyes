import { Navigate, Route, Routes } from "react-router";
import { AberturasDeVendas } from "../aberturas-de-vendas/pages/AberturasDeVendas";
import { AlterarPedido } from "../alteracoes-pos-compra/pages/AlterarPedido";
import { EditarEvento } from "../pedidos/pages/editar-evento";
import { Emails as EmailsTroca } from "../pedidos/pages/emails";
import { Pedido } from "../pedidos/pages/pedido";
import { Pedidos } from "../pedidos/pages/pedidos";
import { BorderoTroca, TransacoesTroca } from "../pedidos/pages/relatorios-troca";
import { RevisarAlteracoes } from "../pedidos/pages/revisar-alteracoes";
import { CriarEventoAssistente } from "../sports-criar-evento/pages/criar-evento-assistente";
import { EscolherInicio } from "../sports-criar-evento/pages/escolher-inicio";
import { SeusEventos } from "../sports-criar-evento/pages/seus-eventos";
import { IngressoPdf } from "../bilheteria/pages/IngressoPdf";
import { PedidosBilheteria } from "../bilheteria/pages/Pedidos";
import { VenderIngressos } from "../bilheteria/pages/VenderIngressos";
import { Itens as CatalogoItens } from "../catalogo/pages/Itens";
import { ChaveDeAcesso } from "../chave-de-acesso/pages/ChaveDeAcesso";
import { ListaChaves } from "../chave-de-acesso/pages/ListaChaves";
import { VincularItens } from "../chave-de-acesso/pages/VincularItens";
import { CortesiasProvider } from "../cortesias/data/cortesias-store";
import { EmissaoCortesias } from "../cortesias/pages/EmissaoCortesias";
import { RelatorioPedidos } from "../cortesias/pages/RelatorioPedidos";
import { SelecaoItens } from "../cortesias/pages/SelecaoItens";
import { VerificacaoFinal } from "../cortesias/pages/VerificacaoFinal";
import { EquipeProvider } from "../equipe-de-operacao/data/equipe-store";
import { CriarGrupo as CriarGrupoOperacao } from "../equipe-de-operacao/pages/CriarGrupo";
import { DetalheGrupo as DetalheGrupoOperacao } from "../equipe-de-operacao/pages/DetalheGrupo";
import { EditarItensCotas } from "../equipe-de-operacao/pages/EditarItensCotas";
import { EditarOperadores } from "../equipe-de-operacao/pages/EditarOperadores";
import { EquipeDeOperacao } from "../equipe-de-operacao/pages/EquipeDeOperacao";
import { EquipeV2Provider } from "../equipe-de-operacao-v2/data/equipe-v2-store";
import { CriarGrupoV2 } from "../equipe-de-operacao-v2/pages/CriarGrupoV2";
import { DetalheGrupoV2 } from "../equipe-de-operacao-v2/pages/DetalheGrupoV2";
import { EquipeDeOperacaoV2 } from "../equipe-de-operacao-v2/pages/EquipeDeOperacaoV2";
import { EquipeV3Provider } from "../equipe-de-operacao-v3/data/equipe-v3-store";
import { CriarGrupoV3 } from "../equipe-de-operacao-v3/pages/CriarGrupoV3";
import { DetalheGrupoV3 } from "../equipe-de-operacao-v3/pages/DetalheGrupoV3";
import { EquipeDeOperacaoV3 } from "../equipe-de-operacao-v3/pages/EquipeDeOperacaoV3";
import { EquipeEPermissoes } from "../equipe-e-permissoes/pages/EquipeEPermissoes";
import { NovoMembro } from "../equipe-e-permissoes/pages/NovoMembro";
import { Eventos } from "../eventos/pages/Eventos";
import { InformacoesEvento } from "../eventos/pages/InformacoesEvento";
import { VisaoGeralEvento } from "../eventos/pages/VisaoGeralEvento";
import { EditarGrupos } from "../ingressos/pages/EditarGrupos";
import { Formulario as IngressosFormulario } from "../ingressos/pages/Formulario";
import { Ingressos as CatalogoIngressos } from "../ingressos/pages/Ingressos";
import { PreVenda } from "../marketing/pages/PreVenda";
import { CriarCargo } from "../membros/pages/CriarCargo";
import { Membros } from "../membros/pages/Membros";
import { MembrosV2 } from "../membros-v2/pages/MembrosV2";
import { NovoGrupoV2 } from "../membros-v2/pages/NovoGrupoV2";
import { PerguntasProvider } from "../perguntas/data/perguntas-store";
import { PerguntaForm } from "../perguntas/pages/PerguntaForm";
import { Perguntas } from "../perguntas/pages/Perguntas";
import { NovaPermissao } from "../permissao-envio/pages/NovaPermissao";
import { PermissaoEnvio } from "../permissao-envio/pages/PermissaoEnvio";
import { PesquisasProvider } from "../pesquisas/data/pesquisas-store";
import { Pesquisas } from "../pesquisas/pages/Pesquisas";
import { VinculosPergunta } from "../pesquisas/pages/VinculosPergunta";
import { FormulariosParticipacao } from "../publico/pages/FormulariosParticipacao";
import { Publico } from "../publico/pages/Publico";
import { SolicitacoesParticipacao } from "../publico/pages/SolicitacoesParticipacao";
import { Acesso } from "../relatorios/pages/Acesso";
import { Bordero } from "../relatorios/pages/Bordero";
import { Comparativos } from "../relatorios/pages/Comparativos";
import { Questionarios } from "../relatorios/pages/Questionarios";
import { RelatorioPersonalizado } from "../relatorios/pages/RelatorioPersonalizado";
import { Transacoes } from "../relatorios/pages/Transacoes";
import { Transacoes2 } from "../relatorios/pages/Transacoes2";
import { Transacoes3 } from "../relatorios/pages/Transacoes3";
import { Transferencias } from "../relatorios/pages/Transferencias";
import { VendasPorGrupo } from "../relatorios/pages/VendasPorGrupo";
import { ExperimentoImportacao } from "../importacao-em-lote/components/ui-importacao";
import { ImportarPlanilha } from "../importacao-em-lote/pages/importar-planilha";
import { IngressosImportacao } from "../importacao-em-lote/pages/ingressos";
import { RemixProvider } from "./remix/remix-context";

/** Backstage Sports: cópia do Backstage antigo (`/backstage-old`, o Backstage de 30/10/2026, `ff22ef8`)
 *  com `/backstage-sports` no lugar de `/backstage-old`, mais o que o branch `dev` acrescentou em
 *  `/backstage`: Pedidos com a troca de inscrição (no lugar da lista de pedidos antiga) e o Criar
 *  evento esportivo. Os providers são os do Backstage antigo, separados dos do Backstage atual. O link
 *  de pagamento da troca é página do participante e fica fora daqui, em `/troca-sports/link/:id`
 *  (App.tsx), para não pegar o tema do Backstage. */
export function BackstageSportsRotas() {
    return (
        <RemixProvider>
            <CortesiasProvider>
                <PerguntasProvider>
                    <PesquisasProvider>
                        <EquipeProvider>
                            <EquipeV2Provider>
                                <EquipeV3Provider>
                                    <Routes>
                                        {/* A página inicial de todo Backstage é Eventos (BSP-10); o Início de 30/10 (home/) fica sem rota. */}
                                        <Route index element={<Navigate to="/backstage-sports/eventos" replace />} />
                                        <Route path="eventos" element={<Eventos />} />
                                        <Route path="evento/visao-geral" element={<VisaoGeralEvento />} />
                                        <Route path="informacoes-evento" element={<InformacoesEvento />} />
                                        {/* Do dev: Pedidos com a troca de inscrição no lugar da lista e do detalhe antigos. */}
                                        <Route path="pedidos" element={<Pedidos />} />
                                        <Route path="pedidos/:id" element={<Pedido />} />
                                        <Route path="pedidos/:id/revisar" element={<RevisarAlteracoes />} />
                                        <Route path="pedidos/relatorios/transacoes" element={<TransacoesTroca />} />
                                        <Route path="pedidos/relatorios/bordero" element={<BorderoTroca />} />
                                        <Route path="pedidos/emails" element={<EmailsTroca />} />
                                        <Route path="evento/editar" element={<EditarEvento />} />
                                        {/* Do dev: Criar evento esportivo, com o próprio shell (sem o BackstageLayout). */}
                                        <Route path="sports" element={<SeusEventos />} />
                                        <Route path="sports/criar-evento" element={<EscolherInicio />} />
                                        <Route path="sports/criar-evento/assistente" element={<CriarEventoAssistente />} />
                                        <Route path="sports/criar-evento/pagina" element={<Navigate to="/backstage-sports/sports/criar-evento/assistente" replace />} />
                                        <Route path="pedidos/:pedidoId/transferir" element={<AlterarPedido verbo="transferir" />} />
                                        <Route path="pedidos/:pedidoId/trocar" element={<AlterarPedido verbo="trocar" />} />
                                        <Route path="pedidos/:pedidoId/formulario" element={<AlterarPedido verbo="formulario" />} />
                                        <Route path="membros" element={<Membros />} />
                                        <Route path="membros/criar-cargo" element={<CriarCargo />} />
                                        <Route path="membros/cargos/:id/editar" element={<CriarCargo />} />
                                        <Route path="membros-v2" element={<MembrosV2 />} />
                                        <Route path="membros-v2/grupos/novo" element={<NovoGrupoV2 />} />
                                        <Route path="equipe-de-operacao" element={<EquipeDeOperacao />} />
                                        {/* v2: o grupo ganha permissões de cortesia, PDV e bilheteria, cada uma com sua cota. */}
                                        <Route path="equipe-de-operacao/v2" element={<EquipeDeOperacaoV2 />} />
                                        <Route path="equipe-de-operacao/v2/criar" element={<CriarGrupoV2 />} />
                                        <Route path="equipe-de-operacao/v2/:grupoId" element={<DetalheGrupoV2 />} />
                                        <Route path="equipe-de-operacao/v2/:grupoId/editar" element={<CriarGrupoV2 />} />
                                        {/* v3: Gerenciamento de cotas, variação sobre a v2. */}
                                        <Route path="equipe-de-operacao/v3" element={<EquipeDeOperacaoV3 />} />
                                        <Route path="equipe-de-operacao/v3/criar" element={<CriarGrupoV3 />} />
                                        <Route path="equipe-de-operacao/v3/:grupoId" element={<DetalheGrupoV3 />} />
                                        <Route path="equipe-de-operacao/v3/:grupoId/editar" element={<CriarGrupoV3 />} />
                                        {/* Experimento: criar ingressos automaticamente por planilha, na tela de Ingressos do evento "Seleção Feminina em Campo". */}
                                        <Route path="importacao-em-lote" element={<ExperimentoImportacao />}>
                                            <Route index element={<IngressosImportacao />} />
                                            <Route path="importar" element={<ImportarPlanilha />} />
                                        </Route>
                                        <Route path="equipe-de-operacao/criar" element={<CriarGrupoOperacao />} />
                                        <Route path="equipe-de-operacao/:grupoId" element={<DetalheGrupoOperacao />} />
                                        <Route path="equipe-de-operacao/:grupoId/editar-itens" element={<EditarItensCotas />} />
                                        <Route path="equipe-de-operacao/:grupoId/editar-operadores" element={<EditarOperadores />} />
                                        <Route path="bilheteria" element={<PedidosBilheteria />} />
                                        <Route path="bilheteria/vender" element={<VenderIngressos />} />
                                        <Route path="bilheteria/ingresso-pdf" element={<IngressoPdf />} />
                                        <Route path="cortesias" element={<RelatorioPedidos />} />
                                        <Route path="permissao-envio" element={<PermissaoEnvio />} />
                                        <Route path="permissao-envio/nova" element={<NovaPermissao />} />
                                        <Route path="permissao-envio/:id/editar" element={<NovaPermissao />} />
                                        <Route path="equipe-e-permissoes" element={<EquipeEPermissoes />} />
                                        <Route path="equipe-e-permissoes/novo" element={<NovoMembro />} />
                                        <Route path="equipe-e-permissoes/:id/editar" element={<NovoMembro />} />
                                        <Route path="itens" element={<SelecaoItens />} />
                                        <Route path="destinatarios" element={<EmissaoCortesias />} />
                                        <Route path="verificacao" element={<VerificacaoFinal />} />
                                        <Route path="relatorios/vendas-por-grupo" element={<VendasPorGrupo />} />
                                        <Route path="relatorios/transacoes" element={<Transacoes />} />
                                        <Route path="relatorios/transacoes2" element={<Transacoes2 />} />
                                        <Route path="relatorios/transacoes3" element={<Transacoes3 />} />
                                        <Route path="relatorios/acesso" element={<Acesso />} />
                                        <Route path="relatorios/bordero" element={<Bordero />} />
                                        <Route path="relatorios/transferencias" element={<Transferencias />} />
                                        <Route path="relatorios/comparativos" element={<Comparativos />} />
                                        <Route path="relatorios/questionarios" element={<Questionarios />} />
                                        <Route path="relatorios/relatorio-personalizado" element={<RelatorioPersonalizado />} />
                                        <Route path="marketing/chave-de-acesso" element={<ChaveDeAcesso />} />
                                        <Route path="marketing/chave-de-acesso/vincular-itens" element={<VincularItens />} />
                                        <Route path="marketing/chave-de-acesso/lista" element={<ListaChaves />} />
                                        <Route path="marketing/pre-venda" element={<PreVenda />} />
                                        <Route path="catalogo/itens" element={<CatalogoItens />} />
                                        <Route path="catalogo/ingressos" element={<CatalogoIngressos />} />
                                        <Route path="catalogo/ingressos/formulario" element={<IngressosFormulario />} />
                                        <Route path="catalogo/ingressos/editar-grupos" element={<EditarGrupos />} />
                                        <Route path="catalogo/aberturas-de-vendas" element={<AberturasDeVendas />} />
                                        <Route path="perguntas" element={<Perguntas />} />
                                        <Route path="perguntas/nova" element={<PerguntaForm />} />
                                        <Route path="perguntas/:id/editar" element={<PerguntaForm />} />
                                        <Route path="pesquisas" element={<Pesquisas />} />
                                        <Route path="pesquisas/:perguntaId/vinculos" element={<VinculosPergunta />} />
                                        <Route path="publico" element={<Publico />} />
                                        <Route path="publico/formularios" element={<FormulariosParticipacao />} />
                                        <Route path="publico/solicitacoes" element={<SolicitacoesParticipacao />} />
                                    </Routes>
                                </EquipeV3Provider>
                            </EquipeV2Provider>
                        </EquipeProvider>
                    </PesquisasProvider>
                </PerguntasProvider>
            </CortesiasProvider>
        </RemixProvider>
    );
}
