const express = require('express');
const path = require('path');
const axios = require('axios');
const fs = require('fs');
const bwipjs = require('bwip-js');
const PDFDocument = require('pdfkit'); // Biblioteca para gerar o arquivo físico

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// CREDENCIAIS REAIS DOS CORREIOS (Pessoa Física)
// Insiram os dados reais aqui para o CWS
// ==========================================
const CWS_USUARIO = 'NOME_DE_USUARIO';
const CWS_SENHA = 'SENHA_DO_MEU_CORREIOS';
const CWS_CARTAO_POSTAGEM = '0067599079'; // Alterem se tiverem o cartão real atrelado

let pedidosFaturados = [];

// ==========================================
// ENDPOINTS
// ==========================================

// Rota 1: Criar Pedido
app.post('/api/orders', (req, res) => {
    const novoPedido = {
        id: Math.floor(Math.random() * 10000) + 1000,
        ...req.body,
        status: 'pending'
    };
    pedidosFaturados.push(novoPedido);
    res.status(201).json(novoPedido);
});

// Rota 2: Gerar PLP Oficial e Arquivo PDF
app.post('/api/plps', async (req, res) => {
    const { orderIds } = req.body;

    try {
        // ==========================================
        // 1. AUTENTICAÇÃO REAL NO CWS (Correios Web Services)
        // ==========================================
        const CWS_USUARIO = '11919953647'; 
        const CWS_SENHA = 'WLMJNLblu79HiqBGncKVLKuaTJFDE9RtvUBuRrSI';
        // Cartão da loja (ficará em branco no teste)
        const CWS_CARTAO_POSTAGEM = 'CARTAO_DA_LOJA'; 

        // Encripta as credenciais no formato padrão exigido pela API
        const credenciais = Buffer.from(`${CWS_USUARIO}:${CWS_SENHA}`).toString('base64');
        
        console.log("🔐 A iniciar comunicação segura com os Correios...");

        // Bate na API oficial para validar o vosso acesso
        const authResponse = await axios.post('https://api.correios.com.br/token/v1/autentica', 
            {}, // body vazio
            { 
                headers: { 
                    'Authorization': `Basic ${credenciais}`, 
                    'Content-Type': 'application/json' 
                } 
            }
        );
        
        const tokenJWT = authResponse.data.token;
        console.log("✅ Autenticação de sucesso! Token JWT recebido dos Correios.");

        // ==========================================
        // 2. SIMULAÇÃO DO FECHAMENTO DA PLP E PDF
        // ==========================================
        /* * NOTA PARA A APRESENTAÇÃO:
         * O bloco abaixo é onde entra a requisição real de fechamento.
         * Ele só vai funcionar quando tiverem o Cartão de Postagem da loja.
         * Por enquanto, passamos direto para a geração do PDF para o cliente ver a tela a funcionar.
         */
        
        const numeroPLP = Math.floor(Math.random() * 900000) + 100000; 

        // GERAÇÃO FÍSICA DO ARQUIVO PDF (Etiqueta PLP)
       // ==========================================
        // 3. GERAÇÃO FÍSICA DO ARQUIVO PDF (Etiqueta PLP)
        // ==========================================
        const doc = new PDFDocument({ margin: 30, size: 'A4' });
        const nomeArquivo = `PLP_${numeroPLP}.pdf`;
        const caminhoArquivo = path.join(__dirname, 'public', nomeArquivo);
        
        const stream = fs.createWriteStream(caminhoArquivo);
        doc.pipe(stream);

        // Simulando um código de rastreio real
        const codigoRastreio = 'BR' + Math.floor(Math.random() * 900000000) + 'BR';

        // Gera a imagem do Código de Barras na memória
        const barcodeBuffer = await bwipjs.toBuffer({
            bcid: 'code128',       // Padrão usado pelos Correios
            text: codigoRastreio,  // O texto que o laser vai ler
            scale: 3,              // Escala da imagem
            height: 15,            // Altura das barras
            includetext: false,    // Vamos colocar o texto manualmente no PDF
        });

        // --- INÍCIO DO DESENHO "BONITINHO" DA ETIQUETA ---

        // Caixa da Etiqueta
        doc.rect(30, 30, 350, 250).stroke();

        // Cabeçalho
        doc.font('Helvetica-Bold').fontSize(14).text('BARÃO GEEK HOUSE', 30, 45, { align: 'center', width: 350 });
        doc.font('Helvetica').fontSize(10).text('ETIQUETA DE POSTAGEM - CORREIOS', 30, 65, { align: 'center', width: 350 });
        doc.moveTo(30, 85).lineTo(380, 85).stroke();

        // Dados do Envio
        doc.font('Helvetica-Bold').fontSize(10).text('Remetente:', 40, 100);
        doc.font('Helvetica').text('Barão Geek House', 105, 100);
        
        doc.font('Helvetica-Bold').text('Destinatário:', 40, 115);
        doc.font('Helvetica').text('Igor (Cliente Teste)', 115, 115);

        doc.font('Helvetica-Bold').text('Serviço:', 40, 130);
        doc.font('Helvetica').text('PAC / SEDEX', 90, 130);

        doc.moveTo(30, 155).lineTo(380, 155).stroke();

        // Código de Rastreio e Código de Barras
        doc.font('Helvetica-Bold').fontSize(12).text(`Rastreio: ${codigoRastreio}`, 30, 170, { align: 'center', width: 350 });
        
        // Injeta a imagem do código de barras gerada pelo bwip-js
        doc.image(barcodeBuffer, 85, 190, { width: 240, height: 60 });

        // --- FIM DO DESENHO ---

        doc.end();

        stream.on('finish', () => {
            res.status(200).json({
                id: numeroPLP,
                status: "submitted",
                pdfUrl: `/${nomeArquivo}`
            });
        });

    } catch (error) {
        console.error("❌ Erro na API dos Correios:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: "Credenciais inválidas ou serviço dos Correios indisponível." });
    }
});
// Rota 3: Rastreio Real (Sem "amortecedores")
app.get('/api/tracking/:codigo', async (req, res) => {
    const codigo = req.params.codigo;
    
    try {
        const response = await axios.get(`https://api.linketrack.com/track/json?user=teste&token=1abcd00b2731640e886fb41a8a9671ad1434c599dbaa0a0de9a5aa619f29a83f&codigo=${codigo}`);
        
        // Se a API retornar sucesso, mas disser que o objeto não existe na base
        if (!response.data.eventos || response.data.eventos.length === 0) {
            return res.status(404).json({ error: "Código rastreado, mas sem informações nos Correios ainda." });
        }

        res.status(200).json(response.data);
    } catch (error) {
        // Agora, se der erro (código falso ou API caiu), ele avisa de verdade e não gera dados falsos.
        console.error("Erro real na busca:", error.message);
        res.status(400).json({ error: "Código de rastreio inválido ou API indisponível." });
    }
});

app.listen(3000, () => {
    console.log(`🚀 Servidor rodando: http://localhost:3000`);
});