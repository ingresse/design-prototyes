import { Badge } from "@/components/base/badges/badges";

/** Diz de quem é a tela: a mesma pessoa pode ser produtora num evento e comissária em outro (BAS-81). */
export function SeloDeVisao({ de }: { de: "produtor" | "comissario" }) {
    return (
        <Badge size="md" type="pill-color" color={de === "produtor" ? "gray" : "brand"}>
            {de === "produtor" ? "Visão do produtor" : "Visão do comissário"}
        </Badge>
    );
}
