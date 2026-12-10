// Мини-чат с ИИ-помощником. Один скрипт для всех уроков литературы.
const API = "https://metemele-ai.ivanshmyga7.workers.dev/api/chat";

const output = document.querySelector(".ai-reply");
const input = document.getElementById("question");
const button = document.querySelector(".chat-bot button");

let history = [];
let busy = false;

async function askAI(question) {
  if (busy || question.trim() === "") return;

  busy = true;
  button.disabled = true;
  output.innerText = "Думаю...";
  history.push({ role: "user", content: question });

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonTitle: document.querySelector("header h1").textContent.trim(),
        lessonText: document.querySelector(".main-text").innerText,
        messages: history,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(errorText(data.error));

    history.push({ role: "assistant", content: data.reply });
    output.innerText = data.reply;
    input.value = "";
  } catch (e) {
    history.pop();
    output.innerText = e.message;
  } finally {
    busy = false;
    button.disabled = false;
  }
}

function errorText(error) {
  let text = error.message;
  if (error.retryAfter) {
    const minutes = Math.ceil(error.retryAfter / 60);
    text += " Подождите примерно " + minutes + " мин.";
  }
  return text;
}

button.addEventListener("click", () => askAI(input.value));

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    askAI(input.value);
  }
});
