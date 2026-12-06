
const API = "https://blockstream.info/api";

const addressInput = document.getElementById("address");
const statusEl = document.getElementById("status");
const balanceEl = document.getElementById("balance");
const receivedEl = document.getElementById("received");
const unconfirmedEl = document.getElementById("unconfirmed");
const transactionsEl = document.getElementById("transactions");
const earningsEl = document.getElementById("earnings");

const formatBTC = (sats) => (sats / 100000000).toFixed(8) + " BTC";

function validAddress(address) {
  return /^(bc1[a-z0-9]{20,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(address);
}

async function monitorWallet() {
  const address = addressInput.value.trim();

  if (!validAddress(address)) {
    statusEl.textContent = "Please enter a valid Bitcoin mainnet address.";
    return;
  }

  statusEl.textContent = "Checking blockchain...";

  try {
    const response = await fetch(`${API}/address/${encodeURIComponent(address)}`);

    if (!response.ok) {
      throw new Error("Blockchain API request failed");
    }

    const data = await response.json();

    const confirmed =
      data.chain_stats.funded_txo_sum -
      data.chain_stats.spent_txo_sum;

    const unconfirmed =
      data.mempool_stats.funded_txo_sum -
      data.mempool_stats.spent_txo_sum;

    balanceEl.textContent = formatBTC(confirmed);
    receivedEl.textContent =
      "Total received: " + formatBTC(data.chain_stats.funded_txo_sum);

    unconfirmedEl.textContent =
      "Unconfirmed balance: " + formatBTC(unconfirmed);

    statusEl.textContent = "Wallet monitored successfully.";

    localStorage.setItem("btcAddress", address);

    await loadTransactions(address);
  } catch (error) {
    statusEl.textContent =
      "Unable to check wallet. Please try again later.";
    console.error(error);
  }
}

async function loadTransactions(address) {
  transactionsEl.innerHTML = "";

  try {
    const response = await fetch(
      `${API}/address/${encodeURIComponent(address)}/txs`
    );

    if (!response.ok) throw new Error("Transaction request failed");

    const transactions = await response.json();

    if (transactions.length === 0) {
      transactionsEl.textContent = "No transactions found.";
      return;
    }

    transactions.slice(0, 10).forEach((tx) => {
      const li = document.createElement("li");
      li.textContent =
        tx.txid.slice(0, 16) + "... | " +
        (tx.status.confirmed ? "Confirmed" : "Unconfirmed");
      transactionsEl.appendChild(li);
    });
  } catch (error) {
    transactionsEl.textContent = "Could not load transactions.";
    console.error(error);
  }
}

function loadEarnings() {
  const records = JSON.parse(
    localStorage.getItem("btcEarnings") || "[]"
  );

  earningsEl.innerHTML = "";

  records.forEach((record) => {
    const li = document.createElement("li");
    li.textContent =
      record.source + " — " + record.amount + " BTC (manual record)";
    earningsEl.appendChild(li);
  });
}

document.getElementById("monitor").addEventListener(
  "click",
  monitorWallet
);

document.getElementById("add").addEventListener("click", () => {
  const source = document.getElementById("source").value.trim();
  const amount = Number(document.getElementById("amount").value);

  if (!source || !Number.isFinite(amount) || amount <= 0) {
    alert("Enter an earning source and a positive BTC amount.");
    return;
  }

  const records = JSON.parse(
    localStorage.getItem("btcEarnings") || "[]"
  );

  records.push({ source, amount });

  localStorage.setItem("btcEarnings", JSON.stringify(records));

  document.getElementById("source").value = "";
  document.getElementById("amount").value = "";

  loadEarnings();
});

const savedAddress = localStorage.getItem("btcAddress");

if (savedAddress) {
  addressInput.value = savedAddress;
}

loadEarnings();
