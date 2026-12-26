const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const micButton = document.querySelector("#micButton");
const clearButton = document.querySelector("#clearButton");
const statusText = document.querySelector("#status");

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;
let currentTranscript = "";

const knowledge = [
  {
    words: ["নাম", "তুমি কে", "পরিচয়", "কে তুমি"],
    answer: "আমি কথা—আপনার ব্যক্তিগত বাংলা ভয়েস সহচর। আমি কথা শুনতে, বুঝতে এবং জবাব দিতে পারি।",
  },
  {
    words: ["হ্যালো", "হাই", "শুভ সকাল", "শুভ সন্ধ্যা"],
    answer: "হ্যালো! আপনাকে শুনতে পেয়ে ভালো লাগছে। আজ আমি কীভাবে সাহায্য করতে পারি?",
  },
  {
    words: ["কেমন আছ", "কেমন আছেন"],
    answer: "আমি ভালো আছি, ধন্যবাদ! আপনি আজ কেমন আছেন?",
  },
  {
    words: ["সময়", "সময়"],
    answer: () => `এখন সময় ${new Intl.DateTimeFormat("bn-BD", { hour: "numeric", minute: "2-digit" }).format(new Date())}।`,
  },
  {
    words: ["তারিখ", "আজকে কত"],
    answer: () => `আজ ${new Intl.DateTimeFormat("bn-BD", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(new Date())}।`,
  },
];

function setListening(listening) {
  isListening = listening;
  micButton.classList.toggle("listening", listening);
  micButton.setAttribute("aria-label", listening ? "শোনা বন্ধ করুন" : "কথা বলা শুরু করুন");
  statusText.textContent = listening ? "শুনছি..." : "শুনতে প্রস্তুত";
}

function addMessage(text, type) {
  if (welcome?.isConnected) {
    welcome.remove();
  }

  const message = document.createElement("div");
  message.className = `message ${type}`;
  message.textContent = text;
  conversation.appendChild(message);
  conversation.scrollTop = conversation.scrollHeight;
  return message;
}

function findAnswer(text) {
  const normalized = text.trim().toLowerCase();
  const match = knowledge.find((item) =>
    item.words.some((word) => normalized.includes(word))
  );

  if (match) {
    return typeof match.answer === "function" ? match.answer() : match.answer;
  }

  if (/(ধন্যবাদ|শুকরি)/.test(normalized)) {
    return "আপনাকেও ধন্যবাদ। আরও কিছু জানতে চাইলে বলুন।";
  }

  if (/(বিদায়|বাই|থামো|শেষ)/.test(normalized)) {
    return "আচ্ছা, কথা হোক। পরের বার আবার কথা বলবেন।";
  }

  if (normalized.length < 3) {
    return "আপনার কথা ঠিকমতো বুঝতে পারিনি। আবার একটু স্পষ্ট করে বলবেন?";
  }

  return `আপনি বললেন: "${text}"। এখনো আমার জ্ঞান সীমিত, তবে আপনি আমাকে সময়, নাম বা পরিচয় সম্পর্কে প্রশ্ন করতে পারেন।`;
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    statusText.textContent = "ভয়েস আউটপুট পাওয়া যায়নি";
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "bn-BD";
  utterance.rate = 0.88;

  const voices = window.speechSynthesis.getVoices();
  const feminineVoice = /\b(female|woman|girl|swara|heera|priya|kalpana|tanishaa|kavya|samantha|karen|victoria|moira|tessa|fiona|ava|zira|susan|jenny|aria|michelle)\b/i;
  const bengaliVoices = voices.filter((voice) => voice.lang?.toLowerCase().startsWith("bn"));
  const hindiVoices = voices.filter((voice) => voice.lang?.toLowerCase().startsWith("hi"));
  const selectedVoice =
    bengaliVoices.find((voice) => feminineVoice.test(voice.name)) ||
    hindiVoices.find((voice) => feminineVoice.test(voice.name)) ||
    bengaliVoices[0] ||
    hindiVoices[0] ||
    null;
  utterance.voice = selectedVoice;
  utterance.pitch = selectedVoice && feminineVoice.test(selectedVoice.name) ? 1.12 : 1.35;

  utterance.onstart = () => {
    statusText.textContent = "বলছি...";
  };
  utterance.onend = () => {
    statusText.textContent = "শুনতে প্রস্তুত";
  };
  window.speechSynthesis.speak(utterance);
}

function handleFinalTranscript(text) {
  if (!text.trim()) return;
  addMessage(text.trim(), "user");
  const answer = findAnswer(text);
  addMessage(answer, "agent");
  speak(answer);
}

function setupRecognition() {
  if (!SpeechRecognition) {
    statusText.textContent = "এই ব্রাউজারে ভয়েস সাপোর্ট নেই";
    micButton.disabled = true;
    return false;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "bn-BD";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => setListening(true);
  recognition.onend = () => setListening(false);
  recognition.onerror = (event) => {
    setListening(false);
    const errors = {
      "not-allowed": "মাইক্রোফোনের অনুমতি প্রয়োজন",
      "no-speech": "কোনো কথা শোনা যায়নি",
      "audio-capture": "মাইক্রোফোন পাওয়া যায়নি",
      network: "ইন্টারনেট সংযোগে সমস্যা",
    };
    statusText.textContent = errors[event.error] || "আবার চেষ্টা করুন";
  };
  recognition.onresult = (event) => {
    currentTranscript = "";
    let finalTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript;
      } else {
        currentTranscript += transcript;
      }
    }

    statusText.textContent =
      currentTranscript.trim() ? `“${currentTranscript.trim()}”` : "শুনছি...";

    if (finalTranscript) {
      handleFinalTranscript(finalTranscript);
    }
  };

  return true;
}

micButton.addEventListener("click", () => {
  if (!recognition && !setupRecognition()) return;

  if (isListening) {
    recognition.stop();
  } else {
    window.speechSynthesis?.cancel();
    try {
      recognition.start();
    } catch {
      statusText.textContent = "আবার চেষ্টা করুন";
    }
  }
});

clearButton.addEventListener("click", () => {
  conversation.replaceChildren();
  conversation.appendChild(welcome);
  welcome.style.display = "flex";
  window.speechSynthesis?.cancel();
  statusText.textContent = "শুনতে প্রস্তুত";
});

window.speechSynthesis?.getVoices();
