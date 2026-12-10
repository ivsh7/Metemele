const API = "https://metemele-ai.ivanshmyga7.workers.dev/api/chat";

async function askAI(question, history = []) {
  if (question.trim() === '')
  {
    return;
  }

  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lessonTitle: document.querySelector("h1").textContent.trim(),
      lessonText: document.querySelector(".main-text").innerText,
      messages: [...history, { role: "user", content: question }],
    }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error.message);
  return data.reply;
}

const output = document.getElementsByClassName("ai-reply");
const input = document.getElementById("question");