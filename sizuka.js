export default {
  async fetch(req, env, ctx) {
    // 👇 Token aur Key
    const BOT_TOKEN = "APNA BOT TOKEN DAALO MERI JAAN "; 
    const OPENROUTER_KEY = "OPENROUTER_API_KEY";

    const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
    const CHANNELS = ["@revangeapi", "@revangeapi"]; // 👈 apne 2 channels

    async function tg(method, params) {
      return fetch(`${TELEGRAM_API}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      }).then(r => r.json());
    }

    // Telegram Webhook handle
    if (req.method === "POST") {
      const update = await req.json();
      const msg = update.message || update.callback_query?.message;
      const chatId = msg?.chat?.id;

      // ---------------- START Command ----------------
      if (update.message?.text === "/start") {
        await tg("sendMessage", {
          chat_id: chatId,
          text: "💖 Hey! Bot use karne se pehle dono channels join karo:",
          reply_markup: {
            inline_keyboard: [
              [{ text: "🔗 Join Channel 1", url: `https://t.me/${CHANNELS[0].replace("@", "")}` }],
              [{ text: "🔗 Join Channel 2", url: `https://t.me/${CHANNELS[1].replace("@", "")}` }],
              [{ text: "✅ Check Join", callback_data: "check_join" }],
            ],
          },
        });
      }

      // ---------------- CHECK JOIN Button ----------------
      if (update.callback_query?.data === "check_join") {
        const userId = update.callback_query.from.id;

        const checks = await Promise.all(
          CHANNELS.map(async (ch) => {
            const res = await fetch(`${TELEGRAM_API}/getChatMember?chat_id=${ch}&user_id=${userId}`);
            const data = await res.json();
            return ["member", "administrator", "creator"].includes(data.result?.status);
          })
        );

        if (checks.every(Boolean)) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "🎉 Verified! Ab tum Shizuka se baat kar sakte ho 💖",
          });
        } else {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "❌ Pehle dono channels join karo!",
          });
        }
      }

      // ---------------- Normal Chat Messages ----------------
      if (update.message?.text && update.message.text !== "/start") {
        const prompt = update.message.text;

        // --- Owner/Maker Override ---
        const lower = prompt.toLowerCase();
        const makerTriggers = [
          "who made you", "who created you", "your creator", "your owner", "who owns you",
          "kisne banaya", "tumhara owner", "tumhare owner", "owner kaun"
        ];
        if (makerTriggers.some(t => lower.includes(t))) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "Mujhe t.me/revangeapi ne banaya hai 💖",
          });
          return new Response("OK");
        }

        // --- Show Typing Action ---
        await tg("sendChatAction", { chat_id: chatId, action: "typing" });

        // --- AI Response (OpenRouter) ---
        const payload = {
          model: "openrouter/auto",
          messages: [
            {
              role: "system",
              content:
                "Tum Shizuka ho – ek mast girlfriend jo short, sweet, aur unique replies deti hai. " +
                "Style Hinglish hai, thoda flirty, thoda emotional, aur full on fun."
            },
            { role: "user", content: prompt }
          ],
          max_tokens: 200,
          temperature: 0.9,
        };

        try {
          const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${OPENROUTER_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });

          const data = await resp.json();
          const reply = data?.choices?.[0]?.message?.content ?? "umm… bolo na, kya hua? 💖";

          await tg("sendMessage", {
            chat_id: chatId,
            text: reply,
          });
        } catch (e) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "⚠️ Error: " + e.message,
          });
        }
      }

      return new Response("OK");
    }

    return new Response("Bot online 💖");
  }
};
