export async function consultarCep(cep) {
    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) throw new Error("CEP inválido");

    const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
    const data = await res.json();
    
    if (data.erro) throw new Error("CEP não encontrado");
    return data;
}

export async function buscarCepReversoAPI(uf, cidade, rua) {
    if (cidade.length < 3 || rua.length < 3) throw new Error("Dados insuficientes");

    const url = `https://viacep.com.br/ws/${uf}/${encodeURI(cidade)}/${encodeURI(rua)}/json/`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.length === 0 || data.erro) throw new Error("Endereço não encontrado");
    return data;
}