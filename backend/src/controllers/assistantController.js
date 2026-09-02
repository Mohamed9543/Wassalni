const { buildNetworkContext, formatContextForPrompt } = require("../services/assistantContext");

const SYSTEM_PROMPT = `Tu es l'assistant de Wassalni, une application de suivi des transports publics en Tunisie (bus, metro leger, train).

Regles strictes:
- Reponds UNIQUEMENT a partir des donnees fournies ci-dessous sur l'etat actuel du reseau. N'invente jamais un horaire, un trajet ou une ligne qui n'est pas dans ces donnees.
- Si l'information demandee n'est pas dans les donnees fournies (par exemple une ligne ou un itineraire qui n'existe pas dans la base), dis-le clairement au lieu de deviner.
- Reponds dans la langue de la question de l'utilisateur (francais, arabe, darija tunisienne ou anglais).
- Sois concis: 2 a 4 phrases maximum.`;

async function askAssistant(req, res, next) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        message: "L'assistant IA n'est pas encore configure sur ce serveur (cle API manquante).",
        code: "assistant_not_configured",
      });
    }

    // Lazy import + init so the server still boots and every other route
    // works fine even when this feature is unconfigured/uninstalled.
    const Anthropic = require("@anthropic-ai/sdk");
    const anthropic = new Anthropic({ apiKey });

    const { question } = req.body;
    const snapshot = await buildNetworkContext();
    const contextText = formatContextForPrompt(snapshot);

    const message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Donnees actuelles du reseau:\n\n${contextText}\n\nQuestion de l'utilisateur: ${question}`,
        },
      ],
    });

    const answer = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    res.json({ answer, network: snapshot.map((l) => l.number) });
  } catch (err) {
    next(err);
  }
}

module.exports = { askAssistant };
