const campoCliente = document.querySelector("#cliente");
const formularioOS = document.querySelector(".form-os");

let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
let ordensServico = JSON.parse(localStorage.getItem("ordensServico")) || [];
let ordemEmEdicao = null;

// Numeração sequencial preservando as OS existentes
let proximoNumeroOS = Number(localStorage.getItem("proximoNumeroOS")) || 1;

const numerosUtilizados = new Set();

ordensServico.forEach(function (ordem) {
    const numero = Number(ordem.numero);

    if (numero > 0 && !numerosUtilizados.has(numero)) {
        numerosUtilizados.add(numero);
    }
});

let maiorNumeroOS = Math.max(0, ...numerosUtilizados);

ordensServico.forEach(function (ordem) {
    if (!Number(ordem.numero) || ordem.numero <= 0) {
        maiorNumeroOS++;
        ordem.numero = maiorNumeroOS;
    } else if (ordensServico.filter(o => Number(o.numero) === Number(ordem.numero)).length > 1) {
        maiorNumeroOS++;
        ordem.numero = maiorNumeroOS;
    }
});

proximoNumeroOS = Math.max(
    proximoNumeroOS,
    maiorNumeroOS + 1
);

localStorage.setItem("ordensServico", JSON.stringify(ordensServico));
localStorage.setItem("proximoNumeroOS", proximoNumeroOS);

// Carregar clientes no seletor
function carregarClientes() {
    campoCliente.innerHTML = '<option value="">Selecione um cliente</option>';

    clientes.forEach(function (cliente) {
        const opcao = document.createElement("option");
        opcao.value = cliente.id;
        opcao.textContent = cliente.nome;
        campoCliente.appendChild(opcao);
    });
}

carregarClientes();

function moeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, function (caractere) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[caractere];
    });
}

function salvarOrdens() {
    localStorage.setItem("ordensServico", JSON.stringify(ordensServico));
    localStorage.setItem("proximoNumeroOS", proximoNumeroOS);
}

// Cadastro e edição
formularioOS.addEventListener("submit", function (event) {
    event.preventDefault();

    const clienteId = document.querySelector("#cliente").value;
    const categoria = document.querySelector("#categoria").value;
    const descricao = document.querySelector("#descricao").value.trim();
    const data = document.querySelector("#data").value;
    const status = document.querySelector("#status").value;
    const pagamento = document.querySelector("#pagamento").value;
    const valor = Number(document.querySelector("#valor").value);

    if (!clienteId || !categoria || !descricao || !data || !status || !pagamento) {
        alert("Preencha todos os campos obrigatórios.");
        return;
    }

    if (!Number.isFinite(valor) || valor < 0) {
        alert("Informe um valor válido para o serviço.");
        return;
    }

    const clienteExiste = clientes.some(c => String(c.id) === String(clienteId));

    if (!clienteExiste) {
        alert("Selecione um cliente válido.");
        return;
    }

    if (ordemEmEdicao !== null) {
        const indice = ordensServico.findIndex(o => Number(o.id) === Number(ordemEmEdicao));

        if (indice === -1) {
            alert("Ordem de serviço não encontrada.");
            return;
        }

        ordensServico[indice] = {
            ...ordensServico[indice],
            clienteId,
            categoria,
            descricao,
            data,
            status,
            pagamento,
            valor
        };

        ordemEmEdicao = null;

        document.querySelector("#titulo-formulario-os").textContent = "Criar ordem de serviço";
        document.querySelector("#botao-os").textContent = "Criar ordem de serviço";
        document.querySelector("#cancelar-edicao-os").hidden = true;

        alert("Ordem de serviço atualizada.");

    } else {
        const novaOrdem = {
            id: Date.now(),
            numero: proximoNumeroOS,
            clienteId,
            categoria,
            descricao,
            data,
            status,
            pagamento,
            valor
        };

        ordensServico.push(novaOrdem);
        proximoNumeroOS++;

        alert("Ordem de serviço cadastrada com sucesso.");
    }

    salvarOrdens();
    formularioOS.reset();
    exibirOrdens();
});

function exibirOrdens() {
    const listas = {
        "Pendente": document.querySelector("#lista-abertas"),
        "Em andamento": document.querySelector("#lista-andamento"),
        "Concluído": document.querySelector("#lista-concluidas"),
        "Cancelada": document.querySelector("#lista-canceladas")
    };

    Object.values(listas).forEach(lista => lista.innerHTML = "");

    let filtradas = [...ordensServico];

    const busca = document.querySelector("#busca-os").value.trim().toLowerCase();
    const categoria = document.querySelector("#filtro-categoria").value;
    const status = document.querySelector("#filtro-status").value;
    const dataInicio = document.querySelector("#filtro-data-inicio").value;
    const dataFim = document.querySelector("#filtro-data-fim").value;

    filtradas = filtradas.filter(function (ordem) {
        const cliente = clientes.find(c => String(c.id) === String(ordem.clienteId));

        const texto = [
            ordem.numero,
            cliente ? cliente.nome : "",
            ordem.descricao
        ].join(" ").toLowerCase();

        const correspondeBusca = !busca || texto.includes(busca);
        const correspondeCategoria = !categoria || ordem.categoria === categoria;
        const correspondeStatus = !status || ordem.status === status;
        const correspondeInicio = !dataInicio || ordem.data >= dataInicio;
        const correspondeFim = !dataFim || ordem.data <= dataFim;

        return correspondeBusca &&
            correspondeCategoria &&
            correspondeStatus &&
            correspondeInicio &&
            correspondeFim;
    });

    filtradas.sort((a, b) => Number(b.numero) - Number(a.numero));

    Object.keys(listas).forEach(function (statusOrdem) {
        const ordensStatus = filtradas.filter(o => o.status === statusOrdem);

        if (ordensStatus.length === 0) {
            listas[statusOrdem].innerHTML = `
                <div class="empty-state">
                    Nenhuma ordem encontrada.
                </div>
            `;
            return;
        }

        ordensStatus.forEach(function (ordem) {
            const cliente = clientes.find(c => String(c.id) === String(ordem.clienteId));

            const item = document.createElement("article");
            item.className = "card-os";

            item.innerHTML = `
                <h3>OS-${String(ordem.numero).padStart(4, "0")}</h3>

                <h4>${escapar(cliente ? cliente.nome : "Cliente não encontrado")}</h4>

                <p><strong>Categoria:</strong> ${escapar(ordem.categoria)}</p>
                <p><strong>Descrição:</strong> ${escapar(ordem.descricao)}</p>
                <p><strong>Data:</strong> ${escapar(ordem.data)}</p>
                <p><strong>Valor:</strong> ${moeda(ordem.valor)}</p>
                <p>
                    <strong>Pagamento:</strong>
                    <span class="status-pagamento ${ordem.pagamento === "Pago" ? "pagamento-pago" : "pagamento-pendente"}">
                        ${escapar(ordem.pagamento)}
                    </span>
                </p>

                <label>Status do serviço:</label>

                <select onchange="alterarStatus(${ordem.id}, this.value)">
                    <option value="Pendente" ${ordem.status === "Pendente" ? "selected" : ""}>Aberta</option>
                    <option value="Em andamento" ${ordem.status === "Em andamento" ? "selected" : ""}>Em andamento</option>
                    <option value="Concluído" ${ordem.status === "Concluído" ? "selected" : ""}>Concluída</option>
                    <option value="Cancelada" ${ordem.status === "Cancelada" ? "selected" : ""}>Cancelada</option>
                </select>

                <div class="acoes-os">
                    <button class="btn-editar" onclick="editarOrdem(${ordem.id})">
                        Editar
                    </button>

                    <button class="btn-imprimir" onclick="imprimirOrdem(${ordem.id})">
                        Imprimir
                    </button>

                    <button class="btn-excluir" onclick="excluirOrdem(${ordem.id})">
                        Excluir
                    </button>
                </div>
            `;

            listas[statusOrdem].appendChild(item);
        });
    });
}

// Alteração de status
function alterarStatus(id, novoStatus) {
    const ordem = ordensServico.find(o => Number(o.id) === Number(id));

    if (!ordem) return;

    ordem.status = novoStatus;

    salvarOrdens();
    exibirOrdens();
}

// Edição
function editarOrdem(id) {
    const ordem = ordensServico.find(o => Number(o.id) === Number(id));

    if (!ordem) {
        alert("Ordem de serviço não encontrada.");
        return;
    }

    ordemEmEdicao = id;

    document.querySelector("#cliente").value = ordem.clienteId;
    document.querySelector("#categoria").value = ordem.categoria;
    document.querySelector("#descricao").value = ordem.descricao;
    document.querySelector("#data").value = ordem.data;
    document.querySelector("#status").value = ordem.status;
    document.querySelector("#pagamento").value = ordem.pagamento;
    document.querySelector("#valor").value = ordem.valor ?? "";

    document.querySelector("#titulo-formulario-os").textContent =
        "Editar ordem de serviço";

    document.querySelector("#botao-os").textContent =
        "Salvar alterações";

    document.querySelector("#cancelar-edicao-os").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Cancelar edição
document.querySelector("#cancelar-edicao-os").addEventListener("click", function () {
    ordemEmEdicao = null;
    formularioOS.reset();

    document.querySelector("#titulo-formulario-os").textContent =
        "Criar ordem de serviço";

    document.querySelector("#botao-os").textContent =
        "Criar ordem de serviço";

    this.hidden = true;
});

// Exclusão
function excluirOrdem(id) {
    if (!confirm("Tem certeza de que deseja excluir esta ordem de serviço?")) {
        return;
    }

    ordensServico = ordensServico.filter(o => Number(o.id) !== Number(id));

    salvarOrdens();
    exibirOrdens();
}

// Impressão
function imprimirOrdem(id) {
    const ordem = ordensServico.find(o => Number(o.id) === Number(id));

    if (!ordem) return;

    const cliente = clientes.find(c => String(c.id) === String(ordem.clienteId));

    const janela = window.open("", "_blank");

    if (!janela) {
        alert("Permita a abertura de janelas para imprimir a ordem de serviço.");
        return;
    }

    janela.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Ordem de Serviço</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #172b4d;
                }
                h1 { margin-bottom: 5px; }
                h2 { margin-top: 35px; border-bottom: 1px solid #ccc; padding-bottom: 8px; }
                .cabecalho { border-bottom: 3px solid #172b4d; padding-bottom: 20px; }
                .campo { margin: 15px 0; }
                .campo strong { display: inline-block; min-width: 150px; }
                .assinaturas { display: flex; justify-content: space-between; margin-top: 100px; }
                .assinaturas div { width: 40%; border-top: 1px solid #333; text-align: center; padding-top: 10px; }
                @media print { button { display: none; } }
            </style>
        </head>
        <body>
            <div class="cabecalho">
                <h1>ClimaGestão</h1>
                <p>Ordem de Serviço</p>
                <h2>OS-${String(ordem.numero).padStart(4, "0")}</h2>
            </div>

            <h2>Dados do cliente</h2>
            <div class="campo"><strong>Nome:</strong> ${escapar(cliente ? cliente.nome : "Não encontrado")}</div>
            <div class="campo"><strong>Documento:</strong> ${escapar(cliente ? cliente.documento : "")}</div>
            <div class="campo"><strong>Telefone:</strong> ${escapar(cliente ? cliente.telefone : "")}</div>
            <div class="campo"><strong>Endereço:</strong> ${escapar(cliente ? cliente.endereco : "")}</div>

            <h2>Dados do serviço</h2>
            <div class="campo"><strong>Categoria:</strong> ${escapar(ordem.categoria)}</div>
            <div class="campo"><strong>Descrição:</strong> ${escapar(ordem.descricao)}</div>
            <div class="campo"><strong>Data agendada:</strong> ${escapar(ordem.data)}</div>
            <div class="campo"><strong>Status:</strong> ${escapar(ordem.status)}</div>
            <div class="campo"><strong>Pagamento:</strong> ${escapar(ordem.pagamento)}</div>
            <div class="campo"><strong>Valor:</strong> ${moeda(ordem.valor)}</div>

            <div class="assinaturas">
                <div>Assinatura do cliente</div>
                <div>Responsável técnico</div>
            </div>

            <script>
                window.onload = function () {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    janela.document.close();
}

// Filtros
[
    "#busca-os",
    "#filtro-categoria",
    "#filtro-status",
    "#filtro-data-inicio",
    "#filtro-data-fim"
].forEach(function (seletor) {
    document.querySelector(seletor).addEventListener("input", exibirOrdens);
    document.querySelector(seletor).addEventListener("change", exibirOrdens);
});

document.querySelector("#limpar-filtros").addEventListener("click", function () {
    document.querySelector("#busca-os").value = "";
    document.querySelector("#filtro-categoria").value = "";
    document.querySelector("#filtro-status").value = "";
    document.querySelector("#filtro-data-inicio").value = "";
    document.querySelector("#filtro-data-fim").value = "";

    exibirOrdens();
});

// Abrir ordem pela URL
const parametrosURL = new URLSearchParams(window.location.search);
const ordemParaEditar = parametrosURL.get("editar");

if (ordemParaEditar) {
    editarOrdem(Number(ordemParaEditar));
}

exibirOrdens();