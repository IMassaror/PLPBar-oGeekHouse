export function initTabs() {
    const botoes = document.querySelectorAll('.nav-links button');
    botoes.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = e.target.getAttribute('data-target');
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            document.querySelectorAll('.nav-links button').forEach(b => b.classList.remove('active'));
            
            document.getElementById(targetId).classList.add('active');
            e.target.classList.add('active');
        });
    });
}

export function preencherFormEndereco(data) {
    document.getElementById('rua').value = data.logradouro;
    document.getElementById('bairro').value = data.bairro;
    document.getElementById('cidade').value = data.localidade;
    document.getElementById('numero').focus();
}

export function limparFormEndereco() {
    document.getElementById('rua').value = "";
    document.getElementById('bairro').value = "";
    document.getElementById('cidade').value = "";
}

export function adicionarPedidoNaTabela(pedidoId, nomeCliente) {
    const tabela = document.getElementById('tabela-pedidos');
    
    // Remove a mensagem de "Nenhum pedido" se ela existir
    if (tabela.innerText.includes("Nenhum pedido")) {
        tabela.innerHTML = "";
    }

    const tr = document.createElement('tr');
    tr.style.borderBottom = "1px solid #333";
    tr.innerHTML = `
        <td style="padding: 0.5rem;"><input type="checkbox" class="chk-pedido" value="${pedidoId}" checked></td>
        <td style="padding: 0.5rem;">#${pedidoId}</td>
        <td style="padding: 0.5rem;">${nomeCliente}</td>
        <td style="padding: 0.5rem; color: #28a745;">Aguardando PLP</td>
    `;
    tabela.appendChild(tr);
}