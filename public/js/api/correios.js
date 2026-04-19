// URL do servidor local do seu amigo. Ajuste a porta se ele não estiver usando a 3000.
const API_URL = '/api';

export async function enviarPedido(pedidoData) {
    // payload exato exigido pelo CreateOrderBody do schema.ts
    const payload = {
        customerName: pedidoData.nome,
        recipientName: pedidoData.nome,
        recipientCep: pedidoData.cep,
        recipientAddress: pedidoData.rua,
        recipientNumber: pedidoData.numero,
        recipientComplement: pedidoData.complemento || null,
        recipientNeighborhood: pedidoData.bairro,
        recipientCity: pedidoData.cidade,
        recipientState: pedidoData.estado,
        weightGrams: 300, 
        heightCm: 4,
        widthCm: 11,
        lengthCm: 16,
        serviceCode: "03220",
        notaFiscalChave: "35231012345678000199550010000001231000001234"
    };

    const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error("Falha ao integrar pedido com o servidor.");
    return await res.json();
}

export async function gerarLotePlp(orderIds) {
    // payload exigido pelo CreatePlpBody do schema.ts
    const payload = {
        orderIds: orderIds,
        cartaoPostagem: "0067599079"
    };

    const res = await fetch(`${API_URL}/plps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error("O servidor rejeitou a criação da PLP.");
    return await res.json();
}