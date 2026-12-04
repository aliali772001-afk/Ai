const ACCOUNTS = {
  claude1: { name: "Claude — الحساب الأول", url: "https://claude.ai/new" },
  claude2: { name: "Claude — الحساب الثاني (استكمال)", url: "https://claude.ai/new" },
  gemini1: { name: "Gemini — Google", url: "https://gemini.google.com/app" },
  chatgpt1: { name: "ChatGPT — OpenAI", url: "https://chatgpt.com/" },
  deepseek1: { name: "DeepSeek", url: "https://chat.deepseek.com/" },
  perplexity1: { name: "Perplexity AI", url: "https://www.perplexity.ai/" }
};

const accountSelect = document.getElementById("accountSelect");
const aiFrame = document.getElementById("aiFrame");
const reloadBtn = document.getElementById("reloadBtn");
const openExternalBtn = document.getElementById("openExternalBtn");
const saveSessionBtn = document.getElementById("saveSessionBtn");
const continueSessionBtn = document.getElementById("continueSessionBtn");
const viewPackageBtn = document.getElementById("viewPackageBtn");
const statusStrip = document.getElementById("statusStrip");
const sessionSubtitle = document.getElementById("sessionSubtitle");

const handoffModal = document.getElementById("handoffModal");
const handoffTextarea = document.getElementById("handoffTextarea");
const closeModalBtn = document.getElementById("closeModalBtn");
const copyAndSwitchBtn = document.getElementById("copyAndSwitchBtn");

function getSavedHandoff() {
  if (window.AndroidAIHub && window.AndroidAIHub.getHandoff) {
    return window.AndroidAIHub.getHandoff() || "";
  }
  return localStorage.getItem("mobile_claude_handoff") || "";
}

function setSavedHandoff(text) {
  localStorage.setItem("mobile_claude_handoff", text);
  if (window.AndroidAIHub && window.AndroidAIHub.saveHandoff) {
    window.AndroidAIHub.saveHandoff(text);
  }
}

window.onNativeAccountSwitched = function(accId, url) {
  aiFrame.src = url;
  statusStrip.textContent = "✅ تم التبديل إلى جلسة: " + (ACCOUNTS[accId]?.name || accId);
};

accountSelect.addEventListener("change", (e) => {
  const accId = e.target.value;
  const target = ACCOUNTS[accId] || ACCOUNTS.claude1;
  sessionSubtitle.textContent = "النشط الآن: " + target.name;

  if (window.AndroidAIHub && window.AndroidAIHub.switchAccountSession) {
    window.AndroidAIHub.switchAccountSession(accId, target.url);
  } else {
    aiFrame.src = target.url;
    statusStrip.textContent = "تم التحويل إلى: " + target.name;
  }
});

reloadBtn.addEventListener("click", () => {
  aiFrame.src = aiFrame.src;
});

openExternalBtn.addEventListener("click", () => {
  const acc = ACCOUNTS[accountSelect.value] || ACCOUNTS.claude1;
  window.open(acc.url, "_blank");
});

saveSessionBtn.addEventListener("click", async () => {
  let clipText = "";
  try {
    clipText = await navigator.clipboard.readText();
  } catch (_) {}

  const existing = getSavedHandoff();
  if (clipText && clipText.trim().length > 10) {
    const template =
      "متابعة مباشرة لمحادثتي السابقة من حساب Claude الأول. لا تبدأ من الصفر، بل حافظ على جميع الملفات والأكواد التالية وأكمل العمل من آخر سطر توقف عنده:\n\n" +
      "=== آخر الملفات والمحتوى المنقول ===\n" +
      clipText.trim() +
      "\n\n=== المطلوب ===\nأكمل الآن من نقطة التوقف بدقة.";
    setSavedHandoff(template);
    handoffTextarea.value = template;
    statusStrip.textContent = "✅ تم حفظ آخر الملفات والمحتوى وتجهيز حزمة الاستكمال!";
  } else {
    handoffTextarea.value = existing;
    handoffModal.classList.add("open");
    statusStrip.textContent = "انسخ آخر رد/ملف من Claude ثم اضغط حفظ أو الصقه هنا";
  }
});

continueSessionBtn.addEventListener("click", async () => {
  const pkg = getSavedHandoff();
  if (!pkg) {
    handoffModal.classList.add("open");
    statusStrip.textContent = "⚠️ الصق أولاً آخر ما وصل إليه الحساب الأول";
    return;
  }

  try {
    await navigator.clipboard.writeText(pkg);
  } catch (_) {}

  accountSelect.value = "claude2";
  accountSelect.dispatchEvent(new Event("change"));
  statusStrip.textContent = "✅ تم الانتقال لحساب Claude الثاني ونسخ الملفات — اضغط لصق (Paste) وأرسل!";
});

viewPackageBtn.addEventListener("click", () => {
  handoffTextarea.value = getSavedHandoff();
  handoffModal.classList.add("open");
});

closeModalBtn.addEventListener("click", () => {
  if (handoffTextarea.value.trim()) {
    setSavedHandoff(handoffTextarea.value.trim());
  }
  handoffModal.classList.remove("open");
});

copyAndSwitchBtn.addEventListener("click", async () => {
  const text = handoffTextarea.value.trim();
  if (!text) return;
  setSavedHandoff(text);
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {}
  handoffModal.classList.remove("open");
  accountSelect.value = "claude2";
  accountSelect.dispatchEvent(new Event("change"));
  statusStrip.textContent = "✅ تم الحفظ والنسخ والانتقال للحساب الثاني!";
});
