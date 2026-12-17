import type { Day } from "./course";
import { HOME } from "./home";
import { WORK } from "./work";

/**
 * Topics: separate paths a learner can pick from, Duolingo style. Each path opens one new lesson
 * a day (see lessonState in progress.ts), so the course stays a few minutes a day. Lessons keep one global number (it's the key for progress,
 * the database and audio), but on screen they're shown as "Lesson 2 of 5" within their topic.
 *
 * Number ranges (the database accepts 1 to 60):
 *   AI: 15 (the starter lesson "What is a prompt?") then the original days 1 to 14
 *   Phone basics: 21 to 24
 *   Kitchen and home: 16 to 19
 *   Online safety: 31 to 35
 *   AI at Work: 41 to 55
 *
 * Topics belong to one of two tracks (two products on one app):
 *   home: "Ghar ka AI", Hindi first, for households
 *   work: "AI at Work", English first, for working professionals
 */

export type Track = "home" | "work";

export const TRACKS: { id: Track; emoji: string; title: { en: string; hi: string }; line: { en: string; hi: string }; lang: "en" | "hi" }[] = [
  {
    id: "home",
    emoji: "🏠",
    title: { en: "For home", hi: "घर के लिए" },
    line: { en: "Everyday AI for the kitchen, kids and staying safe.", hi: "रसोई, बच्चों की पढ़ाई और धोखे से बचाव में रोज़ का AI." },
    lang: "hi",
  },
  {
    id: "work",
    emoji: "💼",
    title: { en: "For work", hi: "काम के लिए" },
    line: { en: "Use AI well for emails, meetings, reports and planning.", hi: "ईमेल, मीटिंग, रिपोर्ट और प्लानिंग में AI का सही इस्तेमाल." },
    lang: "en",
  },
];

export function isTrack(x: unknown): x is Track {
  return x === "home" || x === "work";
}

export type TopicId = "ai" | "home" | "phone" | "safety" | "work";

export type Topic = {
  id: TopicId;
  track: Track;
  emoji: string;
  title: { en: string; hi: string };
  line: { en: string; hi: string };
  /** lesson numbers in path order */
  days: number[];
};

export const TOPICS: Topic[] = [
  {
    id: "ai",
    track: "home",
    emoji: "🤖",
    title: { en: "Learn AI", hi: "AI सीखिए" },
    line: { en: "Ask AI for help with everyday jobs.", hi: "रोज़ के कामों में AI से मदद लेना." },
    days: [15, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  },
  {
    id: "home",
    track: "home",
    emoji: "🍲",
    title: { en: "AI at home", hi: "रसोई और घर में AI" },
    line: { en: "Recipes, the week's menu, kids' homework, the home budget.", hi: "रेसिपी, हफ़्ते का मेन्यू, बच्चों की पढ़ाई, घर का हिसाब." },
    days: [16, 17, 18, 19],
  },
  {
    id: "phone",
    track: "home",
    emoji: "📱",
    title: { en: "Phone basics", hi: "फ़ोन की आसान बातें" },
    line: { en: "Video calls, speaking instead of typing, bigger text.", hi: "वीडियो कॉल, बोलकर लिखना, बड़े अक्षर." },
    days: [21, 22, 23, 24],
  },
  {
    id: "safety",
    track: "home",
    emoji: "🛡️",
    title: { en: "Stay safe online", hi: "ऑनलाइन धोखे से बचाव" },
    line: { en: "OTP, UPI PIN, fake calls and links.", hi: "OTP, UPI PIN, नकली कॉल और लिंक." },
    days: [31, 32, 33, 34, 35],
  },
  {
    id: "work",
    track: "work",
    emoji: "💼",
    title: { en: "AI at Work", hi: "काम में AI" },
    line: { en: "15 short lessons: ask well, do real work, build a habit.", hi: "15 छोटे पाठ: सही पूछना, असली काम, रोज़ की आदत." },
    days: [41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
  },
];

/** the topics of one track, in order */
export function topicsFor(track: Track): Topic[] {
  return TOPICS.filter((t) => t.track === track);
}

export function topicOf(day: number): Topic {
  return TOPICS.find((t) => t.days.includes(day)) ?? TOPICS[0];
}

/** where a lesson sits in its topic: 1-based position and the topic's length */
export function lessonPos(day: number) {
  const topic = topicOf(day);
  return { topic, pos: topic.days.indexOf(day) + 1, total: topic.days.length };
}

/** extra lessons: English (drives answers and grading) plus the Hindi laid over it, same order */
export const EXTRA: { en: Day; hi: unknown }[] = [
  // ───────────── AI · starter: what is a prompt, and where do you type it ─────────────
  {
    en: {
      day: 15,
      title: "What is a prompt? And where do you type it?",
      demo: "prompt",
      cards: [
        { heading: "A prompt is your message to AI", body: "Like telling the vegetable seller: 1 kg tomatoes, firm ones. What you type or say to AI is the prompt.", emoji: "💬" },
        { heading: "Where? The box at the bottom", body: "ChatGPT, Gemini, or Meta AI in WhatsApp: there's a typing box at the bottom, just like a WhatsApp chat.", emoji: "👇" },
        { heading: "You can say it too", body: "Tap the mic and speak in Hindi. Spoken words are a prompt too.", emoji: "🎤" },
        { heading: "Clear words, better answer", body: "Say what you want, for whom, and how long. The clearer the prompt, the better the reply.", emoji: "✨" },
      ],
      tech: {
        term: "Prompt",
        full: "Your instruction to AI",
        body: "Whatever you type or say to an AI app. A question, a job, a request. AI reads it and replies.",
        example: "You  → \"Suggest 3 easy dinners\"\n        ↑ this is the prompt\nAI   → 1. Khichdi  2. Poha  3. Upma",
      },
      task: {
        type: "quiz",
        prompt: "Three quick ones about prompts.",
        questions: [
          { q: "You want a recipe from AI. Where do you write it?", options: ["In the typing box at the bottom", "In the phone's Settings", "In the Play Store"], answer: 0, why: "Every AI app has a typing box at the bottom, just like a WhatsApp chat." },
          { q: "Which one is a prompt?", options: ["The ChatGPT app icon", "\"Tell me an easy aloo paratha recipe in 5 steps\"", "AI's reply"], answer: 1, why: "A prompt is the message you send to AI. The icon is just the app, and the reply comes from AI." },
          { q: "In which language can you write a prompt?", options: ["Only English", "Hindi too, and you can even speak it"], answer: 1, why: "AI understands Hindi. You can type it or tap the mic and speak." },
        ],
      },
      answer: null,
      explanation: "A prompt is simply what you tell AI, typed in the box at the bottom or spoken with the mic. Hindi works fine.",
      fizz_line: "You've been writing prompts all your life. Now AI reads them too.",
      target: {
        title: "Send your first prompt",
        steps: ["Open any AI app (ChatGPT, Gemini, or Meta AI in WhatsApp)", "In the bottom box type: \"Suggest 3 easy dinners for tonight\"", "Press send ➤ and read the reply"],
        done_when: "AI has replied to your prompt.",
        copy: "Suggest 3 easy dinners for tonight",
        minutes: 2,
      },
    },
    hi: {
      title: "प्रॉम्प्ट क्या है? और लिखते कहाँ हैं?",
      cards: [
        { heading: "प्रॉम्प्ट = AI को भेजा गया आपका मैसेज", body: "जैसे सब्ज़ी वाले से कहते हैं: 1 किलो टमाटर दो, सख़्त वाले. वैसे ही AI से जो लिखकर या बोलकर कहते हैं, वही प्रॉम्प्ट है." },
        { heading: "कहाँ? सबसे नीचे वाले डिब्बे में", body: "ChatGPT, Gemini या WhatsApp का Meta AI: सबमें नीचे लिखने का एक डिब्बा होता है, बिल्कुल WhatsApp चैट जैसा." },
        { heading: "बोलकर भी कह सकते हैं", body: "माइक 🎤 दबाइए और हिंदी में बोलिए. बोली हुई बात भी प्रॉम्प्ट है." },
        { heading: "साफ़ बात, अच्छा जवाब", body: "क्या चाहिए, किसके लिए, और कितना लंबा, ये बताइए. प्रॉम्प्ट जितना साफ़, जवाब उतना अच्छा." },
      ],
      tech: {
        full: "AI को दिया गया आपका निर्देश",
        body: "AI app में आप जो भी लिखती या बोलती हैं. कोई सवाल, कोई काम, कोई गुज़ारिश. AI उसे पढ़ता है और जवाब देता है.",
        example: "आप  → \"रात के खाने के 3 आसान सुझाव दो\"\n        ↑ यही प्रॉम्प्ट है\nAI   → 1. खिचड़ी  2. पोहा  3. उपमा",
      },
      task: {
        prompt: "प्रॉम्प्ट पर तीन छोटे सवाल.",
        questions: [
          { q: "आपको AI से रेसिपी पूछनी है. कहाँ लिखेंगे?", options: ["सबसे नीचे वाले लिखने के डिब्बे में", "फ़ोन की सेटिंग में", "Play Store में"], why: "हर AI app में सबसे नीचे लिखने का डिब्बा होता है, बिल्कुल WhatsApp चैट जैसा." },
          { q: "इनमें से प्रॉम्प्ट कौन सा है?", options: ["ChatGPT ऐप का निशान", "\"आलू पराठे की आसान विधि 5 स्टेप में बताओ\"", "AI का जवाब"], why: "प्रॉम्प्ट वो मैसेज है जो आप AI को भेजती हैं. निशान तो बस app है, और जवाब AI देता है." },
          { q: "प्रॉम्प्ट किस भाषा में लिख सकते हैं?", options: ["सिर्फ़ अंग्रेज़ी में", "हिंदी में भी, और बोलकर भी"], why: "AI हिंदी समझता है. लिखकर पूछिए, या माइक दबाकर बोलिए." },
        ],
      },
      explanation: "प्रॉम्प्ट बस वो बात है जो आप AI से कहती हैं, नीचे वाले डिब्बे में लिखकर या माइक से बोलकर. हिंदी बिल्कुल चलेगी.",
      fizz_line: "प्रॉम्प्ट तो आप सालों से लिख रही हैं. अब AI भी पढ़ता है.",
      target: {
        title: "अपना पहला प्रॉम्प्ट भेजिए",
        steps: ["कोई भी AI app खोलिए (ChatGPT, Gemini या WhatsApp का Meta AI)", "नीचे के डिब्बे में लिखिए: \"आज रात के खाने के 3 आसान सुझाव दो\"", "भेजिए ➤ और जवाब पढ़िए"],
        done_when: "AI ने आपके प्रॉम्प्ट का जवाब दे दिया.",
        copy: "आज रात के खाने के 3 आसान सुझाव दो",
      },
    },
  },

  // ───────────── Phone basics ─────────────
  {
    en: {
      day: 21,
      title: "Video call on WhatsApp",
      cards: [
        { heading: "Open the chat first", body: "Open WhatsApp and tap the person's name, the same chat where you send messages.", emoji: "💬" },
        { heading: "Camera icon = video call", body: "At the top right there's a camera icon 📹. Tap it to see each other. The phone icon 📞 is a voice-only call.", emoji: "📹" },
        { heading: "Red button to end", body: "When you're done, tap the red button at the bottom. That cuts the call.", emoji: "🔴" },
      ],
      task: {
        type: "quiz",
        prompt: "Three quick ones.",
        questions: [
          { q: "You want to see your daughter while you talk. Which icon?", options: ["📹 camera", "📞 phone", "📎 clip"], answer: 0, why: "The camera 📹 starts a video call. The phone 📞 is for voice only." },
          { q: "Where are these icons?", options: ["Top right of the chat", "In Settings", "In the Gallery"], answer: 0, why: "Both call icons sit at the top right of the person's chat." },
          { q: "How do you end the call?", options: ["Tap the red button", "Turn the phone off"], answer: 0, why: "The red button cuts the call. No need to switch the phone off." },
        ],
      },
      answer: null,
      explanation: "Open the person's chat, tap 📹 at the top for video, and tap the red button to end.",
      fizz_line: "Next time, you call them. Watch their surprise.",
      target: { title: "Make one video call", steps: ["Open WhatsApp", "Tap the chat of someone at home", "Tap 📹 at the top right, say hello, then tap red to end"], done_when: "You saw each other on the call.", minutes: 2 },
    },
    hi: {
      title: "WhatsApp पर वीडियो कॉल",
      cards: [
        { heading: "पहले चैट खोलिए", body: "WhatsApp खोलिए और उस व्यक्ति के नाम पर टैप कीजिए, वही चैट जहाँ मैसेज भेजते हैं." },
        { heading: "कैमरे का निशान = वीडियो कॉल", body: "ऊपर दाईं ओर कैमरे का निशान 📹 है. उसे दबाइए, एक दूसरे को देख पाएँगे. फ़ोन का निशान 📞 सिर्फ़ आवाज़ वाली कॉल है." },
        { heading: "बंद करने के लिए लाल बटन", body: "बात पूरी हो जाए तो नीचे वाला लाल बटन दबाइए. कॉल कट जाएगी." },
      ],
      task: {
        prompt: "तीन छोटे सवाल.",
        questions: [
          { q: "बात करते समय बेटी को देखना है. कौन सा निशान?", options: ["📹 कैमरा", "📞 फ़ोन", "📎 पिन"], why: "कैमरा 📹 से वीडियो कॉल होती है. फ़ोन 📞 से सिर्फ़ आवाज़ वाली कॉल." },
          { q: "ये निशान कहाँ मिलेंगे?", options: ["चैट में ऊपर दाईं ओर", "सेटिंग में", "गैलरी में"], why: "दोनों कॉल वाले निशान उसी की चैट में ऊपर दाईं ओर होते हैं." },
          { q: "कॉल कैसे बंद करेंगे?", options: ["लाल बटन दबाकर", "फ़ोन बंद करके"], why: "लाल बटन दबाते ही कॉल कट जाती है. फ़ोन बंद करने की ज़रूरत नहीं." },
        ],
      },
      explanation: "जिससे बात करनी है उसकी चैट खोलिए, ऊपर 📹 दबाइए, और बंद करने के लिए लाल बटन.",
      fizz_line: "अगली बार आप ही कॉल कीजिए. उनका चेहरा देखिएगा.",
      target: { title: "एक वीडियो कॉल कीजिए", steps: ["WhatsApp खोलिए", "घर के किसी सदस्य की चैट खोलिए", "ऊपर दाईं ओर 📹 दबाइए, नमस्ते कहिए, फिर लाल बटन से बंद कीजिए"], done_when: "आपने कॉल पर एक दूसरे को देखा." },
    },
  },
  {
    en: {
      day: 22,
      title: "Speak instead of typing",
      cards: [
        { heading: "Find the mic on the keyboard", body: "When the keyboard opens, look for a small mic 🎤. Tap it and just talk.", emoji: "🎤" },
        { heading: "Speak in Hindi", body: "Say it the way you'd say it to a person. The phone writes it down for you.", emoji: "🗣️" },
        { heading: "Read once, then send", body: "Sometimes a word comes out wrong. Read it once, fix it, then send.", emoji: "👀" },
      ],
      task: {
        type: "quiz",
        prompt: "Two quick ones.",
        questions: [
          { q: "Typing is slow. What can you do?", options: ["Tap 🎤 on the keyboard and speak", "Stop sending messages"], answer: 0, why: "The 🎤 on the keyboard writes down what you say." },
          { q: "The phone wrote what you said. Now?", options: ["Read it once, then send", "Send without looking"], answer: 0, why: "Sometimes a word comes out wrong, so read it once first." },
        ],
      },
      answer: null,
      explanation: "The 🎤 on the keyboard turns your voice into text. Read it once before sending.",
      fizz_line: "Your thumbs can take the day off.",
      target: { title: "Send one message by voice", steps: ["Open any WhatsApp chat", "Tap the typing box, then 🎤 on the keyboard", "Say \"I'll call you in the evening\", read it, send"], done_when: "You sent a message without typing.", minutes: 1 },
    },
    hi: {
      title: "टाइप नहीं, बोलकर लिखिए",
      cards: [
        { heading: "कीबोर्ड पर माइक ढूँढिए", body: "जब कीबोर्ड खुले, तो उस पर छोटा सा माइक 🎤 देखिए. उसे दबाइए और बस बोलिए." },
        { heading: "हिंदी में बोलिए", body: "वैसे ही बोलिए जैसे किसी से बात करते हैं. फ़ोन ख़ुद लिख देगा." },
        { heading: "एक बार पढ़िए, फिर भेजिए", body: "कभी कभी कोई शब्द ग़लत लिख जाता है. एक बार पढ़िए, ठीक कीजिए, फिर भेजिए." },
      ],
      task: {
        prompt: "दो छोटे सवाल.",
        questions: [
          { q: "टाइप करने में देर लगती है. क्या करें?", options: ["कीबोर्ड पर 🎤 दबाकर बोलें", "मैसेज भेजना छोड़ दें"], why: "कीबोर्ड का 🎤 आपकी बोली हुई बात लिख देता है." },
          { q: "फ़ोन ने आपकी बात लिख दी. अब?", options: ["एक बार पढ़कर भेजें", "बिना देखे भेज दें"], why: "कभी कभी कोई शब्द ग़लत लिख जाता है, इसलिए एक बार पढ़ लीजिए." },
        ],
      },
      explanation: "कीबोर्ड का 🎤 आपकी आवाज़ को लिखाई में बदल देता है. भेजने से पहले एक बार पढ़ लीजिए.",
      fizz_line: "अब अंगूठों को भी छुट्टी.",
      target: { title: "बोलकर एक मैसेज भेजिए", steps: ["WhatsApp की कोई भी चैट खोलिए", "लिखने वाले डिब्बे पर टैप कीजिए, फिर कीबोर्ड का 🎤", "बोलिए \"शाम को फ़ोन करती हूँ\", पढ़िए, भेजिए"], done_when: "आपने बिना टाइप किए मैसेज भेज दिया." },
    },
  },
  {
    en: {
      day: 23,
      title: "Make the text bigger",
      cards: [
        { heading: "Small letters? Fix it once", body: "You don't need to squint. The phone can show bigger letters everywhere.", emoji: "🔎" },
        { heading: "Settings → Display → Font size", body: "Open Settings ⚙️, then Display, then Font size. On some phones it's under Accessibility.", emoji: "⚙️" },
        { heading: "Slide to the right", body: "Move the slider right until it's easy to read. It changes WhatsApp and other apps too.", emoji: "➡️" },
      ],
      task: {
        type: "sort",
        prompt: "Which of these help you read the phone more easily?",
        items: ["Making the font size bigger", "Turning on the torch", "Turning screen brightness up a little", "Deleting WhatsApp"],
        labels: { good: "Helps", bad: "Doesn't help" },
      },
      answer: ["good", "bad", "good", "bad"],
      explanation: "Font size and brightness make reading easy. The torch and deleting apps don't help.",
      fizz_line: "Big letters, happy eyes.",
      target: { title: "Make your text bigger", steps: ["Open Settings ⚙️", "Go to Display, then Font size (or search \"font\")", "Slide right until it's comfortable"], done_when: "Your messages are easy to read.", minutes: 2 },
    },
    hi: {
      title: "अक्षर बड़े कीजिए",
      cards: [
        { heading: "अक्षर छोटे लगते हैं? एक बार ठीक कीजिए", body: "आँखों पर ज़ोर डालने की ज़रूरत नहीं. फ़ोन हर जगह बड़े अक्षर दिखा सकता है." },
        { heading: "सेटिंग → डिस्प्ले → फ़ॉन्ट साइज़", body: "सेटिंग ⚙️ खोलिए, फिर डिस्प्ले, फिर फ़ॉन्ट साइज़. कुछ फ़ोन में ये ऐक्सेसिबिलिटी में होता है." },
        { heading: "दाईं ओर खिसकाइए", body: "स्लाइडर को दाईं ओर खिसकाइए, जब तक पढ़ने में आसान न लगे. WhatsApp और बाक़ी ऐप में भी बड़ा हो जाएगा." },
      ],
      task: {
        prompt: "इनमें से क्या फ़ोन पढ़ना आसान बनाता है?",
        items: ["फ़ॉन्ट साइज़ बड़ा करना", "टॉर्च जलाना", "स्क्रीन की रोशनी थोड़ी बढ़ाना", "WhatsApp हटा देना"],
        labels: { good: "मदद करता है", bad: "मदद नहीं" },
      },
      explanation: "फ़ॉन्ट साइज़ और रोशनी से पढ़ना आसान होता है. टॉर्च या ऐप हटाने से नहीं.",
      fizz_line: "बड़े अक्षर, ख़ुश आँखें.",
      target: { title: "अपने अक्षर बड़े कीजिए", steps: ["सेटिंग ⚙️ खोलिए", "डिस्प्ले, फिर फ़ॉन्ट साइज़ पर जाइए (या ऊपर \"font\" खोजिए)", "आराम से पढ़ने तक दाईं ओर खिसकाइए"], done_when: "मैसेज आसानी से पढ़ पा रहे हैं." },
    },
  },
  {
    en: {
      day: 24,
      title: "Find any photo fast",
      cards: [
        { heading: "Photos live in the Gallery", body: "Every photo you take or get on WhatsApp is in the Gallery or Photos app 🖼️.", emoji: "🖼️" },
        { heading: "Search with a word", body: "In Google Photos, type a word like \"cake\" or \"temple\" in the search bar and it finds them.", emoji: "🔍" },
        { heading: "Share with one tap", body: "Open the photo, tap Share, pick WhatsApp, pick the person. Done.", emoji: "📤" },
      ],
      task: {
        type: "quiz",
        prompt: "Two quick ones.",
        questions: [
          { q: "Where are all your photos?", options: ["Gallery or Photos app", "Calculator", "Contacts"], answer: 0, why: "Every photo you take or receive is kept in the Gallery or Photos app." },
          { q: "To send a photo to your sister:", options: ["Open it, tap Share, pick WhatsApp", "Take a photo of the screen with another phone"], answer: 0, why: "Share sends the real photo straight to WhatsApp, clear and quick." },
        ],
      },
      answer: null,
      explanation: "Gallery or Photos holds everything. Search with a word, then Share to send.",
      fizz_line: "No more scrolling for ten minutes.",
      target: { title: "Find and share one photo", steps: ["Open Gallery or Photos", "Search a word like \"flower\"", "Share it with someone on WhatsApp"], done_when: "Your photo reached them.", minutes: 2 },
    },
    hi: {
      title: "कोई भी फ़ोटो जल्दी ढूँढिए",
      cards: [
        { heading: "फ़ोटो गैलरी में रहती हैं", body: "जो भी फ़ोटो आप खींचती हैं या WhatsApp पर आती है, वो गैलरी या Photos ऐप 🖼️ में मिलती है." },
        { heading: "एक शब्द से खोजिए", body: "Google Photos में ऊपर खोज वाले डिब्बे में \"केक\" या \"मंदिर\" जैसा शब्द लिखिए, वो फ़ोटो ढूँढ देगा." },
        { heading: "एक टैप में भेजिए", body: "फ़ोटो खोलिए, शेयर दबाइए, WhatsApp चुनिए, व्यक्ति चुनिए. हो गया." },
      ],
      task: {
        prompt: "दो छोटे सवाल.",
        questions: [
          { q: "आपकी सारी फ़ोटो कहाँ हैं?", options: ["गैलरी या Photos ऐप में", "कैलकुलेटर में", "कॉन्टैक्ट्स में"], why: "आपकी खींची या आई हुई हर फ़ोटो गैलरी या Photos ऐप में रहती है." },
          { q: "बहन को फ़ोटो भेजनी है:", options: ["फ़ोटो खोलें, शेयर दबाएँ, WhatsApp चुनें", "दूसरे फ़ोन से स्क्रीन की फ़ोटो खींचें"], why: "शेयर दबाने से असली फ़ोटो सीधे WhatsApp पर चली जाती है, साफ़ और जल्दी." },
        ],
      },
      explanation: "गैलरी या Photos में सब कुछ है. एक शब्द से खोजिए, फिर शेयर से भेजिए.",
      fizz_line: "अब दस मिनट स्क्रॉल नहीं करना पड़ेगा.",
      target: { title: "एक फ़ोटो ढूँढकर भेजिए", steps: ["गैलरी या Photos खोलिए", "\"फूल\" जैसा कोई शब्द खोजिए", "WhatsApp पर किसी को भेजिए"], done_when: "फ़ोटो उन तक पहुँच गई." },
    },
  },

  // ───────────── Online safety ─────────────
  {
    en: {
      day: 31,
      title: "Your OTP is like your house key",
      cards: [
        { heading: "OTP = a one-time key", body: "The number that comes by SMS when you pay or log in. Whoever has it can open your account.", emoji: "🔑" },
        { heading: "Banks never ask for it", body: "No real bank, delivery or KBC caller will ever ask for your OTP. Anyone who asks is a thief.", emoji: "🚫" },
        { heading: "Say no, cut the call", body: "Don't argue, don't explain. Just say no and cut the call.", emoji: "📵" },
      ],
      task: {
        type: "sort",
        prompt: "Safe or danger? Sort each one.",
        items: ["A caller says he's from the bank and asks for the OTP", "You type the OTP yourself while paying in your own app", "Someone on WhatsApp says \"I sent an OTP by mistake, please share it\"", "You read the OTP and keep it to yourself"],
        labels: { good: "Safe", bad: "Danger" },
      },
      answer: ["bad", "good", "bad", "good"],
      explanation: "The OTP is only for you, typed by you, in your own app. Anyone asking for it is trying to steal.",
      fizz_line: "OTP stays home. Like the house key.",
    },
    hi: {
      title: "OTP आपके घर की चाबी जैसा है",
      cards: [
        { heading: "OTP = एक बार की चाबी", body: "पेमेंट या लॉग इन करते समय SMS में आने वाला नंबर. जिसके पास ये है, वो आपका खाता खोल सकता है." },
        { heading: "बैंक कभी नहीं माँगता", body: "कोई असली बैंक, डिलीवरी या इनाम वाला कभी OTP नहीं माँगता. जो माँगे, वो चोर है." },
        { heading: "ना कहिए, फ़ोन काटिए", body: "बहस मत कीजिए, समझाइए भी मत. बस ना कहिए और फ़ोन काट दीजिए." },
      ],
      task: {
        prompt: "सुरक्षित या ख़तरा? हर कार्ड छाँटिए.",
        items: ["फ़ोन करने वाला कहता है वो बैंक से है और OTP माँगता है", "अपने ही ऐप में पेमेंट करते समय OTP आप ख़ुद डालती हैं", "WhatsApp पर कोई कहता है \"ग़लती से OTP चला गया, बता दो\"", "आप OTP पढ़ती हैं और किसी को नहीं बतातीं"],
        labels: { good: "सुरक्षित", bad: "ख़तरा" },
      },
      explanation: "OTP सिर्फ़ आपके लिए है, आपके अपने ऐप में, आपके हाथ से. जो भी माँगे, वो चोरी की कोशिश है.",
      fizz_line: "OTP घर में रहता है. घर की चाबी की तरह.",
    },
  },
  {
    en: {
      day: 32,
      title: "To receive money, you never enter your PIN",
      cards: [
        { heading: "PIN = money goes OUT", body: "Your UPI PIN is only needed when money leaves your account. Never to receive it.", emoji: "📤" },
        { heading: "The \"collect request\" trick", body: "A stranger says \"I'm sending you money, just enter your PIN\". That PIN sends YOUR money to them.", emoji: "🎣" },
        { heading: "Receiving needs nothing", body: "When someone really pays you, it just arrives. No PIN, no scanning, nothing.", emoji: "📥" },
      ],
      task: {
        type: "quiz",
        prompt: "Two important ones.",
        questions: [
          { q: "A buyer for your old sofa says: \"I've sent a request, enter your PIN to get the money.\" What happens if you do?", options: ["Money comes to you", "Money goes from you to them"], answer: 1, why: "Entering your PIN always sends money out. To receive money you never need it." },
          { q: "When do you enter your UPI PIN?", options: ["Only when you are paying someone", "Whenever money is coming in"], answer: 0, why: "The PIN is only for paying. Money coming in needs no PIN at all." },
        ],
      },
      answer: null,
      explanation: "Entering your PIN always sends money out. To receive money you never need a PIN.",
      fizz_line: "PIN means paying. Write that on the fridge.",
    },
    hi: {
      title: "पैसे पाने के लिए PIN कभी नहीं डालते",
      cards: [
        { heading: "PIN = पैसा बाहर जाएगा", body: "UPI PIN सिर्फ़ तब लगता है जब पैसा आपके खाते से जा रहा हो. पैसा पाने के लिए कभी नहीं." },
        { heading: "\"रिक्वेस्ट\" वाली चाल", body: "कोई अनजान कहता है \"पैसे भेज रहा हूँ, बस PIN डाल दो\". वो PIN डालते ही आपका पैसा उसके पास चला जाता है." },
        { heading: "पैसा पाने में कुछ नहीं करना", body: "जब कोई सच में पैसे भेजता है, तो वो अपने आप आ जाते हैं. न PIN, न स्कैन, कुछ नहीं." },
      ],
      task: {
        prompt: "दो ज़रूरी सवाल.",
        questions: [
          { q: "पुराना सोफ़ा ख़रीदने वाला कहता है: \"रिक्वेस्ट भेजी है, पैसे पाने के लिए PIN डालो.\" PIN डाला तो?", options: ["पैसे आपके पास आएँगे", "पैसे आपसे उसके पास जाएँगे"], why: "PIN डालने से पैसे हमेशा आपके खाते से जाते हैं. पैसे पाने के लिए PIN कभी नहीं लगता." },
          { q: "UPI PIN कब डालते हैं?", options: ["सिर्फ़ जब आप किसी को पैसे दे रहे हों", "जब भी पैसे आ रहे हों"], why: "PIN सिर्फ़ पैसे देने के लिए है. पैसे आने पर कोई PIN नहीं लगता." },
        ],
      },
      explanation: "PIN डालने का मतलब हमेशा पैसा भेजना है. पैसा पाने के लिए PIN की कभी ज़रूरत नहीं.",
      fizz_line: "PIN मतलब पैसे देना. फ़्रिज पर लिखकर रख लीजिए.",
    },
  },
  {
    en: {
      day: 33,
      title: "Prize messages and strange links",
      cards: [
        { heading: "\"You won ₹25 lakh!\" = trap", body: "Lotteries you never entered, free gifts, KBC prizes. They want a \"fee\" or your details.", emoji: "🎁" },
        { heading: "Don't tap unknown links", body: "A link can open a fake bank page or install a spy app. If you don't know the sender, don't tap.", emoji: "🔗" },
        { heading: "Don't install apps a caller asks for", body: "If a caller says \"install this app so I can help\", cut the call. Those apps can see your phone.", emoji: "📲" },
      ],
      task: {
        type: "spot_error",
        prompt: "One of these messages is a trap. Tap it.",
        question: "Which message should you ignore and delete?",
        lines: [
          "Mom, I'll be late today. Keep dinner for me.",
          "Congratulations! You won ₹25 lakh. Tap this link and pay ₹999 fee to claim.",
          "Electricity bill for this month is ready. Pay in your usual app.",
        ],
      },
      answer: 1,
      explanation: "Prizes you never entered, plus a link, plus a fee: always a trap. Delete it.",
      fizz_line: "Free money only exists in films.",
    },
    hi: {
      title: "इनाम वाले मैसेज और अनजान लिंक",
      cards: [
        { heading: "\"आपने ₹25 लाख जीते!\" = जाल", body: "ऐसी लॉटरी जिसमें आपने हिस्सा ही नहीं लिया, मुफ़्त तोहफ़े, KBC इनाम. इन्हें \"फ़ीस\" या आपकी जानकारी चाहिए." },
        { heading: "अनजान लिंक मत दबाइए", body: "लिंक से नकली बैंक का पेज खुल सकता है या जासूसी ऐप आ सकता है. भेजने वाले को नहीं जानते, तो मत दबाइए." },
        { heading: "फ़ोन वाले के कहने पर ऐप मत डालिए", body: "कोई कहे \"ये ऐप डालो, मैं मदद करूँगा\", तो फ़ोन काटिए. ऐसे ऐप आपका पूरा फ़ोन देख सकते हैं." },
      ],
      task: {
        prompt: "इनमें से एक मैसेज जाल है. उस पर टैप कीजिए.",
        question: "किस मैसेज को अनदेखा करके मिटा देना चाहिए?",
        lines: [
          "मम्मी, आज देर हो जाएगी. मेरा खाना रख देना.",
          "बधाई हो! आपने ₹25 लाख जीते. इस लिंक पर टैप करें और ₹999 फ़ीस भरें.",
          "इस महीने का बिजली का बिल आ गया है. अपने रोज़ वाले ऐप से भरें.",
        ],
      },
      explanation: "जिस इनाम में हिस्सा नहीं लिया, साथ में लिंक, और फ़ीस: ये हमेशा जाल है. मिटा दीजिए.",
      fizz_line: "मुफ़्त का पैसा सिर्फ़ फ़िल्मों में मिलता है.",
    },
  },
  {
    en: {
      day: 34,
      title: "Scary calls: stop, cut, check",
      cards: [
        { heading: "Fear is their tool", body: "\"Your son is arrested\", \"Your account will close today\". They rush you so you can't think.", emoji: "😨" },
        { heading: "Stop. Cut. Check.", body: "Cut the call. Call your family member or your bank yourself, on the number you already know.", emoji: "✋" },
        { heading: "Cheated? Call 1930", body: "1930 is the national cyber crime helpline. Call fast, the sooner the better.", emoji: "☎️" },
      ],
      task: {
        type: "quiz",
        prompt: "Two quick ones.",
        questions: [
          { q: "A caller says your son is in trouble and wants money now. First step?", options: ["Cut and call your son yourself", "Send the money quickly"], answer: 0, why: "Fraudsters use fear and hurry. Cut the call and check with your son yourself." },
          { q: "Money was taken by a fraud. Which number?", options: ["1930", "100 only after a week"], answer: 0, why: "1930 is the cyber fraud helpline. Call it as soon as you can." },
        ],
      },
      answer: null,
      explanation: "Scammers use fear and hurry. Cut the call, check with your own people, and call 1930 if money is gone.",
      fizz_line: "Slow down. Real problems can wait two minutes.",
      target: { title: "Save 1930 in your phone", steps: ["Open Contacts", "Add new: name \"Cyber Help\", number 1930", "Tell one family member about it"], done_when: "1930 is saved.", minutes: 1 },
    },
    hi: {
      title: "डराने वाली कॉल: रुकिए, काटिए, पूछिए",
      cards: [
        { heading: "डर ही उनका हथियार है", body: "\"आपका बेटा पकड़ा गया\", \"आपका खाता आज बंद होगा\". वो जल्दी मचाते हैं ताकि आप सोच न सकें." },
        { heading: "रुकिए. काटिए. पूछिए.", body: "फ़ोन काटिए. फिर घर वाले को या बैंक को ख़ुद फ़ोन कीजिए, उसी नंबर पर जो आपको पहले से पता है." },
        { heading: "धोखा हुआ? 1930 मिलाइए", body: "1930 साइबर अपराध की राष्ट्रीय हेल्पलाइन है. जल्दी फ़ोन कीजिए, जितना जल्दी उतना अच्छा." },
      ],
      task: {
        prompt: "दो छोटे सवाल.",
        questions: [
          { q: "फ़ोन वाला कहता है बेटा मुसीबत में है, अभी पैसे भेजो. पहला क़दम?", options: ["फ़ोन काटकर ख़ुद बेटे को फ़ोन करें", "जल्दी से पैसे भेज दें"], why: "धोखेबाज़ डर और जल्दी का फ़ायदा उठाते हैं. फ़ोन काटिए और ख़ुद बेटे से बात कीजिए." },
          { q: "धोखे से पैसे कट गए. कौन सा नंबर?", options: ["1930", "हफ़्ते भर बाद 100"], why: "1930 साइबर धोखे की हेल्पलाइन है. जितनी जल्दी हो सके, मिलाइए." },
        ],
      },
      explanation: "धोखेबाज़ डर और जल्दी का इस्तेमाल करते हैं. फ़ोन काटिए, अपनों से पूछिए, और पैसे गए हों तो 1930 मिलाइए.",
      fizz_line: "धीरे चलिए. असली मुसीबत दो मिनट रुक सकती है.",
      target: { title: "1930 फ़ोन में सेव कीजिए", steps: ["कॉन्टैक्ट्स खोलिए", "नया जोड़िए: नाम \"साइबर हेल्प\", नंबर 1930", "घर के एक सदस्य को भी बताइए"], done_when: "1930 सेव हो गया." },
    },
  },
  ...HOME,
  // AI at Work is English only for now: no Hindi overlay, so Hindi mode shows these in English
  ...WORK.map((en) => ({ en, hi: null })),
];
