import { Navigate, Route, Routes } from "react-router";
import { AberturasDeVendas } from "../aberturas-de-vendas/pages/AberturasDeVendas";
import { AlterarPedido } from "../alteracoes-pos-compra/pages/AlterarPedido";
import { DetalhePedido as DetalhePedidoPosCompra } from "../alteracoes-pos-compra/pages/DetalhePedido";
import { Pedidos as PedidosPosCompra } from "../alteracoes-pos-compra/pages/Pedidos";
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
import { ControleDeEntradaV2Rota } from "../controle-de-entrada/pages/controle-de-entrada-v2";
import { ExperimentoImportacao } from "../importacao-em-lote/components/ui-importacao";
import { ImportarPlanilha } from "../importacao-em-lote/pages/importar-planilha";
import { IngressosImportacao } from "../importacao-em-lote/pages/ingressos";
import { BaseDeComissarios } from "../comissarios-e-equipe/comissarios/pages/base-de-comissarios";
import { PerfilDoComissario } from "../comissarios-e-equipe/comissarios/pages/perfil-do-comissario";
import { RelatorioComissarios } from "../comissarios-e-equipe/comissarios/pages/relatorio-comissarios";
import { InscricaoDeComissario } from "../comissarios-e-equipe/comissarios/pages/inscricao";
import { ConviteDoComissario } from "../comissarios-e-equipe/comissarios/pages/convite";
import { ConviteDeMembro } from "../comissarios-e-equipe/comissarios/pages/convite-de-membro";
import { CortesiaPorMeta } from "../comissarios-e-equipe/comissarios/pages/cortesia";
import { EquipeEComissarios } from "../comissarios-e-equipe/equipe-e-comissarios/pages/equipe-e-comissarios";
import { GrupoDaEquipe } from "../comissarios-e-equipe/equipe-e-comissarios/pages/grupo";
import { CanalDoGrupo } from "../comissarios-e-equipe/equipe-e-comissarios/pages/canal-do-grupo";
import { RedirecionarComissario } from "../comissarios-e-equipe/equipe-e-comissarios/pages/redirecionar-comissario";
import { SelecionarDaBase } from "../comissarios-e-equipe/equipe-e-comissarios/pages/selecionar-da-base";
import { MateriaisDeDivulgacao } from "../comissarios-e-equipe/equipe-e-comissarios/pages/materiais";
import { EventosFreepass, InicioFreepass } from "../comissarios-e-equipe/freepass/pages/eventos";
import { VendasNoEvento as FreepassVendasNoEvento } from "../comissarios-e-equipe/freepass/pages/vendas-no-evento";
import { Recebimentos as FreepassRecebimentos } from "../comissarios-e-equipe/freepass/pages/recebimentos";
import { RemixProvider } from "./remix/remix-context";

/** Backstage antigo: o Backstage inteiro como estava em 30/10/2026 (`ff22ef8`), antes da troca de layout.
 *  As rotas são as daquela data com `/backstage-old` no lugar de `/backstage`. Os providers são os
 *  da época, separados dos do Backstage atual, na mesma ordem em que o App os montava. */
export function BackstageOldRotas() {
    return (
        <RemixProvider>
            <CortesiasProvider>
                <PerguntasProvider>
                    <PesquisasProvider>
                        <EquipeProvider>
                            <EquipeV2Provider>
                                <EquipeV3Provider>
                                    <Routes>
                                        {/* A página inicial de todo Backstage é Eventos (BKO-07); o Início de 30/10 (home/) fica sem rota. */}
                                        <Route index element={<Navigate to="/backstage-old/eventos" replace />} />
                                        <Route path="eventos" element={<Eventos />} />
                                        <Route path="evento/visao-geral" element={<VisaoGeralEvento />} />
                                        <Route path="informacoes-evento" element={<InformacoesEvento />} />
                                        <Route path="pedidos" element={<PedidosPosCompra />} />
                                        <Route path="pedidos/:pedidoId" element={<DetalhePedidoPosCompra />} />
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
                                        {/* Controle de entrada (18/12/2026): a V2 virou a versão única, no link e no menu. A versão anterior fica no código só como referência, sem rota.
                                            Os links antigos (…/controle-de-entrada-v2, …/v2, …/v3) levam para ela. */}
                                        <Route path="controle-de-entrada" element={<ControleDeEntradaV2Rota />} />
                                        <Route path="controle-de-entrada-v2" element={<Navigate to="/backstage-old/controle-de-entrada" replace />} />
                                        <Route path="controle-de-entrada/*" element={<Navigate to="/backstage-old/controle-de-entrada" replace />} />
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
                                        {/* Comissários e Equipe e comissários, copiados do Backstage atual em 28/12/2026 (BKO-08). */}
                                        <Route path="evento/equipe" element={<EquipeEComissarios />} />
                                        <Route path="evento/equipe/selecionar" element={<SelecionarDaBase />} />
                                        <Route path="evento/equipe/materiais" element={<MateriaisDeDivulgacao />} />
                                        <Route path="evento/equipe/:grupoId" element={<GrupoDaEquipe />} />
                                        <Route path="evento/equipe/:grupoId/canal/:canal" element={<CanalDoGrupo />} />
                                        <Route path="relatorios/comissarios" element={<RelatorioComissarios />} />
                                        <Route path="comissarios" element={<BaseDeComissarios />} />
                                        <Route path="comissarios/:comissarioId" element={<PerfilDoComissario />} />
                                        <Route path="comissarios/inscricao/:organizacaoId" element={<InscricaoDeComissario />} />
                                        <Route path="comissarios/convite/:grupoId" element={<ConviteDoComissario />} />
                                        <Route path="comissarios/convite-membro/:comissarioId" element={<ConviteDeMembro />} />
                                        <Route path="comissarios/cortesia/:ingressoId" element={<CortesiaPorMeta />} />
                                        <Route path="evento/comissarios" element={<Navigate to="/backstage-old/evento/equipe" replace />} />
                                        <Route path="evento/comissarios/:id" element={<RedirecionarComissario />} />
                                        <Route path="freepass" element={<InicioFreepass />} />
                                        <Route path="freepass/eventos" element={<EventosFreepass />} />
                                        <Route path="freepass/vendas" element={<EventosFreepass funcao="vendas" />} />
                                        <Route path="freepass/cortesias/eventos" element={<EventosFreepass funcao="cortesia" />} />
                                        <Route path="freepass/bilheteria/eventos" element={<EventosFreepass funcao="bilheteria" />} />
                                        <Route path="freepass/recebimentos" element={<FreepassRecebimentos />} />
                                        <Route path="freepass/evento/vendas" element={<FreepassVendasNoEvento />} />
                                        <Route path="freepass/cortesias" element={<Navigate to="/backstage-old/cortesias" replace />} />
                                        <Route path="freepass/bilheteria" element={<Navigate to="/backstage-old/bilheteria" replace />} />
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
