import { initTabs, preencherFormEndereco, limparFormEndereco, adicionarPedidoNaTabela } from './ui.js';
import { consultarCep, buscarCepReversoAPI } from './services/viacep.js';
import { enviarPedido, gerarLotePlp } from './api/correios.js';

let estadoAtual = "SP";

document.addEventListener('DOMContentLoaded', () => {
    initTabs();

    // 1. ABRIR CHECKOUT
    document.querySelectorAll('[id^="btn-comprar"]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('checkout-section').style.display = 'block';
            document.getElementById('checkout-section').scrollIntoView({ behavior: 'smooth' });
        });
    });

    // 2. BUSCA DE CEP PADRÃO
    document.getElementById('cep').addEventListener('blur', async (e) => {
        const cep = e.target.value;
        if (cep.length >= 8) {
            document.getElementById('rua').value = "A procurar...";
            try {
                const data = await consultarCep(cep);
                preencherFormEndereco(data);
                estadoAtual = data.uf;
            } catch (error) {
                alert(error.message);
                limparFormEndereco();
            }
        }
    });

    // 3. BUSCA REVERSA
    document.getElementById('btn-toggle-reversa').addEventListener('click', () => {
        const box = document.getElementById('busca-reversa-box');
        box.style.display = box.style.display === 'block' ? 'none' : 'block';
    });

    document.getElementById('btn-buscar-reversa').addEventListener('click', async () => {
        const uf = document.getElementById('rev-uf').value;
        const cidade = document.getElementById('rev-cidade').value;
        const rua = document.getElementById('rev-rua').value;
        const divResultados = document.getElementById('resultado-reverso');

        divResultados.innerHTML = "A procurar...";
        try {
            const resultados = await buscarCepReversoAPI(uf, cidade, rua);
            divResultados.innerHTML = "";
            
            resultados.forEach(item => {
                const div = document.createElement('div');
                div.className = 'cep-item';
                div.innerHTML = `<strong>${item.cep}</strong> - ${item.logradouro}, ${item.bairro}`;
                div.onclick = () => {
                    document.getElementById('cep').value = item.cep;
                    preencherFormEndereco(item);
                    estadoAtual = item.uf;
                    document.getElementById('busca-reversa-box').style.display = 'none';
                };
                divResultados.appendChild(div);
            });
        } catch (error) {
            divResultados.innerHTML = `<p style='color: #ff4444;'>${error.message}</p>`;
        }
    });

    // 4. INTEGRAÇÃO REAL: FINALIZAR PEDIDO
    document.getElementById('btn-finalizar-pedido').addEventListener('click', async (e) => {
        const btn = e.target;
        const pedidoData = {
            nome: "Igor (Cliente Teste)",
            cep: document.getElementById('cep').value.replace(/\D/g, ''),
            rua: document.getElementById('rua').value,
            numero: document.getElementById('numero').value,
            complemento: document.getElementById('complemento').value,
            bairro: document.getElementById('bairro').value,
            cidade: document.getElementById('cidade').value,
            estado: estadoAtual
        };

        if (!pedidoData.cep || !pedidoData.numero) {
            alert("Preencha o CEP e o Número."); return;
        }

        btn.innerText = "A enviar para o Servidor...";
        btn.disabled = true;

        try {
            const pedidoCriado = await enviarPedido(pedidoData);
            alert(`Sucesso! Pedido #${pedidoCriado.id} gerado no sistema logístico.`);
            btn.innerText = "Pago e Finalizado";
            
            // Joga o pedido automaticamente para a tabela da aba Admin
            adicionarPedidoNaTabela(pedidoCriado.id, pedidoCriado.customerName);
            
        } catch (error) {
            alert("O Backend não respondeu. Verifica se o servidor está a correr no terminal.");
            btn.innerText = "Tentar Novamente";
            btn.disabled = false;
        }
    });

    // 5. INTEGRAÇÃO REAL: GERAR PLP (Com PDF)
    document.getElementById('btn-gerar-plp').addEventListener('click', async (e) => {
        const checkboxes = document.querySelectorAll('.chk-pedido:checked');
        const ids = Array.from(checkboxes).map(chk => parseInt(chk.value));

        if (ids.length === 0) {
            alert("Selecione pelo menos um pedido para gerar a PLP."); return;
        }

        const btn = e.target;
        btn.innerText = "A processar PLP no CWS...";
        btn.disabled = true;

        try {
            const plpGerada = await gerarLotePlp(ids);
            
            // Aqui entra a novidade: o link do PDF clicável!
            document.getElementById('msg-plp').innerHTML = 
                `✅ Sucesso! PLP #${plpGerada.id} fechada. <br>
                <a href="${plpGerada.pdfUrl}" target="_blank" style="color: #fff; text-decoration: underline; margin-top: 10px; display: inline-block;">
                    📄 Abrir/Descarregar Arquivo PDF da Etiqueta
                </a>`;
            document.getElementById('msg-plp').style.display = 'block';
            
        } catch (error) {
            alert("O servidor rejeitou a PLP. Verifica os dados com o back-end.");
        } finally {
            btn.innerText = "Gerar Nova PLP";
            btn.disabled = false;
        }
    });

    // 6. RASTREIO REAL
    document.getElementById('btn-rastrear').addEventListener('click', async () => {
        const cod = document.getElementById('codigo-rastreio').value.trim();
        if(cod === '') { alert('Digita um código de rastreio!'); return; }
        
        const btn = document.getElementById('btn-rastrear');
        btn.innerText = "A procurar nos Correios...";
        
        try {
            const res = await fetch(`/api/tracking/${cod}`);
            
            if (!res.ok) {
                const erroData = await res.json();
                throw new Error(erroData.error || "Erro na busca");
            }

            const rastreio = await res.json();
            
            const timeline = document.getElementById('timeline-rastreio');
            timeline.innerHTML = ''; // Limpa a linha do tempo
            timeline.style.display = 'block';

            if (rastreio.eventos && rastreio.eventos.length > 0) {
                rastreio.eventos.forEach(evento => {
                    timeline.innerHTML += `
                        <div class="timeline-event">
                            <div class="event-date">${evento.data} às ${evento.hora}</div>
                            <div class="event-status">${evento.status}</div>
                            <div style="font-size: 0.85rem; color: #a0a0a0;">${evento.local}</div>
                        </div>
                    `;
                });
            } else {
                timeline.innerHTML = `<p style="color: #ff6600;">Código válido, mas sem atualizações de trânsito ainda.</p>`;
            }
        } catch (error) {
            // Exibe o erro real vindo do backend
            const timeline = document.getElementById('timeline-rastreio');
            timeline.style.display = 'block';
            timeline.innerHTML = `<p style="color: #ff4444;">${error.message}</p>`;
        } finally {
            btn.innerText = "Buscar Encomenda";
        }
    });
});