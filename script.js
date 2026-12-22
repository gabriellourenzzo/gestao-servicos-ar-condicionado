const formulario = document.querySelector(".form-cliente");

let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
let clienteEmEdicao = null;

const listaClientes = document.querySelector("#lista-clientes");
const campoBusca = document.querySelector("#busca-cliente");

clientes.forEach(function (cliente, indice) {
    if (!cliente.id) {
        cliente.id = Date.now() + indice;
    }
});

localStorage.setItem("clientes", JSON.stringify(clientes));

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

function salvarClientes() {
    localStorage.setItem("clientes", JSON.stringify(clientes));
}

// Exibir clientes
function exibirClientes(filtro = "") {
    listaClientes.innerHTML = "";

    const termo = filtro.trim().toLowerCase();

    const filtrados = clientes.filter(function (cliente) {
        return [
            cliente.nome,
            cliente.documento,
            cliente.telefone
        ].some(valor => String(valor || "").toLowerCase().includes(termo));
    });

    if (filtrados.length === 0) {
        listaClientes.innerHTML = `
            <div class="empty-state">
                Nenhum cliente encontrado.
            </div>
        `;
        return;
    }

    filtrados.forEach(function (cliente) {
        const item = document.createElement("article");
        item.className = "cliente-card";

        item.innerHTML = `
            <h3>${escapar(cliente.nome)}</h3>

            <p><strong>Código:</strong> ${escapar(cliente.id)}</p>
            <p><strong>Documento:</strong> ${escapar(cliente.documento)}</p>
            <p><strong>Telefone:</strong> ${escapar(cliente.telefone)}</p>
            <p><strong>E-mail:</strong> ${escapar(cliente.email)}</p>
            <p><strong>Endereço:</strong> ${escapar(cliente.endereco)}</p>
            <p><strong>Tipo:</strong> ${cliente.tipo === "juridica" ? "Pessoa Jurídica" : "Pessoa Física"}</p>

            <div class="acoes-cliente">
                <button class="btn-historico"
                    onclick="abrirHistorico(${cliente.id})">
                    Ver perfil e histórico
                </button>

                <button class="btn-editar"
                    onclick="editarCliente(${cliente.id})">
                    Editar
                </button>

                <button class="btn-excluir"
                    onclick="excluirCliente(${cliente.id})">
                    Excluir
                </button>
            </div>

            <div id="historico-${cliente.id}"></div>
        `;

        listaClientes.appendChild(item);
    });
}

// Cadastrar ou atualizar
formulario.addEventListener("submit", function (event) {
    event.preventDefault();

    const nome = document.querySelector("#nome").value.trim();
    const documento = document.querySelector("#documento").value.trim();
    const telefone = document.querySelector("#telefone").value.trim();
    const email = document.querySelector("#email").value.trim();
    const endereco = document.querySelector("#endereco").value.trim();
    const tipo = document.querySelector("#tipo").value;

    if (!nome || !documento || !telefone || !endereco || !tipo) {
        alert("Preencha os campos obrigatórios.");
        return;
    }

    const documentoDuplicado = clientes.some(function (cliente) {
        return cliente.documento.trim() === documento &&
            cliente.id !== clienteEmEdicao;
    });

    if (documentoDuplicado) {
        alert("Já existe um cliente cadastrado com esse documento.");
        return;
    }

    if (clienteEmEdicao !== null) {
        const indice = clientes.findIndex(c => c.id === clienteEmEdicao);

        if (indice === -1) {
            alert("Cliente não encontrado.");
            return;
        }

        clientes[indice] = {
            ...clientes[indice],
            nome,
            documento,
            telefone,
            email,
            endereco,
            tipo
        };

        clienteEmEdicao = null;

    } else {
        clientes.push({
            id: Date.now(),
            nome,
            documento,
            telefone,
            email,
            endereco,
            tipo
        });
    }

    salvarClientes();
    formulario.reset();

    document.querySelector("#botao-cliente").textContent = "Cadastrar cliente";
    document.querySelector("#cancelar-edicao-cliente").hidden = true;

    exibirClientes(campoBusca.value);

    alert("Cliente salvo com sucesso.");
});

function editarCliente(id) {
    const cliente = clientes.find(c => c.id === id);

    if (!cliente) return;

    clienteEmEdicao = id;

    document.querySelector("#nome").value = cliente.nome;
    document.querySelector("#documento").value = cliente.documento;
    document.querySelector("#telefone").value = cliente.telefone;
    document.querySelector("#email").value = cliente.email;
    document.querySelector("#endereco").value = cliente.endereco;
    document.querySelector("#tipo").value = cliente.tipo;

    document.querySelector("#botao-cliente").textContent = "Salvar alterações";
    document.querySelector("#cancelar-edicao-cliente").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelector("#cancelar-edicao-cliente").addEventListener("click", function () {
    clienteEmEdicao = null;
    formulario.reset();

    document.querySelector("#botao-cliente").textContent = "Cadastrar cliente";
    this.hidden = true;
});

function excluirCliente(id) {
    const possuiOrdens = (JSON.parse(localStorage.getItem("ordensServico")) || [])
        .some(ordem => String(ordem.clienteId) === String(id));

    if (possuiOrdens) {
        alert("Este cliente possui ordens de serviço vinculadas. Não é possível excluí-lo.");
        return;
    }

    if (!confirm("Tem certeza de que deseja excluir este cliente?")) {
        return;
    }

    clientes = clientes.filter(cliente => cliente.id !== id);

    salvarClientes();
    exibirClientes(campoBusca.value);
}

function abrirHistorico(clienteId) {
    const historico = document.querySelector(`#historico-${clienteId}`);

    if (!historico) return;

    if (historico.innerHTML.trim() !== "") {
        historico.innerHTML = "";
        return;
    }

    const ordens = JSON.parse(localStorage.getItem("ordensServico")) || [];

    const ordensCliente = ordens.filter(function (ordem) {
        return String(ordem.clienteId) === String(clienteId);
    });

    const totalRecebido = ordensCliente
        .filter(o => o.pagamento === "Pago")
        .reduce((total, o) => total + Number(o.valor || 0), 0);

    const totalPendente = ordensCliente
        .filter(o => o.pagamento === "Pendente")
        .reduce((total, o) => total + Number(o.valor || 0), 0);

    historico.innerHTML = `
        <div class="detalhes-cliente">

            <h4>Resumo financeiro</h4>

            <div class="resumo-financeiro-cliente">
                <div>
                    <strong>Total recebido</strong>
                    <span>${moeda(totalRecebido)}</span>
                </div>

                <div>
                    <strong>Total pendente</strong>
                    <span>${moeda(totalPendente)}</span>
                </div>
            </div>

            <h4>Histórico de serviços</h4>

            ${ordensCliente.length === 0
                ? `<p>Nenhum serviço registrado para este cliente.</p>`
                : ordensCliente.map(function (ordem) {
                    return `
                        <div class="card-os">
                            <h4>OS-${String(ordem.numero).padStart(4, "0")}</h4>
                            <p><strong>Categoria:</strong> ${escapar(ordem.categoria)}</p>
                            <p><strong>Descrição:</strong> ${escapar(ordem.descricao)}</p>
                            <p><strong>Data:</strong> ${escapar(ordem.data)}</p>
                            <p><strong>Status:</strong> ${escapar(ordem.status)}</p>
                            <p><strong>Pagamento:</strong> ${escapar(ordem.pagamento)}</p>
                            <p><strong>Valor:</strong> ${moeda(ordem.valor)}</p>

                            <button class="btn-editar-os"
                                onclick="window.location.href='ordens-servico.html?editar=${ordem.id}'">
                                Abrir ordem de serviço
                            </button>
                        </div>
                    `;
                }).join("")
            }

        </div>
    `;
}

campoBusca.addEventListener("input", function () {
    exibirClientes(this.value);
});

exibirClientes();