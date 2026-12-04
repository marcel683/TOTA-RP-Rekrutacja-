const defaultQ = [
  "Przedstaw się i napisz kilka słów o sobie.",
  "Ile masz lat i ile czasu dziennie możesz poświęcić na serwer?",
  "Dlaczego chcesz dołączyć do administracji TOTA RP?",
  "Czy masz doświadczenie w administracji? Jeśli tak, opisz je.",
  "Jak zachowasz się w sytuacji konfliktu między graczami?",
  "Co zrobisz, gdy znajomy złamie regulamin?"
];

const defaultR = [
  "Kultura osobista — szacunek wobec społeczności.",
  "Aktywność — regularna obecność na serwerze.",
  "Odpowiedzialność — rozsądne podejmowanie decyzji.",
  "Znajomość zasad i regulaminu TOTA RP."
];

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("tota_" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function renderPublicContent() {
  const req = document.getElementById("requirements");

  if (req) {
    const requirements = read("requirements", defaultR);
    req.innerHTML = requirements.map((value, index) => {
      const parts = String(value).split(" — ");
      return `<article class="req-card">
        <strong>${String(index + 1).padStart(2, "0")}</strong>
        <div><h3>${esc(parts[0])}</h3>
        <p>${esc(parts.slice(1).join(" — "))}</p></div>
      </article>`;
    }).join("");
  }

  const questionBox = document.getElementById("questions");

  if (questionBox) {
    const questions = read("questions", defaultQ);
    questionBox.innerHTML = questions.map((question, index) =>
      `<div class="question">
        <label>${index + 1}. ${esc(question)}
        <textarea name="a${index}" required placeholder="Twoja odpowiedź..."></textarea>
        </label>
      </div>`
    ).join("");
  }

  const resultBox = document.getElementById("results");

  if (resultBox) {
    resultBox.textContent =
      read("results", "") || "Nie opublikowano jeszcze wyników rekrutacji.";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderPublicContent();

  const form = document.getElementById("apply");
  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const message = document.getElementById("applyMessage");
    const button = form.querySelector('button[type="submit"]');

    if (!window.supabaseClient) {
      message.textContent = "Błąd połączenia z bazą danych.";
      return;
    }

    const data = new FormData(form);
    const questions = read("questions", defaultQ);

    const answers = questions.map((question, index) => ({
      question,
      answer: data.get("a" + index) || ""
    }));

    button.disabled = true;
    message.textContent = "Wysyłanie podania...";

    try {
      const { error } = await window.supabaseClient
        .from("podania")
        .insert({
          imie: String(data.get("discord") || ""),
          odpowiedzi: answers,
          status: "Nowe"
        });

      if (error) throw error;

      form.reset();
      message.textContent = "Podanie wysłano! Dziękujemy za zgłoszenie.";
    } catch (error) {
      console.error(error);
      message.textContent = "Nie udało się wysłać podania. Spróbuj ponownie.";
    } finally {
      button.disabled = false;
    }
  });
});
