import { Ajustes as AjustesDaOrganizacao } from '../produtos/backstage/organizacoes/pages/ajustes';
import { useLayoutEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { FundoDoBody } from './components/fundo-do-body';
import { Toaster } from 'sonner';
import { useTheme } from '../providers/theme-provider';
import { lerRun, rotaNoEscuro, testeNoEscuro } from '../lib/usability';
import { ScenarioControls } from '../app/components/ui/ScenarioControls';
import { TicketPurchaseScreen } from '../app/components/TicketPurchaseScreen';
import { ProductSelection } from '../app/components/ProductSelection';
import { CymaticsShowcase } from '../app/components/CymaticsShowcase';
import { CortesiasProvider } from '../produtos/backstage/cortesias/data/cortesias-store';
import { SelecaoOrganizacao } from '../produtos/backstage/organizacoes/pages/SelecaoOrganizacao';
import { RemixProvider } from '../produtos/backstage/components/remix/remix-context';
import { EmissaoCortesias } from '../produtos/backstage/cortesias/pages/EmissaoCortesias';
import { RelatorioPedidos } from '../produtos/backstage/cortesias/pages/RelatorioPedidos';
import { SelecaoItens } from '../produtos/backstage/cortesias/pages/SelecaoItens';
import { VerificacaoFinal } from '../produtos/backstage/cortesias/pages/VerificacaoFinal';
import { Acesso } from '../produtos/backstage/relatorios/pages/Acesso';
import { Bordero } from '../produtos/backstage/relatorios/pages/Bordero';
import { Comparativos } from '../produtos/backstage/relatorios/pages/Comparativos';
import { Transacoes } from '../produtos/backstage/relatorios/pages/Transacoes';
import { Transferencias } from '../produtos/backstage/relatorios/pages/Transferencias';
import { VendasPorGrupo } from '../produtos/backstage/relatorios/pages/VendasPorGrupo';
import { Questionarios } from '../produtos/backstage/relatorios/pages/Questionarios';
import { RelatorioPersonalizado } from '../produtos/backstage/relatorios/pages/RelatorioPersonalizado';
import { Eventos as BackstageEventos } from '../produtos/backstage/eventos/pages/Eventos';
import { CriarEvento as BackstageCriarEvento } from '../produtos/backstage/eventos/pages/CriarEvento';
import { EscolherInicio as SportsEscolherInicio } from '../produtos/backstage/sports-criar-evento/pages/escolher-inicio';
import { SeusEventos as SportsSeusEventos } from '../produtos/backstage/sports-criar-evento/pages/seus-eventos';
import { CriarEventoAssistente as SportsCriarEventoAssistente } from '../produtos/backstage/sports-criar-evento/pages/criar-evento-assistente';
import { VisaoGeralEvento } from '../produtos/backstage/eventos/pages/VisaoGeralEvento';
import { InformacoesEvento } from '../produtos/backstage/eventos/pages/InformacoesEvento';
import { Categorias as BackstageCategorias } from '../produtos/backstage/categorias/pages/categorias';
import { Membros } from '../produtos/backstage/membros/pages/Membros';
import { CriarCargo } from '../produtos/backstage/membros/pages/CriarCargo';
import { EquipeEComissarios } from '../produtos/backstage/equipe-e-comissarios/pages/equipe-e-comissarios';
import { GrupoDaEquipe } from '../produtos/backstage/equipe-e-comissarios/pages/grupo';
import { CanalDoGrupo } from '../produtos/backstage/equipe-e-comissarios/pages/canal-do-grupo';
import { RedirecionarComissario } from '../produtos/backstage/equipe-e-comissarios/pages/redirecionar-comissario';
import { BackstageOldRotas } from '../produtos/backstage-old/components/backstage-old-rotas';
import { BackstageSportsRotas } from '../produtos/backstage-sports/components/backstage-sports-rotas';
import { LinkPagamento as LinkPagamentoSports } from '../produtos/backstage-sports/pedidos/pages/link-pagamento';
import { RelatorioComissarios } from '../produtos/backstage/comissarios/pages/relatorio-comissarios';
import { BaseDeComissarios } from '../produtos/backstage/comissarios/pages/base-de-comissarios';
import { PerfilDoComissario } from '../produtos/backstage/comissarios/pages/perfil-do-comissario';
import { InscricaoDeComissario } from '../produtos/backstage/comissarios/pages/inscricao';
import { ConviteDoComissario } from '../produtos/backstage/comissarios/pages/convite';
import { ConviteDeMembro } from '../produtos/backstage/comissarios/pages/convite-de-membro';
import { CortesiaPorMeta } from '../produtos/backstage/comissarios/pages/cortesia';
import { SelecionarDaBase } from '../produtos/backstage/equipe-e-comissarios/pages/selecionar-da-base';
import { MateriaisDeDivulgacao } from '../produtos/backstage/equipe-e-comissarios/pages/materiais';
import { ChaveDeAcesso } from '../produtos/backstage/chave-de-acesso/pages/ChaveDeAcesso';
import { VenderIngressos } from '../produtos/backstage/bilheteria/pages/VenderIngressos';
import { IngressoPdf } from '../produtos/backstage/bilheteria/pages/IngressoPdf';
import { PedidosBilheteria } from '../produtos/backstage/bilheteria/pages/Pedidos';
import { VincularItens } from '../produtos/backstage/chave-de-acesso/pages/VincularItens';
import { ListaChaves } from '../produtos/backstage/chave-de-acesso/pages/ListaChaves';
import { PixelDeRastreamento } from '../produtos/backstage/pixel-de-rastreamento/pages/pixel-de-rastreamento';
import { ListaDeEspera as BackstageListaDeEspera } from '../produtos/backstage/lista-de-espera/pages/lista-de-espera';
import { ConviteListaDeEspera } from '../produtos/marketplace/selecao-e-atribuicao/pages/convite-lista-de-espera';
import { Etiquetas } from '../produtos/backstage/etiquetas/pages/etiquetas';
import { Cupons } from '../produtos/backstage/cupons/pages/cupons';
import { LotesSincronizados } from '../produtos/backstage/lotes-sincronizados/pages/lotes-sincronizados';
import { NovoConjunto } from '../produtos/backstage/lotes-sincronizados/pages/novo-conjunto';
import { ComprasEmGrupoPagina } from '../produtos/backstage/compras-em-grupo/pages/compras-em-grupo';
import { TermosDeUso } from '../produtos/backstage/termos-de-uso/pages/termos-de-uso';
import { MapaDoConcierge } from '../produtos/backstage/concierge/pages/mapa';
import { PedidosDoConcierge } from '../produtos/backstage/concierge/pages/pedidos';
import { PedidoDoConcierge } from '../produtos/backstage/concierge/pages/pedido';
import { OperacaoDoConcierge } from '../produtos/backstage/concierge/pages/operacao';
import { EspacosDoConcierge } from '../produtos/backstage/concierge/pages/espacos';
import { CompraPeloMapa, CompraPronta } from '../produtos/backstage/concierge/pages/compra';
import { PagarCota } from '../produtos/backstage/concierge/pages/cota';
import { MapasInterativos } from '../produtos/backstage/mapas-interativos/pages/mapas-interativos';
import { EditorDeMapa } from '../produtos/backstage/mapas-interativos/pages/editor-de-mapa';
import { ListaDeUsuarios } from '../produtos/backstage/relatorios/pages/lista-de-usuarios';
import { Financas } from '../produtos/backstage/financas/pages/financas';
import { Segmentacoes } from '../produtos/backstage/segmentacoes/pages/segmentacoes';
import { Segmento } from '../produtos/backstage/segmentacoes/pages/segmento';
import { PedidoDeGrupo } from '../produtos/marketplace/pedido-de-grupo/pages/pedido-de-grupo';
import { SeletorTimes } from '../produtos/futebol/landing-pages/pages/SeletorTimes';
import { Gremio } from '../produtos/futebol/landing-pages/pages/Gremio';
import { ListaDeMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/lista-de-multieventos';
import { InformacoesDoMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/informacoes-do-multieventos';
import { PacotesDoMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/pacotes-do-multieventos';
import { AssistenteDoPacote } from '../produtos/backstage/pacotes-multieventos/pages/assistente-do-pacote';
import { DetalheDoPacote } from '../produtos/backstage/pacotes-multieventos/pages/detalhe-do-pacote';
import { AberturasDoMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/aberturas-do-multieventos';
import { RelatoriosDoMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/relatorios-do-multieventos';
import { MarketingDoMultieventos } from '../produtos/backstage/pacotes-multieventos/pages/marketing-do-multieventos';
import { CompraDePacotes } from '../produtos/futebol/pacotes-multieventos/pages/compra-de-pacotes';
import { Botafogo } from '../produtos/futebol/landing-pages/pages/Botafogo';
import { SiteEstatico } from './components/SiteEstatico';
import { AberturasDeVendas } from '../produtos/backstage/aberturas-de-vendas/pages/AberturasDeVendas';
import { Questionario } from '../produtos/backstage/questionario/pages/Questionario';
import { PerguntaDetalhe } from '../produtos/backstage/questionario/pages/PerguntaDetalhe';
import { Ingressos as ItensIngressos } from '../produtos/backstage/itens/pages/Ingressos';
import { IngressoDetalhe as ItensIngressoDetalhe } from '../produtos/backstage/itens/pages/IngressoDetalhe';
import { Produtos as ItensProdutos } from '../produtos/backstage/itens/pages/Produtos';
import { ProdutoDetalhe as ItensProdutoDetalhe } from '../produtos/backstage/itens/pages/ProdutoDetalhe';
import { ProdutosDaOrganizacao } from '../produtos/backstage/produtos-organizacao/pages/ProdutosDaOrganizacao';
import { ProdutoDaOrganizacaoDetalhe } from '../produtos/backstage/produtos-organizacao/pages/ProdutoDaOrganizacaoDetalhe';
import { LayoutDeItens } from '../produtos/backstage/itens/pages/layout-de-itens';
import { Combos as ItensCombos } from '../produtos/backstage/itens/pages/Combos';
import { ComboDetalhe as ItensComboDetalhe } from '../produtos/backstage/itens/pages/ComboDetalhe';
import { Configuracoes as ItensConfiguracoes } from '../produtos/backstage/itens/pages/Configuracoes';
import { PerguntasProvider } from '../produtos/backstage/perguntas/data/perguntas-store';
import { PesquisasProvider } from '../produtos/backstage/pesquisas/data/pesquisas-store';
import { SelecaoEAtribuicao } from '../produtos/marketplace/selecao-e-atribuicao/pages/SelecaoEAtribuicao';
import { Config as MarketplaceConfig } from '../produtos/marketplace/selecao-e-atribuicao/pages/Config';
import { Sucesso as MarketplaceSucesso } from '../produtos/marketplace/selecao-e-atribuicao/pages/Sucesso';
import { MeiaEntrada as MarketplaceMeiaEntrada } from '../produtos/marketplace/selecao-e-atribuicao/pages/MeiaEntrada';
import { SelecaoEAtribuicao as TotemSelecaoEAtribuicao } from '../produtos/totem/selecao-e-atribuicao/pages/SelecaoEAtribuicao';
import { Config as TotemConfig } from '../produtos/totem/selecao-e-atribuicao/pages/Config';
import { Sucesso as TotemSucesso } from '../produtos/totem/selecao-e-atribuicao/pages/Sucesso';
import { MeiaEntrada as TotemMeiaEntrada } from '../produtos/totem/selecao-e-atribuicao/pages/MeiaEntrada';
import { Home as IngresseAppHome } from '../produtos/ingresse-app/home/pages/Home';
import { Carteira as IngresseAppCarteira } from '../produtos/ingresse-app/carteira/pages/Carteira';
import { Ingressos as IngresseAppIngressos } from '../produtos/ingresse-app/ingressos/pages/Ingressos';
import { IngressoDetalhe as IngresseAppIngressoDetalhe } from '../produtos/ingresse-app/ingressos/pages/IngressoDetalhe';
import { TrocarIngresso as IngresseAppTrocarIngresso } from '../produtos/ingresse-app/ingressos/pages/TrocarIngresso';
import { TrocarPagamento as IngresseAppTrocarPagamento } from '../produtos/ingresse-app/ingressos/pages/TrocarPagamento';
import { TrocarPagamentoPix as IngresseAppTrocarPagamentoPix } from '../produtos/ingresse-app/ingressos/pages/TrocarPagamentoPix';
import { TrocarPagamentoCartao as IngresseAppTrocarPagamentoCartao } from '../produtos/ingresse-app/ingressos/pages/TrocarPagamentoCartao';
import { TrocaSucesso as IngresseAppTrocaSucesso } from '../produtos/ingresse-app/ingressos/pages/TrocaSucesso';
import { ComboDetalhe as IngresseAppComboDetalhe } from '../produtos/ingresse-app/ingressos/pages/ComboDetalhe';
import { EditarFormulario as IngresseAppEditarFormulario } from '../produtos/ingresse-app/ingressos/pages/EditarFormulario';
import { ProdutoDetalhe as IngresseAppProdutoDetalhe } from '../produtos/ingresse-app/ingressos/pages/ProdutoDetalhe';
import { TransferirIngresso as IngresseAppTransferir } from '../produtos/ingresse-app/ingressos/pages/TransferirIngresso';
import { TransferirDependente as IngresseAppTransferirDependente } from '../produtos/ingresse-app/ingressos/pages/TransferirDependente';
import { CadastrarDependente as IngresseAppCadastrarDependente } from '../produtos/ingresse-app/ingressos/pages/CadastrarDependente';
import { TransferenciaPagamento as IngresseAppTransferenciaPagamento } from '../produtos/ingresse-app/ingressos/pages/TransferenciaPagamento';
import { PagamentoCartao as IngresseAppPagamentoCartao } from '../produtos/ingresse-app/ingressos/pages/PagamentoCartao';
import { PagamentoPix as IngresseAppPagamentoPix } from '../produtos/ingresse-app/ingressos/pages/PagamentoPix';
import { TransferenciaSucesso as IngresseAppTransferenciaSucesso } from '../produtos/ingresse-app/ingressos/pages/TransferenciaSucesso';
import { TransferenciaProcessando as IngresseAppTransferenciaProcessando } from '../produtos/ingresse-app/ingressos/pages/TransferenciaProcessando';
import { Perfil as IngresseAppPerfil } from '../produtos/ingresse-app/perfil/pages/Perfil';
import { Dependentes as IngresseAppDependentes } from '../produtos/ingresse-app/perfil/pages/Dependentes';
import { CadastrarDependente as PerfilCadastrarDependente } from '../produtos/ingresse-app/perfil/pages/CadastrarDependente';
import { HabilitarAcesso as PerfilHabilitarAcesso } from '../produtos/ingresse-app/perfil/pages/habilitar-acesso';
import { SelecionarPerfil as PerfilSelecionarPerfil } from '../produtos/ingresse-app/perfil/pages/selecionar-perfil';
import { TelaBloqueadaIphone as IngresseAppTelaBloqueadaIphone } from '../produtos/ingresse-app/tela-bloqueada/pages/TelaBloqueadaIphone';
import { MeusIngressos } from '../produtos/carteira-app/meus-ingressos/pages/MeusIngressos';
import { MeusIngressosWeb } from '../produtos/carteira-app/meus-ingressos/pages/MeusIngressosWeb';
import { Hub } from '../produtos/ticket-sports/hub/pages/Hub';
import { Cadastro } from '../produtos/ticket-sports/hub/pages/Cadastro';
import { Login } from '../produtos/ticket-sports/hub/pages/Login';
import { TipoPerfil } from '../produtos/ticket-sports/hub/pages/TipoPerfil';
import { Onboarding } from '../produtos/ticket-sports/hub/pages/Onboarding';
import { Sucesso } from '../produtos/ticket-sports/hub/pages/Sucesso';
import { CriarRotina } from '../produtos/ticket-sports/hub/pages/CriarRotina';
import { ConfigurarComunidade } from '../produtos/ticket-sports/hub/pages/ConfigurarComunidade';
import { FotoRosto } from '../produtos/ticket-sports/hub/pages/FotoRosto';
import { Home as TicketSportsHome } from '../produtos/ticket-sports/hub/pages/Home';
import { ConquistasMes } from '../produtos/ticket-sports/hub/pages/ConquistasMes';
import { Presentes } from '../produtos/ticket-sports/hub/pages/Presentes';
import { Plano } from '../produtos/ticket-sports/hub/pages/Plano';
import { EmpresaHome } from '../produtos/ticket-sports/hub/pages/EmpresaHome';
import { NovaPublicacao } from '../produtos/ticket-sports/hub/pages/NovaPublicacao';
import { Notificacoes } from '../produtos/ticket-sports/hub/pages/Notificacoes';
import { ConfigurarNotificacoes } from '../produtos/ticket-sports/hub/pages/ConfigurarNotificacoes';
import { FeedGeral } from '../produtos/ticket-sports/hub/pages/FeedGeral';
import { CriarPost } from '../produtos/ticket-sports/hub/pages/CriarPost';
import { VerStory } from '../produtos/ticket-sports/hub/pages/VerStory';
import { PerfilUsuario } from '../produtos/ticket-sports/hub/pages/PerfilUsuario';
import { DesempenhoRotina } from '../produtos/ticket-sports/hub/pages/DesempenhoRotina';
import { Tendencias } from '../produtos/ticket-sports/hub/pages/Tendencias';
import { Recomendacoes } from '../produtos/ticket-sports/hub/pages/Recomendacoes';
import { Eventos } from '../produtos/ticket-sports/hub/pages/Eventos';
import { EventoDetalhe } from '../produtos/ticket-sports/hub/pages/EventoDetalhe';
import { Filtros } from '../produtos/ticket-sports/hub/pages/Filtros';
import { MapaEventos } from '../produtos/ticket-sports/hub/pages/MapaEventos';
import { Perfil } from '../produtos/ticket-sports/hub/pages/Perfil';
import { EditarPerfil } from '../produtos/ticket-sports/hub/pages/EditarPerfil';
import { Historias } from '../produtos/ticket-sports/hub/pages/Historias';
import { EnviarHistoria } from '../produtos/ticket-sports/hub/pages/EnviarHistoria';
import { Grupos } from '../produtos/ticket-sports/hub/pages/Grupos';
import { DivulgarGrupo } from '../produtos/ticket-sports/hub/pages/DivulgarGrupo';
import { DetalhesGrupo } from '../produtos/ticket-sports/hub/pages/DetalhesGrupo';
import { Comunidades } from '../produtos/ticket-sports/hub/pages/Comunidades';
import { ComunidadeDetalhe } from '../produtos/ticket-sports/hub/pages/ComunidadeDetalhe';
import { Catalogo as TsAcademyCatalogo } from '../produtos/ticket/ts-academy/pages/Catalogo';
import { CursoDetalhe as TsAcademyCursoDetalhe } from '../produtos/ticket/ts-academy/pages/CursoDetalhe';
import { EventoInscricao as TsAcademyEventoInscricao } from '../produtos/ticket/ts-academy/pages/EventoInscricao';
import { Secao as TsAcademySecao } from '../produtos/ticket/ts-academy/pages/Secao';
import { Home as LpSsHome } from '../produtos/lp-ss/home/pages/Home';
import { HomeAcessivel as LpSsHomeAcessivel } from '../produtos/lp-ss/home/pages/HomeAcessivel';
import { HomeClaro as LpSsHomeClaro } from '../produtos/lp-ss/home/pages/HomeClaro';
import { PasswordGate as UsabilidadeGate } from '../produtos/usabilidade/components/PasswordGate';
import { Painel as TestesPainel } from '../produtos/usabilidade/testes/pages/Painel';
import { EditorTeste } from '../produtos/usabilidade/testes/pages/EditorTeste';
import { Resultados as TesteResultados } from '../produtos/usabilidade/testes/pages/Resultados';
import { EntradaTeste } from '../produtos/usabilidade/testes/pages/EntradaTeste';
import { LandingPagesMenu } from '../produtos/landing-pages/menu/pages/LandingPagesMenu';
import { Inscricao as TicketSportsInscricao } from '../produtos/ticketsports/inscricao/pages/Inscricao';
import { SaoSilvestre } from '../produtos/landing-pages/sao-silvestre/pages/SaoSilvestre';
import { LoungePremiumBahia } from '../produtos/landing-pages/lounge-premium-bahia/pages/LoungePremiumBahia';
import { SportsWeek } from '../produtos/landing-pages/sports-week/pages/SportsWeek';
import { SolicitacaoVagas } from '../produtos/landing-pages/sao-silvestre/pages/SolicitacaoVagas';
import { SolicitacaoBeneficioPcd } from '../produtos/landing-pages/sao-silvestre/pages/SolicitacaoBeneficioPcd';
import { Carteira as CarteiraWeb } from '../produtos/carteira-web/pages/Carteira';
import { TransferirInscricao as CarteiraWebTransferir } from '../produtos/carteira-web/pages/TransferirInscricao';
import { TrocaOnboardingWeb as CarteiraWebTrocaOnboarding } from '../produtos/carteira-web/pages/TrocaOnboardingWeb';
import { MeusDependentes as CarteiraWebDependentes } from '../produtos/carteira-web/pages/meus-dependentes';
import { SelecionarPerfil as CarteiraWebSelecionarPerfil } from '../produtos/carteira-web/pages/selecionar-perfil';
import { Inscricoes as CarteiraInscricoes } from '../produtos/carteira-web/troca-de-inscricao/pages/inscricoes';
import { Trocar as CarteiraTrocar } from '../produtos/carteira-web/troca-de-inscricao/pages/trocar';
import { Perguntas as CarteiraPerguntas } from '../produtos/carteira-web/troca-de-inscricao/pages/perguntas';
import { Pagamento as CarteiraPagamento, TrocaConfirmada as CarteiraTrocaConfirmada } from '../produtos/carteira-web/troca-de-inscricao/pages/pagamento';
import { Home as RevendaHome } from '../produtos/novos-negocios/home/pages/Home';
import { Evento as RevendaEvento } from '../produtos/novos-negocios/evento/pages/Evento';
import { Inicio as RevendaInicio } from '../produtos/novos-negocios/inicio/pages/inicio';
import { ServicosAdicionais } from '../produtos/novos-negocios/servicos-adicionais/pages/servicos-adicionais';
import { Checklist as ServicosChecklist } from '../produtos/novos-negocios/servicos-adicionais/pages/checklist';
import { Oferta as ServicoOferta } from '../produtos/novos-negocios/servicos-adicionais/pages/oferta';
import { CheckoutServico } from '../produtos/novos-negocios/servicos-adicionais/pages/checkout';
import { EnderecoServico } from '../produtos/novos-negocios/servicos-adicionais/pages/endereco';
import { ConfirmacaoServico } from '../produtos/novos-negocios/servicos-adicionais/pages/confirmacao';
import { RedirecionaRevenda } from '../produtos/novos-negocios/utils/redireciona-revenda';
import { SolicitacoesInbox } from '../produtos/aprovacoes/solicitacoes/pages/SolicitacoesInbox';
import { Publico } from '../produtos/backstage/publico/pages/Publico';
import { Pedidos as PedidosPosCompra } from '../produtos/backstage/alteracoes-pos-compra/pages/Pedidos';
import { DetalhePedido as DetalhePedidoPosCompra } from '../produtos/backstage/alteracoes-pos-compra/pages/DetalhePedido';
import { AlterarPedido } from '../produtos/backstage/alteracoes-pos-compra/pages/AlterarPedido';
import { FormulariosParticipacao } from '../produtos/backstage/publico/pages/FormulariosParticipacao';
import { SolicitacoesParticipacao } from '../produtos/backstage/publico/pages/SolicitacoesParticipacao';
import { PreVenda } from '../produtos/backstage/marketing/pages/PreVenda';
import { EventosFreepass, InicioFreepass } from '../produtos/backstage/freepass/pages/eventos';
import { VendasNoEvento as FreepassVendasNoEvento } from '../produtos/backstage/freepass/pages/vendas-no-evento';
import { Recebimentos as FreepassRecebimentos } from '../produtos/backstage/freepass/pages/recebimentos';
import { Reanalise } from '../produtos/payin/suspensao-de-conta/pages/Reanalise';
import { SuspenderUsuario } from '../produtos/payin/suspensao-de-conta/pages/SuspenderUsuario';
import { HistoricoSuspensao } from '../produtos/payin/suspensao-de-conta/pages/HistoricoSuspensao';
import { PayInMenu } from '../produtos/payin/menu/pages/PayInMenu';
import { Checkout as PayInCheckout } from '../produtos/payin/checkout/pages/Checkout';
import { AnaliseFeedback as PayInAnaliseFeedback } from '../produtos/payin/checkout/pages/AnaliseFeedback';
import { AnaliseResultados as PayInAnaliseResultados } from '../produtos/payin/checkout/pages/AnaliseResultados';
import { Selecao as TesteAbProtecaoSelecao } from '../produtos/payin/teste-ab-protecao-de-compra/pages/selecao';
import { Checkout as TesteAbProtecaoCheckout } from '../produtos/payin/teste-ab-protecao-de-compra/pages/checkout';
import { Selecao as TesteBProtecaoSelecao } from '../produtos/payin/teste-b-protecao-de-compra/pages/selecao';
import { Checkout as TesteBProtecaoCheckout } from '../produtos/payin/teste-b-protecao-de-compra/pages/checkout';
import { Selecao as TesteCProtecaoSelecao } from '../produtos/payin/teste-c-protecao-de-compra/pages/selecao';
import { Checkout as TesteCProtecaoCheckout } from '../produtos/payin/teste-c-protecao-de-compra/pages/checkout';
import { Atribuicao as ProtecaoDecretoAtribuicao } from '../produtos/payin/protecao-de-compra-decreto/pages/atribuicao';
import { Checkout as ProtecaoDecretoCheckout } from '../produtos/payin/protecao-de-compra-decreto/pages/checkout';
import { Pagamento as CheckoutPagamento } from '../produtos/checkout/melhorias-de-compra/pages/pagamento';
import { Cartao as CheckoutCartao } from '../produtos/checkout/melhorias-de-compra/pages/cartao';
import { NaoAutorizado as CheckoutNaoAutorizado } from '../produtos/checkout/melhorias-de-compra/pages/nao-autorizado';
import { Confirmado as CheckoutConfirmado } from '../produtos/checkout/melhorias-de-compra/pages/confirmado';
import { CompraDoEvento } from '../produtos/marketplace/selecao-e-atribuicao/pages/CompraDoEvento';
import { Selecao as ProtecaoDeCompra } from '../produtos/checkout/protecao-de-compra/pages/selecao';
import { Eventos as CashoutEventos } from '../produtos/payout/contrato-quick-win-finance/pages/eventos';
import { Produtoras as CashoutProdutoras } from '../produtos/payout/contrato-quick-win-finance/pages/produtoras';
import { FinancasEventos } from '../produtos/payout/financas-eventos/pages/eventos';
import { FinancasEvento } from '../produtos/payout/financas-eventos/pages/evento';
import { FinancasCalendario } from '../produtos/payout/financas-eventos/pages/calendario';
import { FinancasExtrato } from '../produtos/payout/financas-eventos/pages/extrato';

function HomeScreen() {
  const [params, setParams] = useState({
    dates: 'unica',
    times: 'unico',
    maps: 'nenhum',
    customStartDate: new Date().toISOString().split('T')[0],
    customEndDate: '',
    unavailableDates: [] as string[],
    hasCombos: false,
    limits: { global: '', perDay: '', perTime: '' }
  });

  return (
    <div className="app-container">
      <ScenarioControls params={params} setParams={setParams} />
      <TicketPurchaseScreen scenario={params} />
    </div>
  );
}

export default function App() {
  const { theme, setPadrao } = useTheme();
  // Backstage e Freepass usam a marca neutra; os outros produtos seguem o vermelho do tema (BKS-70).
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const backstage = rotaNoEscuro(pathname);
    document.documentElement.classList.toggle('tema-backstage', backstage);
    // Backstage e Freepass começam no escuro; quem escolheu um tema em Ajustes continua com ele (BKS-73).
    // Nas telas do próprio teste (/t/...), vale o tema do protótipo testado; fora delas (ex.: painel /testes), o padrão.
    const run = pathname.startsWith('/t/') ? lerRun() : null;
    setPadrao(backstage || (run && testeNoEscuro(run.teste)) ? 'dark' : 'system');
  }, [pathname, setPadrao]);
  return (
    <RemixProvider>
    <CortesiasProvider>
      <PerguntasProvider>
      <PesquisasProvider>
      <Routes>
        <Route path="/" element={<ProductSelection />} />
        <Route path="/loading" element={<CymaticsShowcase />} />
        <Route path="/backstage" element={<SelecaoOrganizacao />} />
        <Route path="/backstage/eventos" element={<BackstageEventos />} />
        <Route path="/backstage/eventos/novo" element={<BackstageCriarEvento />} />
        {/* Pacotes multieventos (menu da organização › Pacotes): pacotes-multieventos/rules.md */}
        <Route path="/backstage/pacotes" element={<ListaDeMultieventos />} />
        <Route path="/backstage/pacotes/novo" element={<InformacoesDoMultieventos />} />
        <Route path="/backstage/pacotes/:multieventosId" element={<Navigate to="informacoes" replace />} />
        <Route path="/backstage/pacotes/:multieventosId/informacoes" element={<InformacoesDoMultieventos />} />
        <Route path="/backstage/pacotes/:multieventosId/pacotes" element={<PacotesDoMultieventos />} />
        <Route path="/backstage/pacotes/:multieventosId/pacotes/novo" element={<AssistenteDoPacote />} />
        <Route path="/backstage/pacotes/:multieventosId/pacotes/:pacoteId" element={<DetalheDoPacote />} />
        <Route path="/backstage/pacotes/:multieventosId/pacotes/:pacoteId/editar" element={<AssistenteDoPacote />} />
        <Route path="/backstage/pacotes/:multieventosId/aberturas" element={<AberturasDoMultieventos />} />
        <Route path="/backstage/pacotes/:multieventosId/relatorios" element={<RelatoriosDoMultieventos />} />
        <Route path="/backstage/pacotes/:multieventosId/marketing" element={<MarketingDoMultieventos />} />
        <Route path="/backstage/concierge" element={<MapaDoConcierge />} />
        <Route path="/backstage/concierge/pedidos" element={<PedidosDoConcierge />} />
        <Route path="/backstage/concierge/pedidos/:pedidoId" element={<PedidoDoConcierge />} />
        <Route path="/backstage/concierge/operacao" element={<OperacaoDoConcierge />} />
        <Route path="/backstage/concierge/espacos" element={<EspacosDoConcierge />} />
        <Route path="/concierge/comprar" element={<CompraPeloMapa />} />
        <Route path="/concierge/comprar/pronto/:pedidoId" element={<CompraPronta />} />
        <Route path="/concierge/cota/:pedidoId/:cotaId" element={<PagarCota />} />
        <Route path="/concierge/cota/:pedidoId/:cotaId/pago" element={<PagarCota />} />
        <Route path="/backstage/categorias" element={<BackstageCategorias />} />
        <Route path="/backstage/sports" element={<SportsSeusEventos />} />
        <Route path="/backstage/sports/criar-evento" element={<SportsEscolherInicio />} />
        <Route path="/backstage/sports/criar-evento/assistente" element={<SportsCriarEventoAssistente />} />
        {/* v0.13: a Versão B (página única) saiu; o endereço antigo leva ao assistente. */}
        <Route path="/backstage/sports/criar-evento/pagina" element={<Navigate to="/backstage/sports/criar-evento/assistente" replace />} />
        <Route path="/backstage/evento/visao-geral" element={<VisaoGeralEvento />} />
        <Route path="/backstage/informacoes-evento" element={<InformacoesEvento />} />
        <Route path="/backstage/pedidos" element={<PedidosPosCompra />} />
        <Route path="/backstage/pedidos/:pedidoId" element={<DetalhePedidoPosCompra />} />
        <Route path="/backstage/pedidos/:pedidoId/transferir" element={<AlterarPedido verbo="transferir" />} />
        <Route path="/backstage/pedidos/:pedidoId/trocar" element={<AlterarPedido verbo="trocar" />} />
        <Route path="/backstage/pedidos/:pedidoId/formulario" element={<AlterarPedido verbo="formulario" />} />
        <Route path="/backstage/membros" element={<Membros />} />
        <Route path="/backstage/membros/criar-cargo" element={<CriarCargo />} />
        <Route path="/backstage/membros/cargos/:id/editar" element={<CriarCargo />} />
        {/* Telas duplicadas levam à versão em uso (BKS-35). */}
        <Route path="/backstage/membros-v2/*" element={<Navigate to="/backstage/membros" replace />} />
        {/* Equipe e Comissários (ECO): Equipe de operação e Comissários do evento num destino só. */}
        <Route path="/backstage/evento/equipe" element={<EquipeEComissarios />} />
        <Route path="/backstage/evento/equipe/selecionar" element={<SelecionarDaBase />} />
        <Route path="/backstage/evento/equipe/materiais" element={<MateriaisDeDivulgacao />} />
        {/* Central de cada grupo do menu do evento (BKS-07, jornada-do-evento/rules.md). */}
        {/* Financeiro saiu do menu do evento (BKS-07): produção não tem financeiro no evento. */}
        <Route path="/backstage/evento/financeiro" element={<Navigate to="/backstage/evento/visao-geral" replace />} />
        {/* As centrais de cartões saíram em 22/11/2026 (BKS-07): os endereços antigos levam para onde as funcionalidades estão. */}
        <Route path="/backstage/evento/configuracoes-de-venda" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/evento/marketing" element={<Navigate to="/backstage/marketing/lista-de-espera" replace />} />
        <Route path="/backstage/evento/equipe/:grupoId" element={<GrupoDaEquipe />} />
        <Route path="/backstage/evento/equipe/:grupoId/canal/:canal" element={<CanalDoGrupo />} />
        <Route path="/backstage/equipe-de-operacao/*" element={<Navigate to="/backstage/evento/equipe" replace />} />
        {/* Backstage antigo: o Backstage inteiro como publicado em 30/10/2026, com o layout daquela data. As rotas ficam em backstage-old-rotas.tsx. */}
        <Route path="/backstage-old/*" element={<BackstageOldRotas />} />
        {/* Backstage Sports: cópia do backstage-old com a troca de inscrição e o criar evento esportivo do dev. As rotas ficam em backstage-sports-rotas.tsx. */}
        <Route path="/backstage-sports/*" element={<BackstageSportsRotas />} />
        {/* Link de pagamento da troca (página do participante), fora de /backstage para não pegar o tema do Backstage. */}
        <Route path="/troca-sports/link/:id" element={<LinkPagamentoSports />} />
        <Route path="/backstage/bilheteria" element={<PedidosBilheteria />} />
        <Route path="/backstage/bilheteria/vender" element={<VenderIngressos />} />
        <Route path="/backstage/bilheteria/ingresso-pdf" element={<IngressoPdf />} />
        <Route path="/backstage/cortesias" element={<RelatorioPedidos />} />
        {/* Permissão de envio repetia o canal Cortesia de Equipe e comissários, onde vive a cota que a emissão aplica (BKS-35). */}
        <Route path="/backstage/permissao-envio/*" element={<Navigate to="/backstage/evento/equipe" replace />} />
        <Route path="/backstage/equipe-e-permissoes/*" element={<Navigate to="/backstage/evento/equipe" replace />} />
        <Route path="/backstage/itens" element={<SelecaoItens />} />
        <Route path="/backstage/destinatarios" element={<EmissaoCortesias />} />
        <Route path="/backstage/verificacao" element={<VerificacaoFinal />} />
        <Route path="/backstage/relatorios/vendas-por-grupo" element={<VendasPorGrupo />} />
        <Route path="/backstage/relatorios/transacoes" element={<Transacoes />} />
        <Route path="/backstage/relatorios/transacoes2" element={<Navigate to="/backstage/relatorios/transacoes" replace />} />
        <Route path="/backstage/relatorios/transacoes3" element={<Navigate to="/backstage/relatorios/transacoes" replace />} />
        <Route path="/backstage/relatorios/acesso" element={<Acesso />} />
        <Route path="/backstage/relatorios/bordero" element={<Bordero />} />
        <Route path="/backstage/relatorios/transferencias" element={<Transferencias />} />
        <Route path="/backstage/relatorios/comparativos" element={<Comparativos />} />
        <Route path="/backstage/relatorios/questionarios" element={<Questionarios />} />
        <Route path="/backstage/relatorios/lista-de-usuarios" element={<ListaDeUsuarios />} />
        <Route path="/backstage/relatorios/relatorio-personalizado" element={<RelatorioPersonalizado />} />
        <Route path="/backstage/marketing/chave-de-acesso" element={<ChaveDeAcesso />} />
        <Route path="/backstage/marketing/chave-de-acesso/vincular-itens" element={<VincularItens />} />
        <Route path="/backstage/marketing/chave-de-acesso/lista" element={<ListaChaves />} />
        <Route path="/backstage/marketing/pixel" element={<PixelDeRastreamento />} />
        <Route path="/backstage/marketing/lista-de-espera" element={<BackstageListaDeEspera />} />
        <Route path="/backstage/marketing/cupons" element={<Cupons />} />
        <Route path="/backstage/vendas/lotes-sincronizados" element={<LotesSincronizados />} />
        <Route path="/backstage/vendas/lotes-sincronizados/novo" element={<NovoConjunto />} />
        <Route path="/backstage/vendas/compras-em-grupo" element={<ComprasEmGrupoPagina />} />
        <Route path="/backstage/marketing/etiquetas" element={<Etiquetas />} />
        <Route path="/backstage/marketing/etiquetas/nova" element={<Etiquetas />} />
        <Route path="/backstage/marketing/etiquetas/:id" element={<Etiquetas />} />
        {/* Menu Itens novo (itens/): o item é o centro. As telas anteriores (/backstage/catalogo-anterior/*) levam para cá. */}
        {/* Abas de Itens numa rota-pai: rail, menu, título e abas ficam montados; só o conteúdo da aba troca. */}
        <Route element={<LayoutDeItens />}>
            <Route path="/backstage/catalogo/ingressos" element={<ItensIngressos />} />
            <Route path="/backstage/catalogo/produtos" element={<ItensProdutos />} />
            <Route path="/backstage/catalogo/combos" element={<ItensCombos />} />
        </Route>
        <Route path="/backstage/catalogo/ingressos/:id" element={<ItensIngressoDetalhe />} />
        <Route path="/backstage/catalogo/produtos/:id" element={<ItensProdutoDetalhe />} />
        <Route path="/backstage/catalogo/combos/:id" element={<ItensComboDetalhe />} />
        <Route path="/backstage/catalogo/agenda" element={<Navigate to="/backstage/catalogo/aberturas-de-vendas" replace />} />
        <Route path="/backstage/catalogo/ingressos/editar-grupos" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/catalogo/ingressos/formulario" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/catalogo/aberturas-de-vendas" element={<AberturasDeVendas />} />
        <Route path="/backstage/catalogo/configuracoes" element={<ItensConfiguracoes />} />
        <Route path="/backstage/catalogo" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/catalogo/questionario" element={<Questionario />} />
        <Route path="/backstage/catalogo/questionario/:id" element={<PerguntaDetalhe />} />
        <Route path="/backstage/catalogo/itens" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/catalogo-anterior/aberturas-de-vendas" element={<Navigate to="/backstage/catalogo/aberturas-de-vendas" replace />} />
        <Route path="/backstage/catalogo-anterior/*" element={<Navigate to="/backstage/catalogo/ingressos" replace />} />
        <Route path="/backstage/perguntas/*" element={<Navigate to="/backstage/catalogo/questionario" replace />} />
        <Route path="/backstage/pesquisas/*" element={<Navigate to="/backstage/catalogo/questionario" replace />} />
        <Route path="/carteira-app/meus-ingressos" element={<MeusIngressos />} />
        <Route path="/carteira-app/meus-ingressos/web" element={<MeusIngressosWeb />} />
        <Route path="/ticket-sports/hub" element={<Hub />} />
        <Route path="/ticket-sports/hub/login" element={<Login />} />
        <Route path="/ticket-sports/hub/tipo-perfil" element={<TipoPerfil />} />
        <Route path="/ticket-sports/hub/cadastro" element={<Cadastro />} />
        <Route path="/ticket-sports/hub/foto" element={<FotoRosto />} />
        <Route path="/ticket-sports/hub/onboarding" element={<Onboarding />} />
        <Route path="/ticket-sports/hub/sucesso" element={<Sucesso />} />
        <Route path="/ticket-sports/hub/criar-rotina" element={<CriarRotina />} />
        <Route path="/ticket-sports/hub/rotina/desempenho" element={<DesempenhoRotina />} />
        <Route path="/ticket-sports/hub/tendencias" element={<Tendencias />} />
        <Route path="/ticket-sports/hub/eventos" element={<Eventos />} />
        <Route path="/ticket-sports/hub/eventos/filtros" element={<Filtros />} />
        <Route path="/ticket-sports/hub/eventos/mapa" element={<MapaEventos />} />
        <Route path="/ticket-sports/hub/eventos/:id" element={<EventoDetalhe />} />
        <Route path="/ticket-sports/hub/configurar-comunidade" element={<ConfigurarComunidade />} />
        <Route path="/ticket-sports/hub/home" element={<TicketSportsHome />} />
        <Route path="/ticket-sports/hub/conquistas" element={<ConquistasMes />} />
        <Route path="/ticket-sports/hub/presentes" element={<Presentes />} />
        <Route path="/ticket-sports/hub/plano" element={<Plano />} />
        <Route path="/ticket-sports/hub/empresa" element={<EmpresaHome />} />
        <Route path="/ticket-sports/hub/empresa/publicar" element={<NovaPublicacao />} />
        <Route path="/ticket-sports/hub/notificacoes" element={<Notificacoes />} />
        <Route path="/ticket-sports/hub/notificacoes/configurar" element={<ConfigurarNotificacoes />} />
        <Route path="/ticket-sports/hub/feed" element={<FeedGeral />} />
        <Route path="/ticket-sports/hub/feed/novo" element={<CriarPost />} />
        <Route path="/ticket-sports/hub/feed/story/:id" element={<VerStory />} />
        <Route path="/ticket-sports/hub/feed/usuario/:id" element={<PerfilUsuario />} />
        <Route path="/ticket-sports/hub/perfil" element={<Perfil />} />
        <Route path="/ticket-sports/hub/perfil/editar" element={<EditarPerfil />} />
        <Route path="/ticket-sports/hub/perfil/recomendacoes" element={<Recomendacoes />} />
        <Route path="/ticket-sports/hub/historias" element={<Historias />} />
        <Route path="/ticket-sports/hub/historias/nova" element={<EnviarHistoria />} />
        <Route path="/ticket-sports/hub/grupos" element={<Grupos />} />
        <Route path="/ticket-sports/hub/grupos/divulgar" element={<DivulgarGrupo />} />
        <Route path="/ticket-sports/hub/grupos/:id" element={<DetalhesGrupo />} />
        <Route path="/ticket-sports/hub/comunidades" element={<Comunidades />} />
        <Route path="/ticket-sports/hub/comunidades/:id" element={<ComunidadeDetalhe />} />
        <Route path="/ticket/ts-academy" element={<TsAcademyCatalogo />} />
        <Route path="/ticket/ts-academy/presencial" element={<TsAcademySecao categoria="presencial" />} />
        <Route path="/ticket/ts-academy/sports-week" element={<TsAcademySecao categoria="sports-week" />} />
        <Route path="/ticket/ts-academy/evento/:id" element={<TsAcademyEventoInscricao />} />
        <Route path="/ticket/ts-academy/curso/:id" element={<TsAcademyCursoDetalhe />} />
        <Route path="/lp-ss/home" element={<LpSsHome />} />
        <Route path="/lp-ss/home/acessivel" element={<LpSsHomeAcessivel />} />
        <Route path="/lp-ss/home/claro" element={<LpSsHomeClaro />} />
        <Route path="/lp-ss-v3" element={<LpSsHome />} />
        <Route path="/futebol/landing-pages" element={<SeletorTimes />} />
        <Route path="/futebol/landing-pages/gremio" element={<Gremio />} />
        <Route path="/futebol/landing-pages/botafogo" element={<Botafogo />} />
        <Route path="/futebol/pacotes" element={<CompraDePacotes />} />
        <Route path="/futebol/pacotes/:multieventosId" element={<CompraDePacotes />} />
        <Route path="/marketplace" element={<MarketplaceConfig />} />
        <Route path="/marketplace/event" element={<SelecaoEAtribuicao />} />
        <Route path="/marketplace/sucesso" element={<MarketplaceSucesso />} />
        <Route path="/marketplace/meia-entrada" element={<MarketplaceMeiaEntrada />} />
        <Route path="/totem" element={<TotemConfig />} />
        <Route path="/totem/event" element={<TotemSelecaoEAtribuicao />} />
        <Route path="/totem/sucesso" element={<TotemSucesso />} />
        <Route path="/totem/meia-entrada" element={<TotemMeiaEntrada />} />
        {/* Novo site: cópia estática em public/novo-site (ver ponte-backstage.js). Os endereços antigos levam às páginas novas. */}
        <Route path="/novo-site" element={<SiteEstatico pagina="Main.dc.html?modo=mvp" />} />
        <Route path="/novo-site/home" element={<SiteEstatico pagina="Main.dc.html?modo=mvp" />} />
        <Route path="/novo-site/home/busca" element={<SiteEstatico pagina="Busca.dc.html" />} />
        <Route path="/novo-site/home/event-details" element={<SiteEstatico pagina="Evento.dc.html" />} />
        <Route path="/novo-site/home/categorias" element={<SiteEstatico pagina="Categoria.dc.html?c=shows" />} />
        <Route path="/ingresse-app" element={<IngresseAppHome />} />
        {/* Atalho de teste: abre a Início com o bottom sheet da oferta Uber */}
        <Route path="/ingresse-app/uber" element={<IngresseAppHome />} />
        <Route path="/ingresse-app/ingressos" element={<IngresseAppCarteira />} />
        <Route path="/ingresse-app/ingressos/evento/:eventId" element={<IngresseAppIngressos />} />
        <Route path="/ingresse-app/ingressos/detalhe/:eventId/:itemId" element={<IngresseAppIngressoDetalhe />} />
        <Route path="/ingresse-app/ingressos/trocar/:eventId/:itemId" element={<IngresseAppTrocarIngresso />} />
        <Route path="/ingresse-app/ingressos/trocar/:eventId/:itemId/pagamento" element={<IngresseAppTrocarPagamento />} />
        <Route path="/ingresse-app/ingressos/trocar/:eventId/:itemId/pagamento/pix" element={<IngresseAppTrocarPagamentoPix />} />
        <Route path="/ingresse-app/ingressos/trocar/:eventId/:itemId/pagamento/cartao" element={<IngresseAppTrocarPagamentoCartao />} />
        <Route path="/ingresse-app/ingressos/trocar/:eventId/:itemId/sucesso" element={<IngresseAppTrocaSucesso />} />
        <Route path="/ingresse-app/ingressos/combo/:eventId/:comboId" element={<IngresseAppComboDetalhe />} />
        <Route path="/ingresse-app/ingressos/formulario/:eventId/:comboId" element={<IngresseAppEditarFormulario />} />
        <Route path="/ingresse-app/ingressos/produto/:eventId/:itemId" element={<IngresseAppProdutoDetalhe />} />
        <Route path="/ingresse-app/ingressos/transferir/:eventId/:id" element={<IngresseAppTransferir />} />
        <Route path="/ingresse-app/ingressos/transferir-dependente/:eventId/:id" element={<IngresseAppTransferirDependente />} />
        <Route path="/ingresse-app/ingressos/cadastrar-dependente/:eventId/:id" element={<IngresseAppCadastrarDependente />} />
        <Route path="/ingresse-app/ingressos/transferir-pagamento/:eventId/:id" element={<IngresseAppTransferenciaPagamento />} />
        <Route path="/ingresse-app/ingressos/transferir-pagamento/:eventId/:id/cartao" element={<IngresseAppPagamentoCartao />} />
        <Route path="/ingresse-app/ingressos/transferir-pagamento/:eventId/:id/pix" element={<IngresseAppPagamentoPix />} />
        <Route path="/ingresse-app/ingressos/transferir-pagamento/:eventId/:id/processando" element={<IngresseAppTransferenciaProcessando />} />
        <Route path="/ingresse-app/ingressos/transferir-pagamento/:eventId/:id/sucesso" element={<IngresseAppTransferenciaSucesso />} />
        <Route path="/ingresse-app/perfil" element={<IngresseAppPerfil />} />
        <Route path="/ingresse-app/perfil/dependentes" element={<IngresseAppDependentes />} />
        <Route path="/ingresse-app/perfil/dependentes/cadastrar" element={<PerfilCadastrarDependente />} />
        <Route path="/ingresse-app/perfil/dependentes/:id/habilitar" element={<PerfilHabilitarAcesso />} />
        <Route path="/ingresse-app/perfil/selecionar" element={<PerfilSelecionarPerfil />} />
        <Route path="/ingresse-app/tela-bloqueada/iphone" element={<IngresseAppTelaBloqueadaIphone />} />
        <Route path="/testes" element={<UsabilidadeGate><TestesPainel /></UsabilidadeGate>} />
        <Route path="/testes/novo" element={<UsabilidadeGate><EditorTeste /></UsabilidadeGate>} />
        <Route path="/testes/:id/editar" element={<UsabilidadeGate><EditorTeste /></UsabilidadeGate>} />
        <Route path="/testes/:id/resultados" element={<UsabilidadeGate><TesteResultados /></UsabilidadeGate>} />
        <Route path="/t/:id" element={<EntradaTeste />} />
        <Route path="/landing-pages" element={<LandingPagesMenu />} />
        {/* Sub-roteador próprio: as três páginas da campanha trocam entre si com
            transição, sem mexer no <Routes> plano do app. */}
        <Route path="/landing-pages/sports-week/*" element={<SportsWeek />} />
        {/* Link separado — não listado na ProductSelection (home) */}
        <Route path="/ticketsports/inscricao" element={<TicketSportsInscricao />} />
        <Route path="/landing-pages/lounge-premium-bahia" element={<LoungePremiumBahia />} />
        <Route path="/landing-pages/sao-silvestre" element={<SaoSilvestre />} />
        <Route path="/landing-pages/sao-silvestre/solicitar-vagas" element={<SolicitacaoVagas />} />
        <Route path="/landing-pages/sao-silvestre/solicitar-beneficio-pcd" element={<SolicitacaoBeneficioPcd />} />
        <Route path="/carteira-web" element={<CarteiraWeb />} />
        {/* Atalho de teste: abre a Carteira web com o modal da oferta Uber */}
        <Route path="/carteira-web/uber" element={<CarteiraWeb />} />
        {/* Cada evento da Carteira web tem sua URL (lista de ingressos do evento) */}
        <Route path="/carteira-web/evento/:eventId" element={<CarteiraWeb />} />
        <Route path="/carteira-web/transferir" element={<CarteiraWebTransferir />} />
        <Route path="/carteira-web/troca-onboarding" element={<CarteiraWebTrocaOnboarding />} />
        <Route path="/carteira-web/dependentes/onboarding" element={<CarteiraWeb />} />
        <Route path="/carteira-web/dependentes" element={<CarteiraWebDependentes />} />
        <Route path="/carteira-web/selecionar" element={<CarteiraWebSelecionarPerfil />} />
        {/* Troca de inscrição pela carteira (TS-1819), ligada ao Backstage Sports: mesmo storage da troca em /backstage-sports/pedidos. */}
        <Route path="/carteira-web/inscricoes" element={<CarteiraInscricoes />} />
        <Route path="/carteira-web/inscricoes/:itemId/trocar" element={<CarteiraTrocar />} />
        <Route path="/carteira-web/inscricoes/:itemId/trocar/perguntas" element={<CarteiraPerguntas />} />
        <Route path="/carteira-web/troca/:solId/pagamento" element={<CarteiraPagamento />} />
        <Route path="/carteira-web/troca/:solId/confirmada" element={<CarteiraTrocaConfirmada />} />
        <Route path="/novos-negocios" element={<RevendaInicio />} />
        <Route path="/novos-negocios/marketplace" element={<RevendaHome />} />
        <Route path="/novos-negocios/:slug" element={<RevendaEvento />} />
        <Route path="/novos-negocios/servicos-adicionais" element={<ServicosAdicionais />} />
        <Route path="/novos-negocios/servicos-adicionais/checklist" element={<ServicosChecklist />} />
        <Route path="/novos-negocios/servicos-adicionais/:servico" element={<ServicoOferta />} />
        <Route path="/novos-negocios/servicos-adicionais/:servico/endereco" element={<EnderecoServico />} />
        <Route path="/novos-negocios/servicos-adicionais/:servico/checkout" element={<CheckoutServico />} />
        <Route path="/novos-negocios/servicos-adicionais/:servico/confirmacao" element={<ConfirmacaoServico />} />
        {/* Rotas antigas do produto (Revenda) */}
        <Route path="/revenda/*" element={<RedirecionaRevenda />} />
        <Route path="/aprovacoes/solicitacoes" element={<SolicitacoesInbox />} />
        <Route path="/backstage/publico" element={<Publico />} />
        <Route path="/backstage/financas" element={<Financas />} />
        <Route path="/backstage/ajustes" element={<AjustesDaOrganizacao />} />
        <Route path="/backstage/ajustes/termos-de-uso" element={<TermosDeUso />} />
        <Route path="/backstage/ajustes/mapas" element={<MapasInterativos />} />
        <Route path="/backstage/ajustes/mapas/:id" element={<EditorDeMapa />} />
        <Route path="/backstage/produtos" element={<ProdutosDaOrganizacao />} />
        {/* Não há mais cadastro de comissário na organização: o grupo é o comissário (ECO-09); o painel virou relatório (ECO-26). */}
        <Route path="/backstage/relatorios/comissarios" element={<RelatorioComissarios />} />
        <Route path="/backstage/comissarios" element={<BaseDeComissarios />} />
        <Route path="/backstage/comissarios/:comissarioId" element={<PerfilDoComissario />} />
        <Route path="/comissarios/inscricao/:organizacaoId" element={<InscricaoDeComissario />} />
        <Route path="/comissarios/convite/:grupoId" element={<ConviteDoComissario />} />
        <Route path="/comissarios/convite-membro/:comissarioId" element={<ConviteDeMembro />} />
        <Route path="/comissarios/cortesia/:ingressoId" element={<CortesiaPorMeta />} />
        <Route path="/backstage/evento/comissarios" element={<Navigate to="/backstage/evento/equipe" replace />} />
        <Route path="/backstage/evento/comissarios/:id" element={<RedirecionarComissario />} />
        <Route path="/backstage/suas-vendas" element={<Navigate to="/freepass/eventos" replace />} />
        <Route path="/backstage/produtos/:id" element={<ProdutoDaOrganizacaoDetalhe />} />
        <Route path="/backstage/publico/segmentacoes" element={<Segmentacoes />} />
        <Route path="/backstage/publico/segmentacoes/:id" element={<Segmento />} />
        <Route path="/backstage/publico/formularios" element={<FormulariosParticipacao />} />
        <Route path="/backstage/publico/solicitacoes" element={<SolicitacoesParticipacao />} />
        <Route path="/backstage/marketing/pre-venda" element={<PreVenda />} />
        {/* Freepass: o Backstage com acessos a menos. Mesma shell e mesmas telas de cortesia e bilheteria (BKS-60). */}
        <Route path="/freepass" element={<InicioFreepass />} />
        <Route path="/freepass/eventos" element={<EventosFreepass />} />
        {/* Visualização por funcionalidade (FCO-85): a lista de eventos de cada funcionalidade. */}
        <Route path="/freepass/vendas" element={<EventosFreepass funcao="vendas" />} />
        <Route path="/freepass/cortesias/eventos" element={<EventosFreepass funcao="cortesia" />} />
        <Route path="/freepass/bilheteria/eventos" element={<EventosFreepass funcao="bilheteria" />} />
        <Route path="/freepass/recebimentos" element={<FreepassRecebimentos />} />
        <Route path="/freepass/evento/vendas" element={<FreepassVendasNoEvento />} />
        <Route path="/freepass/cortesias" element={<RelatorioPedidos />} />
        <Route path="/freepass/itens" element={<SelecaoItens />} />
        <Route path="/freepass/destinatarios" element={<EmissaoCortesias />} />
        <Route path="/freepass/verificacao" element={<VerificacaoFinal />} />
        <Route path="/freepass/bilheteria" element={<PedidosBilheteria />} />
        <Route path="/freepass/bilheteria/vender" element={<VenderIngressos />} />
        <Route path="/freepass/bilheteria/ingresso-pdf" element={<IngressoPdf />} />
        {/* Endereços antigos do Freepass (cabeçalho próprio e envio de cortesia próprio). */}
        <Route path="/freepass/distribuicao-cortesias/*" element={<Navigate to="/freepass/eventos" replace />} />
        <Route path="/freepass/comissarios/*" element={<Navigate to="/freepass/eventos" replace />} />
        <Route path="/payin" element={<PayInMenu />} />
        <Route path="/payin/checkout" element={<PayInCheckout />} />
        <Route path="/payin/checkout/analise" element={<PayInAnaliseFeedback />} />
        <Route path="/payin/checkout/analise/resultados" element={<PayInAnaliseResultados />} />
        <Route path="/payin/suspensao-de-conta" element={<Reanalise />} />
        <Route path="/payin/suspensao-de-conta/suspender-usuario" element={<SuspenderUsuario />} />
        <Route path="/payin/suspensao-de-conta/historico/:contaId" element={<HistoricoSuspensao />} />
        <Route path="/payin/teste-ab-protecao-de-compra" element={<TesteAbProtecaoSelecao />} />
        <Route path="/payin/teste-ab-protecao-de-compra/checkout" element={<TesteAbProtecaoCheckout />} />
        <Route path="/payin/teste-b-protecao-de-compra" element={<TesteBProtecaoSelecao />} />
        <Route path="/payin/teste-b-protecao-de-compra/checkout" element={<TesteBProtecaoCheckout />} />
        <Route path="/payin/teste-c-protecao-de-compra" element={<TesteCProtecaoSelecao />} />
        <Route path="/payin/teste-c-protecao-de-compra/checkout" element={<TesteCProtecaoCheckout />} />
        <Route path="/payin/protecao-de-compra-decreto" element={<ProtecaoDecretoAtribuicao />} />
        <Route path="/payin/protecao-de-compra-decreto/checkout" element={<ProtecaoDecretoCheckout />} />
        <Route path="/payout/contrato-quick-win-finance" element={<CashoutEventos />} />
        <Route path="/payout/contrato-quick-win-finance/produtoras" element={<CashoutProdutoras />} />
        {/* Finanças do produtor: protótipos de pesquisa, jornada Eventos como pastas. */}
        <Route path="/payout/financas-eventos" element={<FinancasEventos />} />
        <Route path="/payout/financas-eventos/calendario" element={<FinancasCalendario />} />
        <Route path="/payout/financas-eventos/extrato" element={<FinancasExtrato />} />
        <Route path="/payout/financas-eventos/:eventoId" element={<FinancasEvento />} />
        <Route path="/checkout/melhorias-de-compra" element={<CheckoutPagamento />} />
        <Route path="/checkout/melhorias-de-compra/cartao" element={<CheckoutCartao />} />
        <Route path="/checkout/melhorias-de-compra/nao-autorizado" element={<CheckoutNaoAutorizado />} />
        <Route path="/checkout/melhorias-de-compra/confirmado" element={<CheckoutConfirmado />} />
        {/* Plataforma unificada: link de compra de um evento do banco (src/plataforma) */}
        <Route path="/comprar/:eventoId" element={<CompraDoEvento />} />
        <Route path="/e/:slug" element={<CompraDoEvento />} />
        {/* Link de convite da lista de espera (LES-03), configurado no Backstage › Marketing › Lista de espera. */}
        <Route path="/e/:slug/lista-de-espera" element={<ConviteListaDeEspera />} />
        <Route path="/grupos/:slug" element={<PedidoDeGrupo />} />
        <Route path="/checkout/protecao-de-compra" element={<ProtecaoDeCompra />} />
      </Routes>
      {/* Todo toast pode ser fechado na hora (BKS-67). */}
      <Toaster position="bottom-right" theme={theme} closeButton toastOptions={{ closeButtonAriaLabel: "Fechar aviso" }} />
      <FundoDoBody />
      </PesquisasProvider>
      </PerguntasProvider>
    </CortesiasProvider>
    </RemixProvider>
  );
}
