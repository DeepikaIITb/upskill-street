import type { Day } from "./course";

/**
 * Ghar ka AI: everyday AI lessons for homemakers, written Hindi-first (the Hindi overlay uses feminine
 * verb forms, "पूछती हैं", like the rest of the course). English drives answers and grading; the Hindi
 * is laid over it by position, so arrays here must line up one to one.
 *
 *   Kitchen and home: 16 to 19
 *   Online safety extra: 35 (AI-made fake voices)
 */
export const HOME: { en: Day; hi: unknown }[] = [
  // ───────────── 16 · recipe from what's at home ─────────────
  {
    en: {
      day: 16,
      title: "A recipe from what's already in your kitchen",
      cards: [
        { heading: "Tell AI what you have", body: "\"I have 2 potatoes, half a cabbage, curd and rice.\" AI suggests dishes from exactly that.", emoji: "🥔" },
        { heading: "Add who's eating", body: "\"For 4 people, one child, no onion-garlic on Tuesday.\" Now the answer fits your family.", emoji: "👨‍👩‍👧" },
        { heading: "Ask for time and steps", body: "\"Ready in 20 minutes, steps short and simple.\" AI keeps it short when you ask.", emoji: "⏲️" },
      ],
      tech: {
        term: "Constraints",
        full: "Your limits in the prompt",
        body: "Things AI must stick to: what's in the kitchen, how many people, how much time. The more limits you give, the closer the answer fits.",
        example: "what's there → potato, curd, rice\nwho → 4 people, 1 child\ntime → 20 minutes",
      },
      task: {
        type: "pick_prompt",
        prompt: "Which prompt gets a dinner you can actually make tonight?",
        options: [
          "Tell me a good recipe.",
          "I have potatoes, half a cabbage, curd and rice. Suggest 2 dinners for 4 people, ready in 20 minutes, not spicy for my child.",
        ],
      },
      answer: 1,
      explanation: "The second says what's in the kitchen, how many people, the time and the child. AI can't guess any of that.",
      fizz_line: "Your fridge, your rules. AI just does the thinking.",
      target: {
        title: "Ask AI what to cook tonight",
        steps: ["Look at what's in your kitchen", "Tell AI the items, how many people, and the time you have", "Pick one dish from its answer"],
        done_when: "You have tonight's dish from what's already at home.",
        minutes: 3,
        copy: "I have [items]. Suggest 2 dinners for [number] people, ready in [minutes] minutes.",
      },
    },
    hi: {
      title: "रसोई में जो रखा है, उसी से रेसिपी",
      cards: [
        { heading: "AI को बताइए क्या-क्या है", body: "\"मेरे पास 2 आलू, आधी पत्ता गोभी, दही और चावल है.\" AI ठीक इन्हीं से डिश बताएगा." },
        { heading: "कौन खाएगा, ये भी बताइए", body: "\"4 लोग, एक बच्चा, मंगलवार को लहसुन-प्याज़ नहीं.\" अब जवाब आपके घर के हिसाब से होगा." },
        { heading: "समय और स्टेप भी माँगिए", body: "\"20 मिनट में बने, स्टेप छोटे और आसान.\" आप कहेंगी तो AI छोटा ही रखेगा." },
      ],
      tech: {
        full: "प्रॉम्प्ट में आपकी शर्तें",
        body: "वो बातें जिनसे AI को बाहर नहीं जाना: रसोई में क्या है, कितने लोग, कितना समय. जितनी शर्तें आप बताएँगी, जवाब उतना सही बैठेगा.",
        example: "क्या है → आलू, दही, चावल\nकौन → 4 लोग, 1 बच्चा\nसमय → 20 मिनट",
      },
      task: {
        prompt: "किस प्रॉम्प्ट से आज रात का खाना सच में बन पाएगा?",
        options: [
          "कोई अच्छी रेसिपी बताओ.",
          "मेरे पास आलू, आधी पत्ता गोभी, दही और चावल है. 4 लोगों के लिए 2 डिनर बताओ, 20 मिनट में बनें, बच्चे के लिए तीखा न हो.",
        ],
      },
      explanation: "दूसरे में रसोई का सामान, कितने लोग, समय और बच्चे की बात है. AI ये सब अंदाज़े से नहीं जान सकता.",
      fizz_line: "फ़्रिज आपका, फ़ैसला आपका. सोचने का काम AI का.",
      target: {
        title: "AI से पूछिए आज क्या बनाएँ",
        steps: ["देखिए रसोई में क्या-क्या है", "AI को सामान, कितने लोग और कितना समय है, बताइए", "उसके जवाब में से एक डिश चुनिए"],
        done_when: "घर के सामान से आज की डिश तय हो गई.",
        copy: "मेरे पास [सामान] है. [कितने] लोगों के लिए 2 डिनर बताओ, [मिनट] मिनट में बनें.",
      },
    },
  },

  // ───────────── 17 · weekly menu and ration list ─────────────
  {
    en: {
      day: 17,
      title: "A week's menu and the ration list in one go",
      cards: [
        { heading: "Plan the week once", body: "Ask AI for 7 days of breakfast, lunch and dinner. No more \"what to make today?\" every evening.", emoji: "📅" },
        { heading: "Then ask for the list", body: "\"Now make the ration list for this menu, grouped: vegetables, dal, masala, dairy.\"", emoji: "📝" },
        { heading: "Check the amounts yourself", body: "AI may guess quantities wrong. You know your family's appetite, so fix the numbers.", emoji: "⚖️" },
      ],
      tech: {
        term: "Follow-up",
        full: "Building on the last answer",
        body: "In the same chat, AI remembers what it just said. So \"now make the list for this\" works without repeating the menu.",
        example: "ask 1 → week's menu\nask 2 → \"list for this menu\"\nsame chat = it remembers",
      },
      task: {
        type: "sort",
        prompt: "Good job for AI, or better done yourself?",
        items: [
          "Making a 7-day menu idea",
          "Grouping the ration list by shop section",
          "Knowing how much rice your family eats in a week",
          "Swapping a dish your child won't eat",
          "Checking today's price of onions at your shop",
        ],
        labels: { good: "AI can help", bad: "You know better" },
      },
      answer: ["good", "good", "bad", "good", "bad"],
      explanation: "AI is quick at ideas and lists. Your family's appetite and today's local prices are things you know better.",
      fizz_line: "One chat on Sunday, a calm kitchen all week.",
      target: {
        title: "Make next week's menu and list",
        steps: ["Ask AI for a 7-day menu for your family", "In the same chat, ask for the ration list grouped by type", "Fix the amounts to match your home"],
        done_when: "You have a menu and a ration list for the week.",
        minutes: 5,
        copy: "Make a simple 7-day vegetarian menu for [number] people: breakfast, lunch, dinner. Then give the ration list grouped: vegetables, dal, masala, dairy.",
      },
    },
    hi: {
      title: "हफ़्ते का मेन्यू और राशन की लिस्ट, एक साथ",
      cards: [
        { heading: "हफ़्ते भर का प्लान एक बार में", body: "AI से 7 दिन का नाश्ता, दोपहर और रात का खाना पूछिए. रोज़ शाम \"आज क्या बनाऊँ?\" ख़त्म." },
        { heading: "फिर लिस्ट माँगिए", body: "\"अब इस मेन्यू की राशन लिस्ट बनाओ, अलग-अलग: सब्ज़ी, दाल, मसाले, दूध-दही.\"" },
        { heading: "मात्रा ख़ुद देख लीजिए", body: "AI मात्रा ग़लत अंदाज़ सकता है. घर में कितना खाया जाता है, ये आप जानती हैं, तो नंबर ठीक कर लीजिए." },
      ],
      tech: {
        full: "पिछले जवाब पर आगे पूछना",
        body: "उसी चैट में AI को याद रहता है कि उसने अभी क्या कहा. इसलिए \"अब इसकी लिस्ट बनाओ\" कहना काफ़ी है, मेन्यू दोबारा नहीं लिखना पड़ता.",
        example: "पहली बार → हफ़्ते का मेन्यू\nदूसरी बार → \"इसकी लिस्ट बनाओ\"\nवही चैट = उसे याद है",
      },
      task: {
        prompt: "ये काम AI का, या आप ख़ुद बेहतर करेंगी?",
        items: [
          "7 दिन के मेन्यू के सुझाव",
          "राशन लिस्ट को सामान के हिसाब से बाँटना",
          "घर में हफ़्ते में कितना चावल लगता है",
          "बच्चा जो डिश नहीं खाता, उसकी जगह कुछ और",
          "आज आपकी दुकान पर प्याज़ का भाव",
        ],
        labels: { good: "AI मदद करेगा", bad: "आप बेहतर जानती हैं" },
      },
      explanation: "सुझाव और लिस्ट में AI तेज़ है. घर की खुराक और आज के लोकल भाव आप बेहतर जानती हैं.",
      fizz_line: "रविवार को एक चैट, पूरे हफ़्ते सुकून.",
      target: {
        title: "अगले हफ़्ते का मेन्यू और लिस्ट बनाइए",
        steps: ["AI से अपने परिवार के लिए 7 दिन का मेन्यू पूछिए", "उसी चैट में राशन लिस्ट माँगिए, सामान के हिसाब से", "मात्रा अपने घर के हिसाब से ठीक कीजिए"],
        done_when: "हफ़्ते का मेन्यू और राशन लिस्ट तैयार है.",
        copy: "[कितने] लोगों के लिए 7 दिन का आसान शाकाहारी मेन्यू बनाओ: नाश्ता, दोपहर, रात. फिर राशन लिस्ट दो, अलग-अलग: सब्ज़ी, दाल, मसाले, दूध-दही.",
      },
    },
  },

  // ───────────── 18 · kids' homework helper ─────────────
  {
    en: {
      day: 18,
      title: "Help your child study, without AI doing the homework",
      cards: [
        { heading: "Ask AI to explain, not answer", body: "\"Explain fractions to a class 4 child with a roti example.\" Then your child solves the sum.", emoji: "🧒" },
        { heading: "Make a small quiz", body: "\"Make 5 easy questions on this chapter, answers at the end.\" Ask them, then check together.", emoji: "❓" },
        { heading: "AI can be wrong", body: "Check answers with the school book. If AI and the book differ, the book wins.", emoji: "📘" },
      ],
      tech: {
        term: "Level",
        full: "Telling AI who it's explaining to",
        body: "\"For a class 4 child\" changes the words, examples and length. Without it, AI may explain like a textbook for adults.",
        example: "no level → long, hard words\n\"class 4\" → short, roti example\nsame topic, new answer",
      },
      task: {
        type: "quiz",
        prompt: "Three quick ones.",
        questions: [
          { q: "Your child is stuck on a maths sum. Best use of AI?", options: ["Ask AI to explain the idea simply, then your child tries", "Copy AI's answer into the notebook"], answer: 0, why: "When the child does the sum, they learn. Copying only finishes the page." },
          { q: "AI's answer doesn't match the school book. Which one to follow?", options: ["The school book", "AI, it's newer"], answer: 0, why: "AI can make mistakes. The book is what the teacher checks against." },
          { q: "Which prompt suits a class 4 child?", options: ["\"Explain photosynthesis.\"", "\"Explain photosynthesis to a class 4 child in 4 lines with a plant example.\""], answer: 1, why: "Saying the class and the length makes AI explain at the child's level." },
        ],
      },
      answer: null,
      explanation: "Use AI to explain and to quiz. Let your child do the work, and check with the school book.",
      fizz_line: "AI explains. Your child learns. You stay the teacher.",
      target: {
        title: "Explain one topic to your child with AI",
        steps: ["Pick one topic from your child's book", "Ask AI to explain it for their class with an everyday example", "Ask AI for 3 easy questions and quiz your child"],
        done_when: "Your child answered at least one question on their own.",
        minutes: 5,
        copy: "Explain [topic] to a class [number] child in simple Hindi with a home example. Then give 3 easy questions, answers at the end.",
      },
    },
    hi: {
      title: "बच्चे की पढ़ाई में मदद, होमवर्क AI से नहीं",
      cards: [
        { heading: "AI से समझाने को कहिए, जवाब नहीं", body: "\"कक्षा 4 के बच्चे को भिन्न रोटी के उदाहरण से समझाओ.\" फिर सवाल बच्चा ख़ुद हल करे." },
        { heading: "छोटा सा क्विज़ बनवाइए", body: "\"इस पाठ पर 5 आसान सवाल बनाओ, जवाब आख़िर में.\" बच्चे से पूछिए, फिर साथ में मिलाइए." },
        { heading: "AI ग़लत भी हो सकता है", body: "जवाब स्कूल की किताब से मिला लीजिए. AI और किताब अलग हों, तो किताब सही मानिए." },
      ],
      tech: {
        full: "AI को बताना कि किसे समझाना है",
        body: "\"कक्षा 4 के बच्चे के लिए\" लिखने से शब्द, उदाहरण और लंबाई बदल जाते हैं. ये न लिखें तो AI बड़ों की किताब जैसा समझा सकता है.",
        example: "कक्षा नहीं बताई → लंबा, कठिन\n\"कक्षा 4\" → छोटा, रोटी का उदाहरण\nविषय वही, जवाब नया",
      },
      task: {
        prompt: "तीन छोटे सवाल.",
        questions: [
          { q: "बच्चा गणित के सवाल पर अटका है. AI का सबसे अच्छा इस्तेमाल?", options: ["AI से तरीका आसान भाषा में समझवाइए, फिर बच्चा ख़ुद करे", "AI का जवाब कॉपी में उतार दें"], why: "बच्चा ख़ुद सवाल करेगा तो सीखेगा. नकल से बस पन्ना भरता है." },
          { q: "AI का जवाब स्कूल की किताब से नहीं मिलता. किसकी मानें?", options: ["स्कूल की किताब की", "AI की, वो नया है"], why: "AI से ग़लती हो सकती है. टीचर किताब से ही जाँचती हैं." },
          { q: "कक्षा 4 के बच्चे के लिए कौन सा प्रॉम्प्ट ठीक है?", options: ["\"प्रकाश संश्लेषण समझाओ.\"", "\"कक्षा 4 के बच्चे को प्रकाश संश्लेषण 4 लाइन में पौधे के उदाहरण से समझाओ.\""], why: "कक्षा और लंबाई बताने से AI बच्चे के स्तर पर समझाता है." },
        ],
      },
      explanation: "AI से समझवाइए और क्विज़ बनवाइए. काम बच्चे को करने दीजिए, और किताब से मिला लीजिए.",
      fizz_line: "AI समझाए, बच्चा सीखे, टीचर आप ही रहें.",
      target: {
        title: "AI की मदद से बच्चे को एक पाठ समझाइए",
        steps: ["बच्चे की किताब से एक विषय चुनिए", "AI से उसकी कक्षा के हिसाब से, घर के उदाहरण से समझवाइए", "AI से 3 आसान सवाल बनवाकर बच्चे से पूछिए"],
        done_when: "बच्चे ने कम से कम एक सवाल ख़ुद हल किया.",
        copy: "कक्षा [नंबर] के बच्चे को [विषय] आसान हिंदी में घर के उदाहरण से समझाओ. फिर 3 आसान सवाल दो, जवाब आख़िर में.",
      },
    },
  },

  // ───────────── 19 · home budget ─────────────
  {
    en: {
      day: 19,
      title: "Make sense of the month's household spending",
      cards: [
        { heading: "Speak your spends", body: "\"Milk 1,800, vegetables 3,000, gas 1,100, school van 2,500...\" AI turns it into a neat table.", emoji: "🧾" },
        { heading: "Ask where it goes", body: "\"Which 3 things cost the most? Where could I save a little?\" AI gives ideas, you decide.", emoji: "🔎" },
        { heading: "Add it up yourself once", body: "AI can make adding mistakes. Check the total with your phone's calculator.", emoji: "🧮" },
        { heading: "Never share bank details", body: "Only type amounts and what they were for. No account numbers, card numbers, OTPs or PINs.", emoji: "🔒" },
      ],
      tech: {
        term: "Table",
        full: "Asking AI for neat rows",
        body: "Say \"as a table with item and amount\" and AI lines everything up. A table is easier to read and to check.",
        example: "| item    | ₹     |\n| milk    | 1,800 |\n| gas     | 1,100 |",
      },
      task: {
        type: "spot_error",
        prompt: "AI made one mistake. Tap it.",
        question: "You said: milk 1,800, vegetables 3,000, gas 1,100.",
        lines: [
          "Here is your monthly spending:",
          "Milk: ₹1,800",
          "Vegetables: ₹3,000",
          "Gas: ₹1,100",
          "Total: ₹6,400",
        ],
      },
      answer: 4,
      explanation: "1,800 + 3,000 + 1,100 = 5,900, not 6,400. AI wrote the total confidently but got it wrong. Always check sums with a calculator.",
      fizz_line: "AI makes the table. The calculator has the last word.",
      target: {
        title: "Put last month's spending in a table",
        steps: ["Say or type last month's main spends to AI", "Ask for a table and the 3 biggest costs", "Check the total on your calculator"],
        done_when: "You have a checked table of the month's spending.",
        minutes: 5,
        copy: "Make a table of my monthly home spending with item and amount, then the total and the 3 biggest costs: [your spends]",
      },
    },
    hi: {
      title: "महीने के घर-ख़र्च का हिसाब समझिए",
      cards: [
        { heading: "ख़र्चे बोलकर बताइए", body: "\"दूध 1,800, सब्ज़ी 3,000, गैस 1,100, स्कूल वैन 2,500...\" AI इसे साफ़ टेबल में बदल देगा." },
        { heading: "पूछिए पैसा कहाँ जा रहा है", body: "\"सबसे ज़्यादा ख़र्च किन 3 चीज़ों पर है? थोड़ी बचत कहाँ हो सकती है?\" सुझाव AI देगा, फ़ैसला आप करेंगी." },
        { heading: "जोड़ एक बार ख़ुद देखिए", body: "AI जोड़ने में ग़लती कर सकता है. टोटल फ़ोन के कैलकुलेटर से मिला लीजिए." },
        { heading: "बैंक की जानकारी कभी नहीं", body: "सिर्फ़ रक़म और किस चीज़ पर ख़र्च हुआ, बस. खाता नंबर, कार्ड नंबर, OTP या PIN कभी नहीं." },
      ],
      tech: {
        full: "AI से साफ़ लाइनें माँगना",
        body: "\"चीज़ और रक़म की टेबल बनाओ\" कहिए, AI सब लाइन से लगा देगा. टेबल पढ़ने और जाँचने में आसान होती है.",
        example: "| चीज़    | ₹     |\n| दूध     | 1,800 |\n| गैस     | 1,100 |",
      },
      task: {
        prompt: "AI से एक ग़लती हुई है. उस पर टैप कीजिए.",
        question: "आपने बताया: दूध 1,800, सब्ज़ी 3,000, गैस 1,100.",
        lines: [
          "ये रहा आपका महीने का ख़र्च:",
          "दूध: ₹1,800",
          "सब्ज़ी: ₹3,000",
          "गैस: ₹1,100",
          "कुल: ₹6,400",
        ],
      },
      explanation: "1,800 + 3,000 + 1,100 = 5,900 होता है, 6,400 नहीं. AI ने पूरे भरोसे से ग़लत टोटल लिखा. जोड़ हमेशा कैलकुलेटर से मिलाइए.",
      fizz_line: "टेबल AI बनाए, आख़िरी बात कैलकुलेटर की.",
      target: {
        title: "पिछले महीने के ख़र्च की टेबल बनाइए",
        steps: ["पिछले महीने के मुख्य ख़र्च AI को बोलकर या लिखकर बताइए", "टेबल और सबसे बड़े 3 ख़र्च माँगिए", "टोटल कैलकुलेटर से मिलाइए"],
        done_when: "महीने के ख़र्च की जाँची हुई टेबल तैयार है.",
        copy: "मेरे घर के महीने के ख़र्च की टेबल बनाओ, चीज़ और रक़म के साथ, फिर टोटल और सबसे बड़े 3 ख़र्च बताओ: [आपके ख़र्चे]",
      },
    },
  },

  // ───────────── 35 · safety: AI-made fake voices ─────────────
  {
    en: {
      day: 35,
      title: "When the voice sounds exactly like family",
      cards: [
        { heading: "AI can copy a voice", body: "From a short video or voice note, AI can make a voice that sounds like your son, daughter or husband.", emoji: "🎙️" },
        { heading: "The script is always the same", body: "Crying, an accident or arrest, \"don't tell anyone\", and money right now on UPI.", emoji: "🚨" },
        { heading: "Keep a family code word", body: "Pick one secret word at home. If a caller asking for money can't say it, cut the call.", emoji: "🗝️" },
        { heading: "Call back on the saved number", body: "Cut, then call your family member on the number already in your phone. Real trouble can wait two minutes.", emoji: "📞" },
      ],
      tech: {
        term: "Voice clone",
        full: "A copied voice made by AI",
        body: "AI listens to a few seconds of someone's real voice and learns to say new words in that voice. It can sound real even when it isn't.",
        example: "short real clip → AI learns voice\nnew words → same voice\nsounds real ≠ is real",
      },
      task: {
        type: "sort",
        prompt: "Safe step, or a trap?",
        items: [
          "Cut the call and phone your son on his saved number",
          "Send money quickly because the voice is crying",
          "Ask for your family's code word",
          "Keep it secret because the caller said so",
          "Call 1930 if money was already sent",
        ],
        labels: { good: "Safe step", bad: "Trap" },
      },
      answer: ["good", "bad", "good", "bad", "good"],
      explanation: "A familiar voice is not proof any more. Cut, call back on the saved number, ask for the code word, and call 1930 if money has gone.",
      fizz_line: "The voice can be copied. Your code word can't.",
      target: {
        title: "Set a family code word",
        steps: ["Choose one easy secret word with your family", "Tell it only to family, face to face", "Agree: no money for a call that can't say it"],
        done_when: "Your family has a code word.",
        minutes: 3,
      },
    },
    hi: {
      title: "जब आवाज़ बिल्कुल घर वाले जैसी लगे",
      cards: [
        { heading: "AI आवाज़ की नकल कर सकता है", body: "छोटे से वीडियो या वॉइस नोट से AI ऐसी आवाज़ बना सकता है जो बेटे, बेटी या पति जैसी लगे." },
        { heading: "कहानी हर बार वही", body: "रोना, एक्सीडेंट या गिरफ़्तारी, \"किसी को मत बताना\", और अभी UPI पर पैसे." },
        { heading: "घर का एक कोड वर्ड रखिए", body: "घर में एक गुप्त शब्द तय कीजिए. पैसे माँगने वाला उसे न बता पाए, तो फ़ोन काट दीजिए." },
        { heading: "सेव नंबर पर ख़ुद फ़ोन कीजिए", body: "फ़ोन काटिए, फिर घर वाले को उसी नंबर पर फ़ोन कीजिए जो पहले से फ़ोन में सेव है. असली मुसीबत दो मिनट रुक सकती है." },
      ],
      tech: {
        full: "AI से बनी नकली आवाज़",
        body: "AI किसी की असली आवाज़ के कुछ सेकंड सुनकर उसी आवाज़ में नए शब्द बोलना सीख लेता है. नकली होकर भी असली जैसी लग सकती है.",
        example: "छोटी असली क्लिप → AI आवाज़ सीखता है\nनए शब्द → वही आवाज़\nअसली जैसी ≠ असली",
      },
      task: {
        prompt: "सही क़दम, या जाल?",
        items: [
          "फ़ोन काटकर बेटे को उसके सेव नंबर पर फ़ोन करना",
          "आवाज़ रो रही है, इसलिए जल्दी पैसे भेज देना",
          "घर का कोड वर्ड पूछना",
          "फ़ोन वाले ने कहा, इसलिए बात छुपाकर रखना",
          "पैसे जा चुके हों तो 1930 मिलाना",
        ],
        labels: { good: "सही क़दम", bad: "जाल" },
      },
      explanation: "जानी-पहचानी आवाज़ अब सबूत नहीं है. फ़ोन काटिए, सेव नंबर पर ख़ुद फ़ोन कीजिए, कोड वर्ड पूछिए, और पैसे गए हों तो 1930 मिलाइए.",
      fizz_line: "आवाज़ की नकल हो सकती है, आपके कोड वर्ड की नहीं.",
      target: {
        title: "घर का कोड वर्ड तय कीजिए",
        steps: ["परिवार के साथ एक आसान गुप्त शब्द चुनिए", "ये सिर्फ़ घर वालों को आमने-सामने बताइए", "तय कीजिए: जो कॉल ये शब्द न बता पाए, उसे पैसे नहीं"],
        done_when: "आपके परिवार का कोड वर्ड तय है.",
      },
    },
  },
];
