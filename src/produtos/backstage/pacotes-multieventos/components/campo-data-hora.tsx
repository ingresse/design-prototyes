import { useEffect, useState } from "react";
import { CampoData, CampoHora } from "../../components/campos-de-data-e-hora";

/*
 * Data e hora em dois campos (ABV-17, exceção à UI-FRM-008 decidida pelo Victor), gravando um ISO
 * local "AAAA-MM-DDTHH:mm". Rótulos inteiros, como no Criar evento: "Data de início" e "Hora de início".
 * `sugestao`: enquanto a pessoa não mexe, o campo vazio recebe a sugestão (ex.: o fim no início do
 * último jogo, PMV-13).
 */
export function CampoDataHora({
    rotuloData,
    rotuloHora,
    valor,
    onChange,
    erro,
    dica,
    sugestao,
}: {
    rotuloData: string;
    rotuloHora: string;
    valor: string;
    onChange: (iso: string) => void;
    erro?: string;
    dica?: string;
    sugestao?: string;
}) {
    const [data, setData] = useState(valor.slice(0, 10));
    const [hora, setHora] = useState(valor.slice(11, 16));
    // Mudança de fora (sugestão, troca de registro) aparece nos campos.
    useEffect(() => {
        setData(valor.slice(0, 10));
        setHora(valor.slice(11, 16));
    }, [valor]);
    useEffect(() => {
        if (!valor && sugestao) onChange(sugestao);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sugestao]);

    const mudar = (d: string, h: string) => {
        setData(d);
        setHora(h);
        onChange(d && h ? `${d}T${h}` : "");
    };
    return (
        <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
                <CampoData label={rotuloData} valor={data} onChange={(d) => mudar(d, hora)} isRequired isInvalid={!!erro} />
                <CampoHora label={rotuloHora} valor={hora} onChange={(h) => mudar(data, h)} isRequired isInvalid={!!erro} />
            </div>
            {erro ? <p className="text-sm text-error-primary">{erro}</p> : dica ? <p className="text-sm text-tertiary">{dica}</p> : null}
        </div>
    );
}
