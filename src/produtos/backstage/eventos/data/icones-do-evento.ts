import type { FC } from "react";
import {
    Award01,
    Building02,
    Bus,
    CalendarCheck01,
    CalendarDate,
    CalendarHeart01,
    Car01,
    CheckVerified01,
    Diamond01,
    Disc01,
    FaceSmile,
    Feather,
    Flag01,
    Gift01,
    Globe01,
    GraduationHat01,
    Hand,
    Headphones01,
    Heart,
    HeartHand,
    Hearts,
    Luggage01,
    Microphone01,
    Moon01,
    MoonStar,
    MusicNote01,
    Palette,
    Plane,
    PuzzlePiece01,
    Rocket01,
    Shield01,
    ShoppingBag01,
    SlashCircle01,
    Star01,
    Star04,
    Star06,
    Stars01,
    Stars02,
    Sun,
    Sunset,
    Table,
    Trophy01,
    Umbrella01,
    Users01,
    UsersCheck,
    Zap,
} from "@untitledui/icons";

type Icone = FC<{ className?: string }>;

/* ------------------------------------------------------------------ */
/*  Nomes e ícones do "Sobre o evento", como no Backstage (EVT-189)    */
/*                                                                     */
/*  O formulário mostra as categorias com os nomes e os ícones do      */
/*  Backstage, pelo id; o banco segue com os dele (página Categorias). */
/*  Id que não estiver aqui usa o nome do banco, sem ícone.            */
/* ------------------------------------------------------------------ */

/** As 10 categorias do mapa do Grupo, na ordem dele, com o ícone do AFTER DS que vira marca na escolha. */
export const CATEGORIAS_DO_FORMULARIO: { id: string; label: string; icon: Icone; sazonal?: boolean }[] = [
    { id: "shows", label: "Shows", icon: Microphone01 },
    { id: "festivais", label: "Festivais", icon: Stars01 },
    { id: "festas-e-baladas", label: "Festas e baladas", icon: Disc01 },
    { id: "universitario", label: "Universitário", icon: GraduationHat01 },
    { id: "futebol", label: "Futebol", icon: Trophy01 },
    { id: "esportes", label: "Esportes", icon: Award01 },
    { id: "artes-cenicas", label: "Teatro", icon: Palette },
    { id: "humor", label: "Stand-up", icon: FaceSmile },
    { id: "kids-e-familia", label: "Kids e família", icon: PuzzlePiece01 },
    { id: "feiras-e-exposicoes", label: "Feiras e exposições", icon: ShoppingBag01 },
    // As sazonais (21/12/2026, Design Weekly): os ícones das tags da mesma data, menos o Carnaval, que nas tags divide
    // as estrelas com Festivais. Aqui é a pluma da fantasia.
    { id: "carnaval", label: "Carnaval", icon: Feather, sazonal: true },
    { id: "reveillon", label: "Réveillon", icon: Stars02, sazonal: true },
    { id: "festa-junina", label: "Festa junina", icon: Flag01, sazonal: true },
];

/** As categorias que são datas do ano: escolher uma também marca a tag dela. */
export const CATEGORIAS_SAZONAIS = new Set(CATEGORIAS_DO_FORMULARIO.filter((c) => c.sazonal).map((c) => c.id));

/** A linha de voltar atrás da subcategoria, com ícone como as outras para a coluna de nomes não entortar. */
export const NENHUMA_SUBCATEGORIA = { id: "__nenhuma__", label: "Nenhuma", icon: SlashCircle01 as Icone };

/** O grupo de cada tag, mostrado como texto de apoio na lista do que o público vai viver. */
export const GRUPO_DA_TAG: Record<string, string> = {
    genero: "Gênero musical",
    ocasiao: "Ocasião",
    sazonal: "Sazonal",
    comodidade: "Comodidade",
};

/** Tags que só descrevem jogo: não entram no que o público vai viver de um show ou festa. */
export const TAGS_SO_DE_ESPORTE = new Set(["classico", "final", "copa-do-mundo"]);

const ICONE_DO_GRUPO: Record<string, Icone> = {
    genero: MusicNote01,
    ocasiao: CalendarCheck01,
    sazonal: CalendarDate,
    comodidade: Star01,
};

/**
 * Gênero: o microfone é o que se canta à frente da banda; o disco, o que o DJ roda; o fone, o que chega pronto
 * ao ouvido; o raio, a guitarra alta. Tag sem desenho no conjunto fica com o ícone do grupo.
 */
const ICONE_DA_TAG: Record<string, Icone> = {
    pagode: Microphone01,
    samba: Microphone01,
    sertanejo: Microphone01,
    forro: Microphone01,
    piseiro: Microphone01,
    axe: Microphone01,
    mpb: Microphone01,
    gospel: Microphone01,
    rap: Microphone01,
    funk: Disc01,
    eletronica: Disc01,
    techno: Disc01,
    house: Disc01,
    psytrance: Disc01,
    flashback: Disc01,
    pop: Headphones01,
    kpop: Headphones01,
    indie: Headphones01,
    black: Headphones01,
    latina: Headphones01,
    reggae: Headphones01,
    rock: Zap,
    metal: Zap,
    turne: Plane,
    estreia: Rocket01,
    despedida: Hand,
    tributo: Star04,
    aniversario: Gift01,
    formatura: GraduationHat01,
    calourada: Users01,
    beneficente: HeartHand,
    sunset: Sunset,
    after: Moon01,
    casais: Hearts,
    "ar-livre": Sun,
    classico: Shield01,
    final: Trophy01,
    carnaval: Stars01,
    reveillon: Stars02,
    "festa-junina": Flag01,
    halloween: MoonStar,
    natal: Star06,
    "dia-dos-namorados": Heart,
    "dia-das-maes": CalendarHeart01,
    "dia-dos-pais": CalendarHeart01,
    "dia-das-criancas": CalendarHeart01,
    ferias: Luggage01,
    verao: Umbrella01,
    "copa-do-mundo": Globe01,
    camarote: Diamond01,
    "area-vip": Award01,
    "meet-and-greet": UsersCheck,
    mesa: Table,
    estacionamento: Car01,
    transfer: Bus,
    hospedagem: Building02,
    "espaco-kids": FaceSmile,
    acessivel: CheckVerified01,
};

export const iconeDaTag = (id: string, grupo: string): Icone => ICONE_DA_TAG[id] ?? ICONE_DO_GRUPO[grupo] ?? Star01;
