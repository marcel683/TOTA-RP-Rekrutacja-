onst dq = [
  "Przedstaw się i napisz kilka słów o sobie.",
  "Ile masz lat i ile czasu dziennie możesz poświęcić na serwer?",
  "Dlaczego chcesz dołączyć do administracji TOTA RP?",
  "Czy masz doświadczenie w administracji? Jeśli tak, opisz je.",
  "Jak zachowasz się w sytuacji konfliktu między graczami?",
  "Co zrobisz, gdy znajomy złamie regulamin?"
];

const dr = [
  "Kultura osobista — szacunek wobec społeczności.",
  "Aktywność — regularna obecność na serwerze.",
  "Odpowiedzialność — rozsądne podejmowanie decyzji.",
  "Znajomość zasad i regulaminu TOTA RP."
];

const $ = id => document.getElementById(id);

const get = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem("tota_" + k)) ?? d;
  } catch {
    return d;
  }
};

const put = (k, v) =>
  localStorage.setItem("tota_" + k, JSON.stringify(v));

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

let applications = [];

function showError(message) {
  $("loginMessage").textContent = message;
}

function normalizeStatus(status) {
  const value = String(status || "Nowe").trim().toLowerCase();

  if (value === "zdane") return "Zdane";
  if (value === "niezdane") return "Niezdane";
  return "Nowe";
}

function statusBadge(status) {
  const value = normalizeStatus(status);

  const styles = {
    Nowe: "background:#f59e0b;color:#171717;",
    Zdane: "background:#16a34a;color:white;",
    Niezdane: "background:#dc2626;color:white;"
  };

  return `
    <span style="
      display:inline-block;
      padding:7px 12px;
      border-radius:20px;
      font-size:12px;
      font-weight:800;
      letter-spacing:.5px;
      white-space:nowrap;
      ${styles[value]}
    ">${value.toUpperCase()}</span>
  `;
}

$("loginForm").onsubmit = async e => {
  e.preventDefault();

  if (!window.supabaseClient) {
    showError("Nie udało się połączyć z Supabase.");
    return;
  }

  const email = $("username").value.trim();
  const password = $("password").value;

  const { error } = await window.supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showError("Logowanie nieudane. Sprawdź e-mail i hasło.");
    return;
  }

  await openDash();
};

async function openDash() {
  $("loginBox").hidden = true;
  $("dashboard").hidden = false;

  load();
  await drawApps();
}

function load() {
  $("questionText").value = get("questions", dq).join("\n");
  $("requirementText").value = get("requirements", dr).join("\n");
  $("resultText").value = get("results", "");
}

$("logout").onclick = async () => {
  await window.supabaseClient.auth.signOut();
  location.reload();
};

document.querySelectorAll(".tabs button").forEach(b => {
  b.onclick = () => {
    document.querySelectorAll(".tabs button")
      .forEach(x => x.classList.toggle("selected", x === b));

    document.querySelectorAll(".panel").forEach(p => {
      p.hidden = p.id !== b.dataset.view;
    });
  };
});

$("saveQuestions").onclick = () => {
  put("questions", $("questionText").value
    .split("\n").map(x => x.trim()).filter(Boolean));

  alert("Pytania zapisane.");
};

$("saveRequirements").onclick = () => {
  put("requirements", $("requirementText").value
    .split("\n").map(x => x.trim()).filter(Boolean));

  alert("Wymagania zapisane.");
};

$("saveResults").onclick = () => {
  put("results", $("resultText").value);
  alert("Wyniki zapisane.");
};

async function drawApps() {
  const list = $("applicationList");
  list.textContent = "Pobieranie podań...";

  const { data, error } = await window.supabaseClient
    .from("podania")
    .select("id, imie, odpowiedzi, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Nie udało się pobrać podań.";
    console.error(error);
    return;
  }

  applications = data || [];
  renderApps();
}

function renderApps() {
  const search = ($("applicationSearch").value || "")
    .trim().toLowerCase();

  const filter = $("statusFilter").value || "Wszystkie";

  const shown = applications.filter(x => {
    const answers = Array.isArray(x.odpowiedzi)
      ? x.odpowiedzi : [];

    const hay = [
      x.imie,
      x.created_at,
      ...answers.flatMap(y => [y.question, y.answer])
    ].join(" ").toLowerCase();

    return (!search || hay.includes(search)) &&
      (filter === "Wszystkie" ||
       normalizeStatus(x.status) === filter);
  });

  $("count").textContent =
    `${shown.length} / ${applications.length}`;

  $("applicationList").innerHTML = shown.length
    ? shown.map(x => {
        const answers = Array.isArray(x.odpowiedzi)
          ? x.odpowiedzi : [];

        const date = x.created_at
          ? new Date(x.created_at).toLocaleString("pl-PL")
          : "Brak daty";

        const status = normalizeStatus(x.status);

        return `
          <details class="application">
            <summary style="
              list-style:none;
              cursor:pointer;
              display:flex;
              align-items:center;
              justify-content:space-between;
              gap:12px;
              padding:12px;
            ">
              <div style="min-width:0;">
                <h3>${esc(x.imie || "Bez imienia")}</h3>
                <small>${esc(date)}</small>
              </div>

              <div style="
                display:flex;
                align-items:center;
                gap:12px;
              ">
                ${statusBadge(status)}
                <span style="font-size:22px;">⌄</span>
              </div>
            </summary>

            <div class="application-content">
              ${answers.map(y => `
                <div class="answer-item">
                  <b>${esc(y.question)}</b>
                  <p>${esc(y.answer)}</p>
                </div>
              `).join("")}

              <div class="application-actions">
                <label>Status
                  <select data-id="${esc(x.id)}">
                    <option value="Nowe"
                      ${status === "Nowe" ? "selected" : ""}>
                      Nowe
                    </option>
                    <option value="Zdane"
                      ${status === "Zdane" ? "selected" : ""}>
                      Zdane
                    </option>
                    <option value="Niezdane"
                      ${status === "Niezdane" ? "selected" : ""}>
                      Niezdane
                    </option>
                  </select>
                </label>

                <button type="button" data-del="${esc(x.id)}">
                  Usuń podanie
                </button>
              </div>
            </div>
          </details>
        `;
      }).join("")
    : applications.length
      ? '<p class="empty-state">Brak pasujących podań.</p>'
      : '<p class="empty-state">Nie ma jeszcze podań.</p>';

  $("applicationList")
    .querySelectorAll("select[data-id]")
    .forEach(select => {
      select.onchange = async () => {
        const newStatus = select.value;
        const oldApp = applications.find(
          x => String(x.id) === select.dataset.id
        );

        if (!oldApp) return;

        const oldStatus = normalizeStatus(oldApp.status);
        select.disabled = true;

        try {
          const { data, error } = await window.supabaseClient
            .from("podania")
            .update({ status: newStatus })
            .eq("id", select.dataset.id)
            .select("id");

          if (error) throw error;

          if (!data || data.length === 0) {
            throw new Error("Nie zmieniono żadnego rekordu. Sprawdź uprawnienia RLS w Supabase.");
          }

          oldApp.status = newStatus;

          renderApps();
          alert("Status został zapisany.");

        } catch (error) {
          console.error("Błąd zmiany statusu:", error);
          alert("Nie udało się zmienić statusu: " + error.message);
          oldApp.status = oldStatus;
          await drawApps();
        }
      };
    });

  $("applicationList")
    .querySelectorAll("button[data-del]")
    .forEach(button => {
      button.onclick = async () => {
        if (!confirm("Czy na pewno chcesz usunąć to podanie?")) {
          return;
        }

        button.disabled = true;

        try {
          const { data, error } = await window.supabaseClient
            .from("podania")
            .delete()
            .eq("id", button.dataset.del)
            .select("id");

          if (error) throw error;

          if (!data || data.length === 0) {
            throw new Error("Nie usunięto żadnego rekordu. Sprawdź uprawnienia RLS w Supabase.");
          }

          applications = applications.filter(
            x => String(x.id) !== button.dataset.del
          );

          renderApps();
          alert("Podanie zostało usunięte.");

        } catch (error) {
          console.error("Błąd usuwania:", error);
          alert("Nie udało się usunąć podania: " + error.message);
          await drawApps();
        }
      };
    });
}

$("applicationSearch").addEventListener("input", renderApps);
$("statusFilter").addEventListener("change", renderApps);

async function init() {
  if (!window.supabaseClient) {
    showError("Brak połączenia z Supabase.");
    return;
  }

  const { data, error } =
    await window.supabaseClient.auth.getSession();

  if (error) {
    showError("Nie udało się sprawdzić sesji.");
    return;
  }

  if (data.session) {
    await openDash();
  }
}

init();
