const dq = [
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

  const { data: userData, error: userError } =
    await window.supabaseClient.auth.getUser();

  if (userError || !userData.user) {
    list.textContent = "Brak zalogowanego administratora. Zaloguj się ponownie.";
    console.error("Błąd użytkownika:", userError);
    return;
  }

  const { data, error } = await window.supabaseClient
    .from("podania")
    .select("id, imie, odpowiedzi, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    list.innerHTML = `
      <div class="empty-state">
        <h3>Błąd pobierania podań</h3>
        <p>${esc(error.message)}</p>
        <p>Kod błędu: ${esc(error.code || "brak")}</p>
        <p>ID zalogowanego użytkownika:</p>
        <small>${esc(userData.user.id)}</small>
      </div>
    `;
    console.error("Błąd Supabase:", error);
    return;
  }

  applications = data || [];

  if (applications.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <h3>Nie znaleziono podań</h3>
        <p>Połączenie z Supabase działa, ale tabela nie zwróciła żadnych rekordów.</p>
        <p>ID zalogowanego użytkownika:</p>
        <small>${esc(userData.user.id)}</small>
      </div>
    `;
    return;
  }

  renderApps();
}
  const { data, error } = await window.supabaseClient
    .from("podania")
    .select("id, imie, odpowiedzi, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    $("applicationList").textContent =
      "Nie udało się pobrać podań. Sprawdź uprawnienia administratora.";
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
    const answers = Array.isArray(x.odpowiedzi) ? x.odpowiedzi : [];

    const hay = [
      x.imie,
      x.created_at,
      ...answers.flatMap(y => [y.question, y.answer])
    ].join(" ").toLowerCase();

    return (!search || hay.includes(search)) &&
      (filter === "Wszystkie" || (x.status || "Nowe") === filter);
  });

  $("count").textContent = `${shown.length} / ${applications.length}`;

  $("applicationList").innerHTML = shown.length
    ? shown.map(x => {
        const answers = Array.isArray(x.odpowiedzi)
          ? x.odpowiedzi : [];

        const date = x.created_at
          ? new Date(x.created_at).toLocaleString("pl-PL")
          : "Brak daty";

        const status = x.status || "Nowe";

        return `
          <article class="application">
            <div class="application-title">
              <div>
                <h3>${esc(x.imie)}</h3>
                <small>${esc(date)}</small>
              </div>
              <span class="application-status">
                ${esc(status)}
              </span>
            </div>

            ${answers.map(y => `
              <div class="answer-item">
                <b>${esc(y.question)}</b>
                <p>${esc(y.answer)}</p>
              </div>
            `).join("")}

            <div class="application-actions">
              <label>Status
                <select data-id="${x.id}">
                  <option ${status === "Nowe" ? "selected" : ""}>Nowe</option>
                  <option ${status === "Zdane" ? "selected" : ""}>Zdane</option>
                  <option ${status === "Niezdane" ? "selected" : ""}>Niezdane</option>
                </select>
              </label>
              <button data-del="${x.id}">Usuń podanie</button>
            </div>
          </article>
        `;
      }).join("")
    : applications.length
      ? '<p class="empty-state">Brak pasujących podań.</p>'
      : '<p class="empty-state">Nie ma jeszcze podań.</p>';

  $("applicationList").querySelectorAll("select[data-id]")
    .forEach(select => {
      select.onchange = async () => {
        const { error } = await window.supabaseClient
          .from("podania")
          .update({ status: select.value })
          .eq("id", select.dataset.id);

        if (error) {
          alert("Nie udało się zmienić statusu.");
          await drawApps();
          return;
        }

        await drawApps();
      };
    });

  $("applicationList").querySelectorAll("[data-del]")
    .forEach(button => {
      button.onclick = async () => {
        if (!confirm("Czy na pewno usunąć podanie?")) return;

        const { error } = await window.supabaseClient
          .from("podania")
          .delete()
          .eq("id", button.dataset.del);

        if (error) {
          alert("Nie udało się usunąć podania.");
          return;
        }

        await drawApps();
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

  const { data, error } = await window.supabaseClient.auth.getSession();

  if (error) {
    showError("Nie udało się sprawdzić sesji.");
    return;
  }

  if (data.session) {
    await openDash();
  }
}

init();
