// SUBSTITUA PELA URL DO SEU POCKETBASE
const PB_URL = 'http://127.0.0.1:8090';
const pb = new PocketBase(PB_URL);
const form = document.getElementById('leadForm');
const mensagem = document.getElementById('mensagem');
const submitButton = document.getElementById('submitButton'); // Adicionado o botão para controle de estado
const colecaoLeads = 'leads';

const selectEstado = document.getElementById('estado_uf');
const selectCidade = document.getElementById('cidade');



// --- Funções Auxiliares para o Bot ---

// Função para selecionar aleatoriamente um valor em um array
function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// Geração de dados aleatórios
const nomes = ['Marcos', 'Fernanda', 'Ricardo', 'Juliana', 'Pedro', 'Sofia'];
const sobrenomes = ['Silva', 'Santos', 'Oliveira', 'Pereira', 'Souza'];
const dominios = ['gmail.com', 'outlook.com', 'yahoo.com', 'teste.com'];
const generos = ['Masculino', 'Feminino', 'Outro'];

// UF padrão que o bot tentará selecionar:
const UF_PADRAO_TESTE = 'SP';


/**
 * Preenche o formulário automaticamente com dados aleatórios e seleciona um estado/cidade conhecido.
 */
async function autofillForm() {
    mensagem.textContent = '';
    mensagem.classList.remove('text-error', 'text-success');

    // 1. Geração de Dados
    const nomeAleatorio = randomChoice(nomes) + ' ' + randomChoice(sobrenomes);
    const emailAleatorio = nomeAleatorio.toLowerCase().replace(/ /g, '.') + Math.floor(Math.random() * 99) + '@' + randomChoice(dominios);

    // 2. Preenchimento de Nome e Email
    document.getElementById('nome').value = nomeAleatorio;
    document.getElementById('email').value = emailAleatorio;

    // 3. Seleção de Gênero (Radio Button)
    const generoAleatorio = randomChoice(generos);
    const radioInput = document.querySelector(`input[name="genero"][value="${generoAleatorio}"]`);
    if (radioInput) {
        radioInput.checked = true;
    }

    // 4. Seleção do Estado (UF)
    // Dispara o evento 'change' após definir o valor para carregar as cidades
    selectEstado.value = UF_PADRAO_TESTE;
    selectEstado.dispatchEvent(new Event('change'));

    // 5. Seleção da Cidade (Espera as cidades serem carregadas e seleciona a primeira)
    // O carregamento do IBGE é assíncrono, então precisamos esperar um pouco.
    await new Promise(resolve => setTimeout(resolve, 1500)); // Espera 1.5s (Aumentado para garantir o carregamento)

    if (selectCidade.options.length > 1) {
        // Seleciona uma cidade aleatória da lista (exceto a opção "Selecione a Cidade")
        const randomIndex = Math.floor(Math.random() * (selectCidade.options.length - 1)) + 1;
        selectCidade.selectedIndex = randomIndex;
    }

    // Feedback
    mensagem.textContent = `✅ Formulário preenchido com dados de ${UF_PADRAO_TESTE}. Clique em ENVIAR para testar o PocketBase!`;
    mensagem.classList.add('text-success');
    submitButton.disabled = false;
    submitButton.textContent = 'RECEBER MEU GPS DA ALMA';
}


// --- Listener do Bot ---
document.getElementById('autoFillButton').addEventListener('click', autofillForm);


// --- 1. Lógica de Carregamento de Geografia (IBGE API) ---
async function carregarEstados() {
    selectEstado.innerHTML = '<option value="">Carregando Estados...</option>';
    try {
        // API do IBGE para UFs
        const response = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados?orderBy=nome');
        const estados = await response.json();

        selectEstado.innerHTML = '<option value="">Selecione o Estado</option>'; // Limpa e adiciona o placeholder
        estados.forEach(estado => {
            const option = document.createElement('option');
            option.value = estado.sigla; // Valor que será salvo no PocketBase (ex: SP, MG)
            option.textContent = estado.nome;
            selectEstado.appendChild(option);
        });
    } catch (e) {
        console.error("Erro ao carregar estados do IBGE:", e);
        selectEstado.innerHTML = '<option value="">Erro ao carregar estados</option>';
    }
}

async function carregarCidades(uf) {
    selectCidade.innerHTML = '<option value="">Carregando Cidades...</option>';
    selectCidade.disabled = true;

    try {
        // API do IBGE para cidades da UF selecionada
        const response = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`);
        const cidades = await response.json();

        selectCidade.innerHTML = '<option value="">Selecione a Cidade</option>'; // Limpa e adiciona o placeholder
        cidades.forEach(cidade => {
            const option = document.createElement('option');
            option.value = cidade.nome; // Nome da cidade
            option.textContent = cidade.nome;
            selectCidade.appendChild(option);
        });

        selectCidade.disabled = false;
    } catch (e) {
        console.error("Erro ao carregar cidades do IBGE:", e);
        selectCidade.innerHTML = '<option value="">Erro ao carregar cidades</option>';
    }
}

// Evento para carregar as cidades quando o estado muda
selectEstado.addEventListener('change', (e) => {
    const uf = e.target.value;
    if (uf) {
        carregarCidades(uf);
    } else {
        selectCidade.innerHTML = '<option value="">Selecione a Cidade</option>';
        selectCidade.disabled = true;
    }
});

// --- 2. Lógica de Envio do Formulário ---
form.addEventListener('submit', async function (e) {
    e.preventDefault();
    submitButton.disabled = true; // Desabilita o botão para evitar cliques duplicados
    submitButton.textContent = 'Enviando...';

    const nome = document.getElementById('nome').value;
    const email = document.getElementById('email').value;

    // Coleta o gênero (o checked radio button)
    const radioGenero = document.querySelector('input[name="genero"]:checked');
    const genero = radioGenero ? radioGenero.value : '';

    // Coleta os valores da UF e Cidade
    const estado_uf = selectEstado.value;
    const cidade = selectCidade.value;

    // Validação simples (garante que Estado e Cidade foram selecionados)
    if (!estado_uf || !cidade) {
        mensagem.textContent = '❌ Por favor, selecione o Estado e a Cidade.';
        mensagem.classList.add('text-error');
        mensagem.classList.remove('text-success');
        submitButton.disabled = false;
        submitButton.textContent = 'RECEBER MEU GPS DA ALMA';
        return;
    }

    const dadosDoLead = {
        'nome': nome,
        'email': email,
        'genero': genero,
        'estado_uf': estado_uf,
        'cidade': cidade,
    };

    mensagem.textContent = '';
    mensagem.classList.remove('text-error', 'text-success');

    try {
        await pb.collection(colecaoLeads).create(dadosDoLead);

        mensagem.textContent = '✅ Sucesso! Seu lead foi capturado.';
        mensagem.classList.add('text-success');
        form.reset();
        selectCidade.innerHTML = '<option value="">Selecione a Cidade</option>';
        selectCidade.disabled = true;

    } catch (error) {
        console.error('Erro ao cadastrar o lead:', error);

        let erroMsg = '❌ Erro ao enviar. Verifique o console e o PocketBase.';
        if (error.response && error.response.data) {
            // Tenta encontrar uma mensagem de erro específica do PocketBase
            const errors = Object.values(error.response.data);
            if (errors.length > 0 && errors[0].message) {
                erroMsg = `❌ Erro: ${errors[0].message}`;
            }
        }

        mensagem.textContent = erroMsg;
        mensagem.classList.add('text-error');
        mensagem.classList.remove('text-success');

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'RECEBER MEU GPS DA ALMA';
    }
});

// INICIALIZAÇÃO: Carrega os estados assim que a página é aberta
carregarEstados();

/**
 * Script para Rolagem Lenta (Smooth Scroll)
 * Aplica o comportamento de rolagem suave a todos os links internos (href="#...")
 *
 * NOTA: Para navegadores modernos, a melhor prática é usar "scroll-behavior: smooth;" no CSS do <html> ou <body>.
 * Este script é um fallback robusto e performático para a rolagem em si.
 */
document.addEventListener('DOMContentLoaded', function () {
    // 1. Seleciona todos os links internos que apontam para uma âncora (#)
    const smoothScrollLinks = document.querySelectorAll('a[href^="#"]');

    smoothScrollLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');

            // Impede o salto instantâneo padrão do navegador
            e.preventDefault();

            // Ignora links que são apenas "#" (âncoras vazias)
            if (targetId === '#') {
                return;
            }

            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                // Rola suavemente até o elemento de destino
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start' // Garante que o topo do elemento fique no topo da viewport
                });

                // Opcional: Atualiza a URL no histórico (sem recarregar) para refletir a nova seção
                window.history.pushState(null, null, targetId);
            }
        });
    });
});