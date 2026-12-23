
const clientes = JSON.parse(localStorage.getItem("clientes")) || [];
const ordensServico = JSON.parse(localStorage.getItem("ordensServico")) || [];

// Ordens canceladas não entram nos indicadores financeiros.
const ordensFinanceiras = ordensServico.filter(
    ordem => ordem.status !== "Cancelada"
);

const moeda = function (valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
};

const escapar = function (valor) {
    return String(valor ?? "").replace(/[&<>"']/g, function (caractere) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[caractere];
    });
};

const buscarCliente = function (clienteId) {
    return clientes.find(cliente =>
        String(cliente.id) === String(clienteId)
    );
};

// Indicadores operacionais
const totalClientes = clientes.length;
const totalOS = ordensServico.length;

const osAbertas = ordensServico.filter(
    o => o.status === "Pendente"
).length;

const osAndamento = ordensServico.filter(
    o => o.status === "Em andamento"
).length;

const osConcluidas = ordensServico.filter(
    o => o.status === "Concluído"
).length;

// Indicadores financeiros
const pagamentosPendentes = ordensFinanceiras.filter(
    o => o.pagamento === "Pendente"
).length;

const totalAReceber = ordensFinanceiras
    .filter(o => o.pagamento === "Pendente")
    .reduce((total, o) => total + Number(o.valor || 0), 0);

const totalRecebido = ordensFinanceiras
    .filter(o => o.pagamento === "Pago")
    .reduce((total, o) => total + Number(o.valor || 0), 0);

document.querySelector("#total-clientes").textContent = totalClientes;
document.querySelector("#total-os").textContent = totalOS;
document.querySelector("#os-abertas").textContent = osAbertas;
document.querySelector("#os-andamento").textContent = osAndamento;
document.querySelector("#os-concluidas").textContent = osConcluidas;
document.querySelector("#pagamentos-pendentes").textContent = pagamentosPendentes;
document.querySelector("#total-a-receber").textContent = moeda(totalAReceber);
document.querySelector("#total-recebido").textContent = moeda(totalRecebido);

// Ordens recentes
function filtrarOrdens(statusSelecionado) {
    const lista = document.querySelector("#lista-os-recentes");
    lista.innerHTML = "";

    let filtradas = [...ordensServico];

    if (statusSelecionado !== "Todas") {
        filtradas = filtradas.filter(
            o => o.status === statusSelecionado
        );
    }

    filtradas.sort(
        (a, b) => Number(b.numero || b.id) - Number(a.numero || a.id)
    );

    const recentes = filtradas.slice(0, 5);

    if (recentes.length === 0) {
        lista.innerHTML = `
            <tr>
                <td colspan="6">Nenhuma ordem encontrada.</td>
            </tr>
        `;
    }

    recentes.forEach(function (ordem) {
        const cliente = buscarCliente(ordem.clienteId);
        const linha = document.createElement("tr");

        linha.innerHTML = `
            <td>OS-${String(ordem.numero).padStart(4, "0")}</td>
            <td>${escapar(cliente ? cliente.nome : "Cliente não encontrado")}</td>
            <td>${escapar(ordem.categoria)}</td>
            <td>${escapar(ordem.data)}</td>
            <td>
                <span class="status-os status-${String(ordem.status).toLowerCase().replaceAll(" ", "-")}">
                    ${escapar(ordem.status)}
                </span>
            </td>
            <td>
                <button class="btn-editar-os"
                    onclick="window.location.href='ordens-servico.html?editar=${ordem.id}'">
                    Editar
                </button>
            </td>
        `;

        lista.appendChild(linha);
    });

    document.querySelectorAll(".filtros-os button").forEach(function (botao) {
        botao.classList.remove("filtro-ativo");

        const texto = botao.textContent.trim();

        if (
            (statusSelecionado === "Todas" && texto === "Todas") ||
            (statusSelecionado === "Pendente" && texto === "Abertas") ||
            (statusSelecionado === "Em andamento" && texto === "Em andamento") ||
            (statusSelecionado === "Concluído" && texto === "Concluídas") ||
            (statusSelecionado === "Cancelada" && texto === "Canceladas")
        ) {
            botao.classList.add("filtro-ativo");
        }
    });
}

filtrarOrdens("Todas");

// Histórico financeiro
function filtrarFinanceiro(statusSelecionado) {
    const lista = document.querySelector("#lista-financeiro");
    lista.innerHTML = "";

    let filtradas = [...ordensFinanceiras];

    if (statusSelecionado !== "Todos") {
        filtradas = filtradas.filter(
            o => o.pagamento === statusSelecionado
        );
    }

    filtradas.sort(
        (a, b) => Number(b.numero || b.id) - Number(a.numero || a.id)
    );

    if (filtradas.length === 0) {
        lista.innerHTML = `
            <tr>
                <td colspan="5">Nenhum registro financeiro encontrado.</td>
            </tr>
        `;
    }

    filtradas.forEach(function (ordem) {
        const cliente = buscarCliente(ordem.clienteId);
        const linha = document.createElement("tr");

        linha.innerHTML = `
            <td>OS-${String(ordem.numero).padStart(4, "0")}</td>
            <td>${escapar(cliente ? cliente.nome : "Cliente não encontrado")}</td>
            <td>${escapar(ordem.categoria)}</td>
            <td>${moeda(ordem.valor)}</td>
            <td>
                <select
                    class="seletor-pagamento ${ordem.pagamento === "Pago" ? "pagamento-pago" : "pagamento-pendente"}"
                    onchange="alterarPagamento(${ordem.id}, this.value)">
                    <option value="Pendente" ${ordem.pagamento === "Pendente" ? "selected" : ""}>Pendente</option>
                    <option value="Pago" ${ordem.pagamento === "Pago" ? "selected" : ""}>Pago</option>
                </select>
            </td>
        `;

        lista.appendChild(linha);
    });

    document.querySelectorAll(".filtros-financeiros button").forEach(function (botao) {
        botao.classList.remove("filtro-financeiro-ativo");

        const texto = botao.textContent.trim();

        if (
            (statusSelecionado === "Todos" && texto === "Todos") ||
            (statusSelecionado === "Pendente" && texto === "Pendentes") ||
            (statusSelecionado === "Pago" && texto === "Pagos")
        ) {
            botao.classList.add("filtro-financeiro-ativo");
        }
    });
}

filtrarFinanceiro("Todos");

// Alterar pagamento
function alterarPagamento(ordemId, novoStatus) {
    const ordens = JSON.parse(
        localStorage.getItem("ordensServico")
    ) || [];

    const ordem = ordens.find(
        o => Number(o.id) === Number(ordemId)
    );

    if (!ordem) {
        alert("Ordem de serviço não encontrada.");
        return;
    }

    if (ordem.status === "Cancelada") {
        alert("Não é possível alterar o pagamento de uma OS cancelada.");
        return;
    }

    ordem.pagamento = novoStatus;

    localStorage.setItem(
        "ordensServico",
        JSON.stringify(ordens)
    );

    alert("Situação do pagamento atualizada.");
    window.location.reload();
}

// Gráfico financeiro dos últimos seis meses.
// A referência é a data agendada da OS, não a data efetiva do pagamento.
function gerarGraficoFinanceiro() {
    const container = document.querySelector("#grafico-financeiro");

    const hoje = new Date();
    const meses = [];

    for (let i = 5; i >= 0; i--) {
        const data = new Date(
            hoje.getFullYear(),
            hoje.getMonth() - i,
            1
        );

        meses.push({
            ano: data.getFullYear(),
            mes: data.getMonth(),
            nome: data.toLocaleDateString(
                "pt-BR",
                { month: "short" }
            ),
            recebido: 0,
            pendente: 0
        });
    }

    ordensFinanceiras.forEach(function (ordem) {
        if (!ordem.data) return;

        const partes = ordem.data.split("-").map(Number);

        if (partes.length !== 3) return;

        const ano = partes[0];
        const mes = partes[1] - 1;

        const registro = meses.find(
            m => m.ano === ano && m.mes === mes
        );

        if (!registro) return;

        if (ordem.pagamento === "Pago") {
            registro.recebido += Number(ordem.valor || 0);
        } else {
            registro.pendente += Number(ordem.valor || 0);
        }
    });

    const maiorValor = Math.max(
        1,
        ...meses.map(m =>
            Math.max(m.recebido, m.pendente)
        )
    );

    container.innerHTML = meses.map(function (mes) {
        const alturaRecebido =
            (mes.recebido / maiorValor) * 100;

        const alturaPendente =
            (mes.pendente / maiorValor) * 100;

        return `
            <div class="mes-grafico">
                <div class="barras-grafico">
                    <div class="barra barra-recebido"
                        style="height:${alturaRecebido}%"
                        title="Recebido: ${moeda(mes.recebido)}"></div>

                    <div class="barra barra-pendente"
                        style="height:${alturaPendente}%"
                        title="Pendente: ${moeda(mes.pendente)}"></div>
                </div>

                <strong>${escapar(mes.nome)}</strong>
                <div class="grafico-valores">
                    ${moeda(mes.recebido)}
                </div>
            </div>
        `;
    }).join("");

    container.insertAdjacentHTML("beforeend", `
        <div class="legenda-grafico">
            <div class="legenda-item">
                <span class="legenda-cor barra-recebido"></span>
                Recebido
            </div>

            <div class="legenda-item">
                <span class="legenda-cor barra-pendente"></span>
                Pendente
            </div>
        </div>
    `);
}

gerarGraficoFinanceiro();
